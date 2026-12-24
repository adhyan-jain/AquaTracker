// Records the technician's position while the screen is off or the app is closed, and sends it to AquaOps.
// AquaOps decides the duty hours and whether sharing is on; nothing outside them leaves the phone.
import Constants from 'expo-constants'
import * as Location from 'expo-location'
import Storage from 'expo-sqlite/kv-store'
import * as TaskManager from 'expo-task-manager'
import { SITE } from './config'

const TASK = 'aquaops-location'
const MOST = 3000 // positions kept while there is no signal: over two weeks of duty hours

interface Ping { key: string; lat: number; lng: number; accuracy: number | null; at: string; queued: boolean }
interface Duty { starts_at: string | null; ends_at: string | null; sharing: boolean; ping_minutes: number; checked: number; day: string }

const read = async <T>(key: string, none: T): Promise<T> => {
  const found = await Storage.getItem(key)
  return found ? (JSON.parse(found) as T) : none
}
const write = (key: string, value: unknown) => Storage.setItem(key, JSON.stringify(value))
const day = (at: number) => new Date(at).toDateString()
const uuid = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16))

/** The sign-in is the one made on the screens: Android gives this request the same cookie. */
async function ask(path: string, body?: unknown) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 30_000)
  const always = (await Location.getBackgroundPermissionsAsync()).granted
  try {
    const res = await fetch(`${SITE}/api${path}`, {
      method: body ? 'POST' : 'GET', signal: stop.signal, body: body ? JSON.stringify(body) : undefined,
      // The second part tells the office whether location can restart by itself.
      headers: { 'X-AquaOps': '1', 'X-AquaOps-App': `${Constants.expoConfig?.version};${always ? 'always' : 'open'}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    })
    if (!res.ok) throw new Error(String(res.status))
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function duty(): Promise<Duty | undefined> {
  const kept = await read<Duty | undefined>('duty', undefined)
  if (kept && kept.day === day(Date.now()) && Date.now() - kept.checked < 10 * 60_000) return kept
  try {
    const { tracking } = await ask('/tech/today')
    const fresh: Duty = { ...tracking, checked: Date.now(), day: day(Date.now()) }
    await write('duty', fresh)
    return fresh
  } catch {
    return kept
  }
}

/** With no news for today (no signal), the position is kept and AquaOps judges it when it arrives. */
function allowed(d: Duty | undefined, at: number) {
  if (!d || d.day !== day(at)) return true
  return !!d.starts_at && !!d.ends_at && d.sharing && at >= Date.parse(d.starts_at) && at < Date.parse(d.ends_at)
}

/** Sends what is waiting. Answers with how often the office now wants a position, if it said. */
async function send() {
  let every: number | undefined
  for (;;) {
    const queue = await read<Ping[]>('queue', [])
    if (!queue.length) return every
    const batch = queue.slice(0, 200)
    every = (await ask('/tech/pings', { pings: batch })).ping_minutes
    await write('queue', queue.slice(batch.length))
  }
}

async function record(locations: Location.LocationObject[]) {
  if (!(await read('wanted', false))) return
  const d = await duty()
  const found = locations.filter((l) => allowed(d, l.timestamp)).map((l): Ping => ({
    key: uuid(), lat: l.coords.latitude, lng: l.coords.longitude, accuracy: l.coords.accuracy,
    at: new Date(l.timestamp).toISOString(), queued: Date.now() - l.timestamp > 60_000,
  }))
  if (found.length) await write('queue', [...(await read<Ping[]>('queue', [])), ...found].slice(-MOST))
  try {
    const every = await send()
    // The office changed the interval: start again with it, without waiting for the app to be opened.
    if (every && every !== (await read('every', 5))) await begin(every)
  } catch {
    // No signal or signed out: they stay on the phone, marked as late, for the next time.
    await write('queue', (await read<Ping[]>('queue', [])).map((p) => ({ ...p, queued: true })))
  }
}

// One at a time, so that two calls cannot overwrite each other's queue.
let last = Promise.resolve()
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data) return
  last = last.then(() => record(data.locations)).catch(() => {})
  await last
})

const running = () => Location.hasStartedLocationUpdatesAsync(TASK)

async function begin(asked?: number) {
  const every = asked ?? ((await duty())?.ping_minutes || 5)
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.High, // GPS: a fix every few minutes costs little and routes stay true
    timeInterval: every * 60_000,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: 'AquaOps location is on',
      notificationBody: 'Recorded only during duty hours. You can turn it off in Profile.',
      notificationColor: '#0b5fa5',
      killServiceOnDestroy: false, // swiping the app away must not end the route
    },
  })
  await write('every', every)
}

/** What the screens say the technician chose: share, or do not. */
export async function setWanted(wanted: boolean, user?: string) {
  // Positions of whoever used this phone before are never sent as someone else's.
  if (user && (await read('user', user)) !== user) await Storage.removeItem('queue')
  if (user) await write('user', user)
  await write('wanted', wanted)
  if (wanted) {
    if (!(await Location.getForegroundPermissionsAsync()).granted) return
    await begin()
  } else {
    await Storage.removeItem('queue')
    await Storage.removeItem('duty')
    if (await running()) await Location.stopLocationUpdatesAsync(TASK)
  }
}

/** On opening the app: start again if Android stopped it, and send what waited. */
export async function resume() {
  if (!(await read('wanted', false))) return
  await setWanted(true).catch(() => {})
  await send().catch(() => {})
}

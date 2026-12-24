import Constants from 'expo-constants'
import * as Location from 'expo-location'
import Storage from 'expo-sqlite/kv-store'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import { Alert, AppState, BackHandler, Linking, PermissionsAndroid, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { SITE } from './config'
import { resume, setWanted } from './tracking'

const told = `window.aquaopsApp = { version: ${JSON.stringify(Constants.expoConfig?.version)} }; true;`
const explain = (title: string, message: string) =>
  new Promise<void>((done) => Alert.alert(title, message, [{ text: 'Continue', onPress: () => done() }], { cancelable: false }))

const ours = (url: string) => url === SITE || url.startsWith(`${SITE}/`)

/** Asked once the technician has said yes on the screen, one step at a time, saying why first. */
async function permit() {
  if (Platform.OS === 'android' && Platform.Version >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS')
  if (!(await Location.requestForegroundPermissionsAsync()).granted) {
    await explain('Location is off', 'Allow location for AquaOps in the phone settings.')
    return
  }
  if (!(await Location.getBackgroundPermissionsAsync()).granted) {
    await explain('One more step', 'On the next screen choose "Allow all the time", so your route is recorded with the screen off and after the phone restarts.')
    await Location.requestBackgroundPermissionsAsync()
  }
  if (Platform.OS === 'android' && !(await Storage.getItem('battery-asked'))) {
    await explain('Keep AquaOps running', 'Your phone may stop apps to save battery. On the next screen, find AquaOps and choose "Don\'t optimise" or "No restrictions".')
    await Storage.setItem('battery-asked', '1')
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS').catch(() => Linking.openSettings())
  }
}

export default function App() {
  const web = useRef<WebView>(null)
  const back = useRef(false)
  const asking = useRef(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    void resume()
    const opened = AppState.addEventListener('change', (state) => { if (state === 'active' && !asking.current) void resume() })
    const pressed = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!back.current) return false
      web.current?.goBack()
      return true
    })
    return () => { opened.remove(); pressed.remove() }
  }, [])

  async function heard({ nativeEvent }: WebViewMessageEvent) {
    if (!ours(nativeEvent.url)) return // may arrive as just the site's address, with no slash
    const { wanted, user } = JSON.parse(nativeEvent.data) as { wanted?: boolean; user?: string }
    if (typeof wanted !== 'boolean' || !user || asking.current) return
    asking.current = true
    try {
      if (wanted) await permit()
      await setWanted(wanted, user)
    } finally {
      asking.current = false
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <StatusBar style="dark" />
        {failed ? (
          <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '600' }}>AquaOps could not be opened</Text>
            <Text style={{ fontSize: 17 }}>Check the internet connection. Your location is still being saved on this phone.</Text>
            <Pressable onPress={() => setFailed(false)} style={{ backgroundColor: '#0b5fa5', borderRadius: 8, padding: 16 }}>
              <Text style={{ color: '#fff', fontSize: 18, textAlign: 'center' }}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            ref={web}
            source={{ uri: `${SITE}/tech/` }}
            originWhitelist={['https://*', 'http://*', 'tel:*', 'geo:*', 'mailto:*']}
            injectedJavaScriptBeforeContentLoaded={told}
            onMessage={(e) => void heard(e)}
            applicationNameForUserAgent={`AquaOpsApp/${Constants.expoConfig?.version}`}
            geolocationEnabled
            domStorageEnabled
            sharedCookiesEnabled
            setSupportMultipleWindows={false}
            cacheEnabled
            onNavigationStateChange={(n) => { back.current = n.canGoBack }}
            onError={() => setFailed(true)}
            // Phone calls, maps and other sites open in their own apps.
            onShouldStartLoadWithRequest={({ url }) => {
              if ((ours(url) && !url.endsWith('.apk')) || url.startsWith('about:') || url.startsWith('blob:') || url.startsWith('data:')) return true
              void Linking.openURL(url).catch(() => {})
              return false
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

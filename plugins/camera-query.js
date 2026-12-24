const { withAndroidManifest } = require('expo/config-plugins')

// Android 11+ hides other apps unless they are named here. Without this "Take photo" finds no camera and does nothing.
module.exports = (config) => withAndroidManifest(config, (c) => {
  const queries = (c.modResults.manifest.queries ??= [{}])
  ;(queries[0].intent ??= []).push({ action: [{ $: { 'android:name': 'android.media.action.IMAGE_CAPTURE' } }] })
  return c
})

import { registerRootComponent } from 'expo'
import './src/tracking' // the task must be defined before anything else: Android may start the app just to run it
import App from './src/App'

registerRootComponent(App)

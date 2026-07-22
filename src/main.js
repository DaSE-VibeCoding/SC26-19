import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import 'flag-icons/css/flag-icons.min.css'
import './styles.css'
import { initSentry } from './sentry'

const app = createApp(App)
initSentry(app, router)
app.use(router).mount('#app')

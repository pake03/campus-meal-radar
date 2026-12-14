import { createApp } from 'vue'
import { registerInsightsElement } from '@meal-radar/insights'
import App from './App.vue'
import { router } from './router.js'
import './styles.css'

registerInsightsElement()
createApp(App).use(router).mount('#app')

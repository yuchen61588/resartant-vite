// import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import 'element-plus/dist/index.css' //element全局样式
import piniaPluginPersistedstat from 'pinia-plugin-persistedstate'
import ECharts from 'vue-echarts'
const app = createApp(App)
const pinia = createPinia()
// 注册插件到 Pinia 实例
pinia.use(piniaPluginPersistedstat)
app.use(pinia)
app.use(router)
app.component('v-chart', ECharts)
app.config.globalProperties.$baseUrl = 'http://localhost:7090/api'
app.mount('#app')

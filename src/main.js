import { createApp } from "vue";
import App from "@/App.vue";
import router from "@/router";
import Toast, { POSITION } from "vue-toastification"
import "vue-toastification/dist/index.css"


// import 'bootstrap' 
// import 'bootstrap/dist/css/bootstrap.min.css'
// import 'bootstrap-vue/dist/bootstrap-vue.css'

// import BootstrapVue3 from 'bootstrap-vue-3';
import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap-vue-3/dist/bootstrap-vue-3.css';
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import '@/assets/css/plugins.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import "@/assets/css/admin-panel.css";
import '@/assets/css/chat.css'
import '@/assets/css/common-messages.css'
import '@/assets/css/chat-table.css'
import '@/assets/css/analytics-dashboard.css'
import { shopifyHandleTokenExpiration } from '@/utils/token'   

import './js/threejs-animation-viewer.js'
import { configStore } from '@/stores/configStore'

router.beforeEach((to, from, next) => {
  const publicPages = ['/shopify']       // routes that don’t need a token
  const needsAuth   = !publicPages.includes(to.path)

  const token = localStorage.getItem('jwt_token')
  if (needsAuth && !token) {
    shopifyHandleTokenExpiration()
  } else {
    next()
  }
})

const app = createApp(App)

// Read blockId from URL and populate configStore
const urlParams = new URLSearchParams(window.location.search);
const blockId = "AUnZTRkRqQ2dpSEt2O__sales_bot_app_chat_FDdQXi";
const tenantId = "testing-store-2-2707.myshopify.com";
const botName = "John";
const hdrUrl = urlParams.get('hdrUrl');
const accentColor = urlParams.get('accentColor');
const height = parseInt(urlParams.get('height')) || 600;
const enableCamera = 'true';
const enableMicrophone = 'true';

if (blockId) {
  configStore.blockId = blockId;
  configStore.tenantId = "testing-store-2-2707.myshopify.com";
  configStore.settings = {
    botName,
    hdrUrl,
    accentColor,
    height,
    enableCamera,
    enableMicrophone,
  };
}


app.use(router)
app.use(Toast, {
  position: 'top-center',   // Можешь изменить на любой другой
  timeout: 4000,
  draggable: true,
  pauseOnHover: true,
  hideProgressBar: false,
  closeOnClick: true,
  icon: true,
  transition: 'Vue-Toastification__bounce'
})
app.mount('#app')

window.addEventListener('pagehide', () => {
  if (navigator.mediaDevices) {
    // Принудительно останавливаем ВСЕ активные медиа потоки
    navigator.mediaDevices.enumerateDevices().then(devices => {
      console.log('Emergency cleanup triggered');
    });
  }
}, { passive: true, once: true });
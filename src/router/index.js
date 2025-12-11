import { createRouter, createWebHistory } from 'vue-router'
import Shopify from '@/views/ChatForShopify.vue'


const routes = [
  { path: '/', redirect: '/shopify'}, 
  { path: '/shopify', component: Shopify, meta: { layout: false }},
  // { path: '/test12', component: TestingChat, meta: { layout: false }},
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router

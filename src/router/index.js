import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'Overview', component: () => import('../views/Overview.vue') },
  { path: '/models', name: 'Models', component: () => import('../views/Models.vue') },
  { path: '/modelrank', name: 'ModelRank', component: () => import('../views/ModelRank.vue') },
  { path: '/datasets', name: 'Datasets', component: () => import('../views/Datasets.vue') },
  { path: '/spaces', name: 'Spaces', component: () => import('../views/Spaces.vue') },
  { path: '/papers', name: 'Papers', component: () => import('../views/Papers.vue') },
  { path: '/posts', name: 'Posts', component: () => import('../views/Posts.vue') },
  { path: '/users', name: 'Users', component: () => import('../views/Users.vue') },
  { path: '/articles', name: 'Articles', component: () => import('../views/Articles.vue') },
  { path: '/openness', name: 'Openness', component: () => import('../views/Openness.vue') },
  { path: '/ecosystem', name: 'Ecosystem', component: () => import('../views/Ecosystem.vue') },
  { path: '/repo/:type/:owner/:name', name: 'RepoDetail', component: () => import('../views/RepoDetail.vue') },
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

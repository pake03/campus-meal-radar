<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import LoginDialog from './components/LoginDialog.vue'
import { useSession } from './services/session.js'

const route = useRoute()
const session = useSession()
const loginOpen = ref(false)
const notice = ref('')
let noticeTimer: ReturnType<typeof setTimeout> | undefined

function announce(message: string) {
  notice.value = message
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 3600)
}

watch(() => route.fullPath, () => { notice.value = '' })
</script>

<template>
  <div class="site-shell">
    <header class="topbar">
      <RouterLink class="brand" to="/" aria-label="饭点雷达首页">
        <span class="brand-mark"><span></span><i></i></span>
        <span class="brand-copy"><strong>饭点雷达</strong><small>校园食堂指南</small></span>
      </RouterLink>
      <nav class="main-nav" aria-label="主导航">
        <RouterLink to="/" :class="{ active: route.name === 'home' }">今天吃什么</RouterLink>
        <a href="/#canteens">看看食堂</a>
        <RouterLink v-if="session.isAdmin.value" to="/admin">菜单管理</RouterLink>
      </nav>
      <div class="top-actions">
        <span v-if="session.user.value" class="user-chip"><span class="avatar-dot">{{ session.user.value.displayName.slice(0, 1) }}</span>{{ session.user.value.displayName }}</span>
        <button v-if="!session.user.value" class="button button-dark button-small" @click="loginOpen = true">学生登录 <span>↗</span></button>
        <button v-else class="button button-quiet button-small" @click="session.clear(); announce('已退出登录')">退出</button>
      </div>
    </header>

    <main class="page-frame">
      <RouterView v-slot="{ Component }">
        <component :is="Component" @notify="announce" @request-login="loginOpen = true" />
      </RouterView>
    </main>

    <footer class="site-footer">
      <RouterLink class="footer-brand" to="/">饭点雷达</RouterLink>
      <span>菜单由管理员维护 · 排队信息由同学分享</span>
      <span class="footer-status"><i></i> 让下一顿更好决定</span>
    </footer>

    <Transition name="toast"><div v-if="notice" class="toast-message" role="status">{{ notice }}</div></Transition>
    <LoginDialog v-if="loginOpen" @close="loginOpen = false" @success="loginOpen = false; announce('登录成功，欢迎回来')" />
  </div>
</template>

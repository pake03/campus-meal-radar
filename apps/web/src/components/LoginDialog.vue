<script setup lang="ts">
import { ref } from 'vue'
import { ApiError, api } from '../services/api.js'
import { useSession } from '../services/session.js'

const emit = defineEmits<{ close: []; success: [] }>()
const session = useSession()
const email = ref('student@demo.edu')
const password = ref('student123')
const error = ref('')
const busy = ref(false)

async function submit() {
  busy.value = true
  error.value = ''
  try {
    const result = await api.login(email.value.trim(), password.value)
    session.save(result.token, result.user)
    emit('success')
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : '现在无法登录，请稍后再试'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="dialog-backdrop" @click.self="emit('close')" @keydown.esc="emit('close')">
    <section class="dialog-card" role="dialog" aria-modal="true" aria-labelledby="login-title">
      <button class="dialog-close" aria-label="关闭登录框" @click="emit('close')">×</button>
      <span class="eyebrow">WELCOME BACK</span>
      <h2 id="login-title">报个队，帮大家省点时间。</h2>
      <p>登录后可以更新食堂排队情况。每个食堂每 5 分钟可上报一次。</p>
      <form class="form-stack" @submit.prevent="submit">
        <label>校园邮箱<input v-model="email" type="email" autocomplete="username" required /></label>
        <label>密码<input v-model="password" type="password" autocomplete="current-password" minlength="6" required /></label>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="button button-dark button-wide" :disabled="busy">{{ busy ? '正在登录…' : '登录学生账号' }} <span>→</span></button>
      </form>
      <div class="demo-hint"><span>演示账号</span><code>student@demo.edu / student123</code><small>管理员：admin@demo.edu / admin123</small></div>
    </section>
  </div>
</template>

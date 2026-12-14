<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ApiError, api } from '../services/api.js'
import { useSession } from '../services/session.js'
import type { Canteen, MenuEntry } from '../types.js'

const emit = defineEmits<{ notify: [message: string] }>()
const session = useSession()
const canteens = ref<Canteen[]>([])
const menu = ref<MenuEntry[]>([])
const selectedCanteenId = ref('')
const today = new Date().toISOString().slice(0, 10)
const error = ref('')
const busy = ref(false)
const form = ref({ name: '', category: '米饭', tags: '家常,不辣', description: '', price: 15 })
const selectedCanteen = computed(() => canteens.value.find((item) => item.id === selectedCanteenId.value) ?? null)

async function load() {
  try {
    canteens.value = await api.canteens()
    if (!selectedCanteenId.value) selectedCanteenId.value = canteens.value[0]?.id ?? ''
    await loadMenu()
  } catch (reason) { error.value = reason instanceof ApiError ? reason.message : '管理数据暂时无法加载' }
}

async function loadMenu() {
  if (!selectedCanteenId.value) return
  try { menu.value = await api.menu(selectedCanteenId.value, today) }
  catch (reason) { error.value = reason instanceof ApiError ? reason.message : '菜单加载失败' }
}

async function addCanteen() {
  const name = window.prompt('新食堂名称')?.trim()
  if (!name) return
  const location = window.prompt('位置，例如：东区 · 一层')?.trim()
  if (!location) return
  busy.value = true
  try {
    const created = await api.createCanteen({ name, location, description: '欢迎来看看今天的菜单。', openingNote: '营业时间请以现场为准' })
    canteens.value = [...canteens.value, created]
    selectedCanteenId.value = created.id
    menu.value = []
    emit('notify', `已添加${created.name}`)
  } catch (reason) { error.value = reason instanceof ApiError ? reason.message : '添加食堂失败' }
  finally { busy.value = false }
}

async function saveMenu() {
  if (!selectedCanteenId.value || !form.value.name.trim()) return
  busy.value = true
  error.value = ''
  try {
    await api.saveMenu({ canteenId: selectedCanteenId.value, date: today, price: Number(form.value.price), isAvailable: true, dish: { name: form.value.name.trim(), category: form.value.category, tags: form.value.tags.split(',').map((tag) => tag.trim()).filter(Boolean), description: form.value.description.trim() } })
    form.value = { name: '', category: '米饭', tags: '家常,不辣', description: '', price: 15 }
    await loadMenu()
    emit('notify', '菜单已保存，学生端会立即看到')
  } catch (reason) { error.value = reason instanceof ApiError ? reason.message : '菜单保存失败' }
  finally { busy.value = false }
}

onMounted(() => {
  if (session.isAdmin.value) load()
})
</script>

<template>
  <section class="admin-page">
    <div v-if="!session.isAdmin.value" class="admin-locked"><span class="eyebrow">STAFF ACCESS</span><div class="lock-mark">⌑</div><h1>菜单后台，<br />只留给管理员。</h1><p>当前页面需要管理员账号。演示账号：admin@demo.edu / admin123</p><RouterLink class="button button-dark" to="/">回到食堂指南 <span>↗</span></RouterLink></div>
    <template v-else>
      <div class="admin-heading"><div><span class="eyebrow">MENU DESK / ADMIN</span><h1>菜单维护台。</h1><p>维护今天的菜品和价格。发布后，学生端马上可见。</p></div><button class="button button-outline" @click="addCanteen">＋ 添加食堂</button></div>
      <p v-if="error" class="inline-error" role="alert">{{ error }}</p>
      <div class="admin-layout">
        <aside class="admin-sidebar"><span class="eyebrow">CANTEENS</span><button v-for="canteen in canteens" :key="canteen.id" :class="{ selected: selectedCanteenId === canteen.id }" @click="selectedCanteenId = canteen.id; loadMenu()"><span>{{ canteen.name }}</span><small>{{ canteen.location }}</small></button></aside>
        <div class="admin-main"><div class="admin-subheading"><div><span class="eyebrow">{{ today }}</span><h2>{{ selectedCanteen?.name ?? '还没有食堂' }}</h2></div><span class="admin-live"><i></i> 学生端实时同步</span></div>
          <form class="admin-form" @submit.prevent="saveMenu"><label>菜品名称<input v-model="form.name" required maxlength="50" placeholder="例如：香菇滑鸡饭" /></label><label>类别<select v-model="form.category"><option>米饭</option><option>面食</option><option>素食</option><option>小吃</option><option>饮品</option></select></label><label>价格（元）<input v-model.number="form.price" type="number" min="0.01" max="999" step="0.01" required /></label><label>标签（逗号分隔）<input v-model="form.tags" placeholder="家常,不辣" /></label><label class="wide-field">菜品介绍<input v-model="form.description" maxlength="120" placeholder="一句话介绍这道菜" /></label><button class="button button-dark" :disabled="busy || !selectedCanteenId">{{ busy ? '正在保存…' : '发布到今日菜单' }} <span>↗</span></button></form>
          <div class="admin-menu-list"><div class="admin-list-title"><h3>今日已发布 <span>{{ menu.length }}</span></h3><button class="text-button" @click="loadMenu">刷新 ↻</button></div><div v-for="item in menu" :key="item.id" class="admin-menu-row"><span class="admin-menu-symbol">{{ item.dish.name.slice(0, 1) }}</span><div><strong>{{ item.dish.name }}</strong><small>{{ item.dish.category }} · {{ item.dish.tags.join(' / ') }}</small></div><strong class="admin-price">¥{{ item.price.toFixed(2) }}</strong></div><p v-if="!menu.length" class="admin-empty">还没有今日菜单，先发布第一道菜吧。</p></div>
        </div>
      </div>
    </template>
  </section>
</template>

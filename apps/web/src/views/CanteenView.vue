<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { getQueueLabel, getQueueTone, reportFreshnessLabel } from '../domain/filters.js'
import { ApiError, api } from '../services/api.js'
import { useSession } from '../services/session.js'
import type { Canteen, MenuEntry } from '../types.js'

const props = defineProps<{ id: string }>()
const emit = defineEmits<{ notify: [message: string]; requestLogin: [] }>()
const session = useSession()
const canteen = ref<Canteen | null>(null)
const menu = ref<MenuEntry[]>([])
const loading = ref(true)
const error = ref('')
const waitMinutes = ref(8)
const queueLevel = ref(2)
const note = ref('')
const submitting = ref(false)
const today = computed(() => new Date().toISOString().slice(0, 10))
const categoryGroups = computed(() => [...new Set(menu.value.map((entry) => entry.dish.category))])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [canteenData, menuData] = await Promise.all([api.canteen(props.id), api.menu(props.id, today.value)])
    canteen.value = canteenData
    menu.value = menuData
  } catch (reason) {
    error.value = reason instanceof ApiError ? reason.message : '食堂详情暂时无法加载'
  } finally {
    loading.value = false
  }
}

async function submitReport() {
  if (!session.user.value) { emit('requestLogin'); return }
  submitting.value = true
  try {
    await api.report(props.id, { waitMinutes: waitMinutes.value, queueLevel: queueLevel.value, note: note.value })
    note.value = ''
    await load()
    emit('notify', '排队情报已更新，谢谢你帮大家省时间')
  } catch (reason) {
    emit('notify', reason instanceof ApiError ? reason.message : '上报失败，请稍后再试')
  } finally {
    submitting.value = false
  }
}

onMounted(load)
watch(() => props.id, load)
</script>

<template>
  <div class="detail-page">
    <div class="breadcrumbs"><RouterLink to="/">今天吃什么</RouterLink><span>/</span><span>{{ canteen?.name ?? '食堂详情' }}</span></div>
    <p v-if="loading" class="loading-line">正在查菜单和新鲜的排队情报…</p>
    <div v-else-if="error" class="detail-error" role="alert"><strong>这家食堂暂时没查到。</strong><p>{{ error }}</p><button class="button button-outline" @click="load">再试一次</button></div>
    <template v-else-if="canteen">
      <section class="detail-hero">
        <div class="detail-title"><span class="eyebrow">TODAY'S CANTEEN NOTE / {{ today }}</span><h1>{{ canteen.name }}<span class="detail-location">{{ canteen.location }}</span></h1><p>{{ canteen.description }}</p><span class="opening-note">营业时间 · {{ canteen.openingNote }}</span></div>
        <div class="queue-card"><div class="queue-card-top"><span class="eyebrow">RIGHT NOW / CROWD REPORT</span><span class="queue-dot" :class="`tone-${getQueueTone(canteen.crowd?.waitMinutes ?? null)}`"></span></div><strong>{{ getQueueLabel(canteen.crowd?.waitMinutes ?? null) }}</strong><p>{{ reportFreshnessLabel(canteen.crowd?.reportedAt ?? null) }}<span v-if="canteen.crowd?.reporterName"> · {{ canteen.crowd.reporterName }}</span></p><span class="queue-scale">1 = 空 · 5 = 很挤</span></div>
      </section>

      <section class="detail-columns">
        <div class="menu-panel"><div class="section-heading compact-heading"><div><span class="eyebrow">01 / TODAY'S MENU</span><h2>今天的窗口菜单</h2></div><span class="menu-date">{{ today.replaceAll('-', '.') }}</span></div>
          <div v-if="menu.length" class="menu-list">
            <template v-for="category in categoryGroups" :key="category"><div class="menu-category-label">{{ category }}</div><article v-for="item in menu.filter((entry) => entry.dish.category === category)" :key="item.id" class="menu-row" :class="{ unavailable: !item.isAvailable }"><div class="dish-thumb" :class="`thumb-${item.dish.category === '面食' ? 'noodle' : item.dish.category === '素食' ? 'green' : 'rice'}`"><span>{{ item.dish.name.slice(0, 1) }}</span></div><div class="dish-copy"><h3>{{ item.dish.name }} <span v-if="!item.isAvailable" class="sold-out">暂时售罄</span></h3><p>{{ item.dish.description }}</p><div class="dish-tags"><span v-for="tag in item.dish.tags" :key="tag">{{ tag }}</span></div></div><strong class="dish-price">¥{{ item.price.toFixed(2) }}</strong></article></template>
          </div><div v-else class="menu-empty"><span>⌁</span><strong>今天的菜单还没上架</strong><p>试试稍后再看，菜单管理员会持续更新。</p></div>
        </div>

        <aside class="report-column"><meal-insights :canteen-id="id" api-base="/api" />
          <section class="report-card"><span class="eyebrow">YOUR 20 SECONDS MATTER</span><h3>刚刚排了多久？</h3><p>排队信息 30 分钟后过期，拍脑袋的数据不会误导别人。</p><div class="report-fields"><label>大概等待时间 <span><input v-model.number="waitMinutes" type="number" min="0" max="120" /> 分钟</span></label><label>当前排队程度<select v-model.number="queueLevel"><option :value="1">1 · 很空</option><option :value="2">2 · 较空</option><option :value="3">3 · 正常</option><option :value="4">4 · 较挤</option><option :value="5">5 · 很挤</option></select></label><label>补充一句 <input v-model="note" maxlength="120" placeholder="比如：窗口 3 排得更快" /></label></div><button class="button button-dark button-wide" :disabled="submitting" @click="submitReport">{{ submitting ? '正在发送…' : session.user.value ? '更新排队情报' : '登录后帮忙上报' }} <span>↗</span></button><small class="report-footnote">每个账号对同一食堂每 5 分钟可上报一次</small></section>
        </aside>
      </section>
    </template>
  </div>
</template>

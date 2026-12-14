<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import CanteenCard from '../components/CanteenCard.vue'
import { mealCategories, buildRecommendationQuery, getQueueTone, getQueueLabel } from '../domain/filters.js'
import { ApiError, api } from '../services/api.js'
import type { Canteen, Recommendation } from '../types.js'

const emit = defineEmits<{ notify: [message: string]; requestLogin: [] }>()
const canteens = ref<Canteen[]>([])
const recommendations = ref<Recommendation[]>([])
const canteenError = ref('')
const recommendationError = ref('')
const loading = ref(true)
const maxPrice = ref(18)
const maxWait = ref(30)
const category = ref<(typeof mealCategories)[number]>('全部')
const query = computed(() => buildRecommendationQuery({ maxPrice: maxPrice.value, maxWait: maxWait.value, category: category.value }))
const categoryChoices = mealCategories
const featured = computed(() => recommendations.value[0] ?? null)

async function loadCanteens() {
  canteenError.value = ''
  try { canteens.value = await api.canteens() }
  catch (error) { canteenError.value = error instanceof ApiError ? error.message : '食堂列表暂时没加载出来' }
}

async function loadRecommendations() {
  loading.value = true
  recommendationError.value = ''
  try { recommendations.value = await api.recommendations(query.value) }
  catch (error) { recommendationError.value = error instanceof ApiError ? error.message : '推荐暂时无法刷新' }
  finally { loading.value = false }
}

async function refresh() {
  await Promise.all([loadCanteens(), loadRecommendations()])
}

onMounted(refresh)
watch(query, loadRecommendations)
</script>

<template>
  <div class="home-page">
    <section class="hero-grid">
      <div class="hero-copy">
        <span class="eyebrow hero-eyebrow"><i></i> CAMPUS FOOD, LESS GUESSING</span>
        <h1>今天这顿，<br /><em>不用再纠结。</em></h1>
        <p class="hero-lede">把菜单、价格和同学刚发的排队情报放到一起。看一眼，心里就有数。</p>
        <div class="hero-actions"><a class="button button-lime" href="#today-menu">帮我挑一顿 <span>↓</span></a><a class="text-link" href="#canteens">先看看食堂 <span>↗</span></a></div>
        <div class="hero-proof"><div class="proof-avatars"><span>禾</span><span>饭</span><span>点</span></div><p><strong>实用情报来自同学</strong><br /><small>每条都有时间戳，过时就不再冒充实时。</small></p></div>
      </div>
      <div class="hero-visual" aria-label="食堂菜单卡片示意">
        <div class="visual-caption"><span>NO. 01 / LUNCH NOTE</span><span>12:18 PM</span></div>
        <div class="plate-art"><div class="plate-ring"><span class="plate-sun"></span><span class="plate-greens"></span><span class="plate-rice"></span><span class="plate-protein"></span><span class="plate-tomato"></span></div><span class="plate-shadow"></span></div>
        <div class="floating-note note-top"><span class="note-icon">↗</span><div><small>青禾食堂 · 最新排队</small><strong>约 6 分钟</strong></div><i class="note-live">刚刚更新</i></div>
        <div class="floating-note note-bottom"><span class="note-price">¥</span><div><small>今天的好价菜</small><strong>从 11 元开始</strong></div><span class="note-star">✳</span></div>
        <span class="visual-number">FM<br />RADAR</span>
      </div>
    </section>

    <section class="signal-row" aria-label="平台信息">
      <div><span class="signal-number">01</span><span>看清今日菜单</span></div><div><span class="signal-number">02</span><span>按预算找好价</span></div><div><span class="signal-number">03</span><span>排队信息有时效</span></div><div class="signal-date"><span>GOOD FOOD, GOOD DAY.</span><span>今天也要好好吃饭 ↗</span></div>
    </section>

    <section id="today-menu" class="recommend-section">
      <div class="section-heading">
        <div><span class="eyebrow">01 / YOUR LUNCH SHORTLIST</span><h2>给今天，挑个刚刚好的。</h2></div>
        <button class="button button-outline" @click="refresh">更新情报 <span>↻</span></button>
      </div>
      <div class="filter-panel">
        <div class="filter-intro"><span class="filter-icon">⌕</span><div><strong>先说说你的饭点偏好</strong><small>不用注册也能看菜单和比较价格</small></div></div>
        <label class="range-filter"><span>预算上限 <strong>¥{{ maxPrice }}</strong></span><input v-model.number="maxPrice" type="range" min="8" max="35" step="1" aria-label="预算上限" /></label>
        <label class="range-filter"><span>最多等 <strong>{{ maxWait }} 分钟</strong></span><input v-model.number="maxWait" type="range" min="0" max="60" step="5" aria-label="最多等待时间" /></label>
        <div class="category-filter" aria-label="菜品类别"><button v-for="choice in categoryChoices" :key="choice" :class="{ selected: category === choice }" @click="category = choice">{{ choice }}</button></div>
      </div>

      <p v-if="recommendationError" class="inline-error" role="alert">{{ recommendationError }} <button @click="loadRecommendations">重试</button></p>
      <div v-else-if="loading" class="loading-grid"><div v-for="i in 3" :key="i" class="skeleton-card"></div></div>
      <div v-else-if="recommendations.length" class="meal-grid">
        <article v-for="(item, index) in recommendations.slice(0, 6)" :key="item.id" class="meal-card" :class="{ 'meal-featured': item.id === featured?.id }">
          <div class="meal-art" :class="`meal-art-${index % 4}`"><span class="meal-category">{{ item.category }}</span><span class="meal-bowl"><i></i><b></b><em></em></span><span v-if="item.id === featured?.id" class="meal-pick">MATCH / 01</span></div>
          <div class="meal-body">
            <div class="meal-topline"><span>{{ item.canteenName }}</span><span class="queue-dot" :class="`tone-${getQueueTone(item.waitMinutes)}`"></span></div>
            <h3>{{ item.dishName }}</h3>
            <p>{{ item.tags.join(' · ') || item.category }}</p>
            <div class="meal-bottom"><strong>¥{{ item.price.toFixed(2) }}</strong><span>{{ getQueueLabel(item.waitMinutes) }}</span></div>
            <RouterLink :to="`/canteens/${item.canteenId}`" class="card-link">看菜单与详情 <span>→</span></RouterLink>
          </div>
        </article>
      </div>
      <div v-else class="empty-state"><span>☼</span><strong>没有找到符合条件的菜</strong><p>把预算或等待时间放宽一点，再看看附近食堂。</p><button class="button button-outline" @click="maxPrice = 35; maxWait = 60; category = '全部'">放宽条件</button></div>
    </section>

    <section id="canteens" class="canteen-section">
      <div class="section-heading canteen-heading"><div><span class="eyebrow">02 / AROUND CAMPUS</span><h2>看看今天哪儿合适。</h2><p>菜单有价格，排队有更新时间。信息不够新，我们会直接告诉你。</p></div><span class="canteen-count">{{ canteens.length.toString().padStart(2, '0') }}<small> 个食堂</small></span></div>
      <p v-if="canteenError" class="inline-error" role="alert">{{ canteenError }} <button @click="loadCanteens">重试</button></p>
      <div v-else class="canteen-grid"><CanteenCard v-for="(canteen, index) in canteens" :key="canteen.id" :canteen="canteen" :index="index" /><div v-if="canteens.length === 0" class="empty-canteen">暂时没有食堂信息</div></div>
    </section>

    <section class="community-banner"><div><span class="eyebrow">03 / PASS THE SIGNAL ON</span><h2>刚刚排完队？<br /><em>留句话，帮下一个人。</em></h2><p>排队情报 30 分钟后自动过期。新鲜的消息，才会影响推荐。</p></div><button class="button button-dark" @click="emit('requestLogin')">上报一条情报 <span>↗</span></button><span class="banner-mark">FM</span></section>
  </div>
</template>

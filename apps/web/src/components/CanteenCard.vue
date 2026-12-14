<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { getQueueLabel, getQueueTone, reportFreshnessLabel } from '../domain/filters.js'
import type { Canteen } from '../types.js'

defineProps<{ canteen: Canteen; index: number }>()
</script>

<template>
  <RouterLink class="canteen-card" :to="`/canteens/${canteen.id}`">
    <div class="canteen-art" :class="`art-${index % 3}`">
      <span class="art-orbit orbit-one"></span><span class="art-orbit orbit-two"></span>
      <span class="art-label">{{ String(index + 1).padStart(2, '0') }} / CANTEEN</span>
      <span class="art-stamp">饭<br />点</span>
    </div>
    <div class="canteen-info">
      <div class="canteen-title"><div><span class="eyebrow">{{ canteen.location }}</span><h3>{{ canteen.name }}</h3></div><span class="arrow-circle">↗</span></div>
      <p>{{ canteen.description }}</p>
      <div class="queue-line">
        <span class="queue-dot" :class="`tone-${getQueueTone(canteen.crowd?.waitMinutes ?? null)}`"></span>
        <strong>{{ getQueueLabel(canteen.crowd?.waitMinutes ?? null) }}</strong>
      </div>
      <span class="freshness">{{ reportFreshnessLabel(canteen.crowd?.reportedAt ?? null) }}</span>
    </div>
  </RouterLink>
</template>

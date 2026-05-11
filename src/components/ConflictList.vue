<template>
  <div class="conflict-list">
    <div class="conflict-header">
      <span class="conflict-title">
        ⚠️ 冲突检测 ({{ conflicts.length }} 个冲突)
      </span>
    </div>
    <div class="conflict-items">
      <div
        v-for="conflict in conflicts"
        :key="conflict.id"
        class="conflict-item"
        @click="handleConflictClick(conflict)"
      >
        <span class="conflict-icon">🔴</span>
        <span class="conflict-description">{{ conflict.description }}</span>
        <span class="conflict-action">点击定位</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTimelineStore } from '../stores/timelineStore'
import { storeToRefs } from 'pinia'
import type { Conflict } from '../types'

const store = useTimelineStore()
const { conflicts } = storeToRefs(store)

const handleConflictClick = (conflict: Conflict) => {
  store.focusOnConflict(conflict)
}
</script>

<style scoped>
.conflict-list {
  background-color: #1a1a2e;
  border-top: 2px solid #e94560;
  max-height: 150px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.conflict-header {
  padding: 8px 16px;
  background-color: #16213e;
  border-bottom: 1px solid #2a2a4a;
}

.conflict-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #e94560;
}

.conflict-items {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

.conflict-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.conflict-item:hover {
  background-color: #2a2a4a;
}

.conflict-icon {
  font-size: 1rem;
  flex-shrink: 0;
}

.conflict-description {
  flex: 1;
  font-size: 0.875rem;
  color: #c0c0c0;
}

.conflict-action {
  font-size: 0.75rem;
  color: #e94560;
  flex-shrink: 0;
  font-weight: 500;
}
</style>

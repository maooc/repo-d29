<template>
  <div class="app-container">
    <header class="app-header">
      <h1>时间轴片段编辑器</h1>
      <Toolbar />
    </header>
    
    <main class="app-main">
      <Timeline />
    </main>
    
    <ConflictList v-if="hasConflicts" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTimelineStore } from './stores/timelineStore'
import Toolbar from './components/Toolbar.vue'
import Timeline from './components/Timeline.vue'
import ConflictList from './components/ConflictList.vue'

const store = useTimelineStore()
const hasConflicts = computed(() => store.hasConflicts)
</script>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #16213e;
}

.app-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background-color: #0f0f23;
  border-bottom: 1px solid #2a2a4a;
}

.app-header h1 {
  font-size: 1.25rem;
  font-weight: 600;
  color: #e94560;
  margin: 0;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .app-header {
    flex-direction: column;
    align-items: stretch;
    padding: 8px 12px;
  }

  .app-header h1 {
    font-size: 1.1rem;
    text-align: center;
  }
}

.app-main {
  flex: 1;
  overflow: hidden;
}
</style>

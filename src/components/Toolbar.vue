<template>
  <div class="toolbar">
    <div class="toolbar-group">
      <button
        class="toolbar-btn"
        :disabled="!canUndo"
        @click="handleUndo"
        title="撤销 (Ctrl+Z)"
      >
        ↶ 撤销
      </button>
      <button
        class="toolbar-btn"
        :disabled="!canRedo"
        @click="handleRedo"
        title="重做 (Ctrl+Y)"
      >
        ↷ 重做
      </button>
    </div>

    <div class="toolbar-divider"></div>

    <div class="toolbar-group">
      <span class="label">缩放:</span>
      <button class="toolbar-btn" @click="zoomOut" title="缩小">
        −
      </button>
      <span class="zoom-value">{{ zoomPercent }}%</span>
      <button class="toolbar-btn" @click="zoomIn" title="放大">
        +
      </button>
    </div>

    <div class="toolbar-divider"></div>

    <div class="toolbar-group">
      <label class="checkbox-label">
        <input
          type="checkbox"
          v-model="snapConfig.enableSnapToSeconds"
        />
        <span>吸附整秒</span>
      </label>
      <label class="checkbox-label">
        <input
          type="checkbox"
          v-model="snapConfig.enableSnapToClips"
        />
        <span>吸附片段</span>
      </label>
      <label class="checkbox-label">
        <input
          type="checkbox"
          v-model="snapConfig.enableSnapToPlayhead"
        />
        <span>吸附播放头</span>
      </label>
    </div>

    <div class="toolbar-divider"></div>

    <div class="toolbar-group">
      <label class="input-label">
        吸附阈值:
        <input
          type="number"
          v-model.number="snapConfig.threshold"
          min="1"
          max="50"
          class="input-number"
        />
        px
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'
import { storeToRefs } from 'pinia'

const store = useTimelineStore()
const { canUndo, canRedo, viewState, snapConfig } = storeToRefs(store)

const zoomPercent = computed(() => Math.round(viewState.value.zoom * 100))

const handleUndo = () => {
  store.undo()
}

const handleRedo = () => {
  store.redo()
}

const zoomIn = () => {
  store.setZoom(viewState.value.zoom + 0.25)
}

const zoomOut = () => {
  store.setZoom(viewState.value.zoom - 0.25)
}
</script>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
}

.toolbar-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.toolbar-divider {
  width: 1px;
  height: 20px;
  background-color: #2a2a4a;
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .toolbar {
    justify-content: center;
    gap: 6px;
  }

  .toolbar-divider {
    display: none;
  }

  .toolbar-group {
    gap: 4px;
  }
}

@media (max-width: 480px) {
  .checkbox-label span {
    display: none;
  }

  .input-label span:first-child {
    display: none;
  }

  .label {
    display: none;
  }
}

.toolbar-btn {
  padding: 6px 12px;
  background-color: #2a2a4a;
  color: #eaeaea;
  border-radius: 4px;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.toolbar-btn:hover:not(:disabled) {
  background-color: #3a3a5a;
}

.toolbar-btn:active:not(:disabled) {
  background-color: #4a4a6a;
}

.label {
  color: #a0a0a0;
  margin-right: 4px;
}

.zoom-value {
  min-width: 48px;
  text-align: center;
  font-weight: 500;
  color: #e94560;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
  color: #c0c0c0;
}

.checkbox-label input[type='checkbox'] {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: #e94560;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #c0c0c0;
}

.input-number {
  width: 50px;
  padding: 4px 8px;
  background-color: #2a2a4a;
  border: 1px solid #3a3a5a;
  border-radius: 4px;
  color: #eaeaea;
  font-size: 0.875rem;
  text-align: center;
}

.input-number:focus {
  outline: none;
  border-color: #e94560;
}
</style>

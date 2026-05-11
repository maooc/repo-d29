<template>
  <div
    class="clip"
    :class="{
      'clip-selected': isSelected,
      'clip-locked': clip.isLocked,
      'clip-conflict': isInConflict
    }"
    :style="clipStyle"
    @mousedown="handleMouseDown"
    @dblclick="handleDoubleClick"
  >
    <div class="clip-content">
      <span class="clip-name">{{ clip.name }}</span>
      <span class="clip-time">{{ formattedTime }}</span>
    </div>
    <div v-if="clip.isLocked" class="clip-lock-icon">🔒</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Clip as ClipType } from '../types'

const props = defineProps<{
  clip: ClipType
  isSelected: boolean
  isInConflict: boolean
  pixelPerSecond: number
  offsetX?: number
}>()

const emit = defineEmits<{
  mousedown: [e: MouseEvent]
  dblclick: []
}>()

const offset = props.offsetX || 0

const clipStyle = computed(() => ({
  left: (props.clip.startTime * props.pixelPerSecond + offset) + 'px',
  width: (props.clip.endTime - props.clip.startTime) * props.pixelPerSecond + 'px',
  backgroundColor: props.clip.color
}))

const formattedTime = computed(() => {
  const duration = props.clip.endTime - props.clip.startTime
  return `${duration.toFixed(2)}s`
})

const handleMouseDown = (e: MouseEvent) => {
  emit('mousedown', e)
}

const handleDoubleClick = () => {
  emit('dblclick')
}
</script>

<style scoped>
.clip {
  position: absolute;
  top: 8px;
  bottom: 8px;
  border-radius: 6px;
  cursor: grab;
  user-select: none;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  transition: box-shadow 0.2s, transform 0.1s;
  border: 2px solid transparent;
}

.clip:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  transform: translateY(-1px);
}

.clip:active {
  cursor: grabbing;
}

.clip-selected {
  border-color: #e94560;
  box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.5), 0 4px 12px rgba(0, 0, 0, 0.4);
}

.clip-locked {
  cursor: not-allowed;
  opacity: 0.7;
}

.clip-locked:active {
  cursor: not-allowed;
}

.clip-conflict {
  border-color: #ff0000 !important;
  box-shadow: 0 0 0 2px rgba(255, 0, 0, 0.5), 0 4px 12px rgba(0, 0, 0, 0.4);
  animation: conflict-pulse 1.5s ease-in-out infinite;
}

@keyframes conflict-pulse {
  0%, 100% {
    box-shadow: 0 0 0 2px rgba(255, 0, 0, 0.5), 0 4px 12px rgba(0, 0, 0, 0.4);
  }
  50% {
    box-shadow: 0 0 0 4px rgba(255, 0, 0, 0.7), 0 4px 12px rgba(0, 0, 0, 0.4);
  }
}

.clip-content {
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100%;
  padding: 0 12px;
  color: white;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  min-width: 0;
}

.clip-name {
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.clip-time {
  font-size: 0.75rem;
  opacity: 0.9;
  white-space: nowrap;
}

.clip-lock-icon {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 0.75rem;
  opacity: 0.8;
}
</style>

<template>
  <div
    class="timeline-container"
    ref="containerRef"
    @mousedown="handleContainerMouseDown"
    @wheel="handleWheel"
  >
    <div class="timeline-layout">
      <div class="timeline-sidebar">
        <div class="sidebar-header">轨道 1</div>
        <div class="sidebar-body">
          <div class="track-controls">
            <button
              v-if="hasSelectedClips"
              class="lock-btn"
              @click="toggleSelectedLock"
              title="切换锁定"
            >
              {{ allSelectedLocked ? '🔒' : '🔓' }}
            </button>
          </div>
        </div>
      </div>

      <div
        class="timeline-scroll-area"
        ref="scrollAreaRef"
        @scroll="handleScroll"
      >
        <div
          class="timeline-content"
          :style="{ width: contentFullWidth + 'px' }"
        >
          <div
            class="timeline-ruler"
            ref="rulerRef"
            @click="handleRulerClick"
          >
            <div
              v-for="tick in visibleTicks"
              :key="tick.value"
              class="ruler-tick"
              :class="{ 'major-tick': tick.isMajor }"
              :style="{ left: tick.position + 'px' }"
            >
              <span v-if="tick.showLabel" class="tick-label">
                {{ tick.label }}
              </span>
            </div>
          </div>

          <div
            class="timeline-track"
            ref="trackRef"
            @click="handleTrackClick"
          >
            <div
              v-for="gridLine in visibleGridLines"
              :key="gridLine.value"
              class="grid-line"
              :class="{ 'major-grid': gridLine.isMajor }"
              :style="{ left: gridLine.position + 'px' }"
            ></div>

            <div
              class="playhead"
              :style="{ left: playheadPixelPosition + 'px' }"
            >
              <div class="playhead-head"></div>
              <div class="playhead-line"></div>
            </div>

            <Clip
              v-for="clip in clips"
              :key="clip.id"
              :clip="clip"
              :is-selected="selectedClipIds.has(clip.id)"
              :is-in-conflict="isClipInConflict(clip.id)"
              :pixel-per-second="pixelsPerSecond"
              :offset-x="offsetPadding"
              @mousedown="handleClipMouseDown($event, clip)"
              @dblclick="toggleLock(clip.id)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'
import { storeToRefs } from 'pinia'
import Clip from './Clip.vue'
import type { Clip as ClipType } from '../types'

const store = useTimelineStore()
const { clips, selectedClipIds, viewState, conflicts, hasSelectedClips } = storeToRefs(store)

const containerRef = ref<HTMLDivElement | null>(null)
const scrollAreaRef = ref<HTMLDivElement | null>(null)
const trackRef = ref<HTMLDivElement | null>(null)
const rulerRef = ref<HTMLDivElement | null>(null)

const dragStartX = ref(0)
const dragStartScrollLeft = ref(0)
const isScrolling = ref(false)
const isProgrammaticScroll = ref(false)

const dragState = ref<{
  isActive: boolean
  anchorClipId: string | null
  clipIds: string[]
  startPositions: Map<string, { startTime: number; endTime: number }>
  startX: number
  hasMoved: boolean
}>({
  isActive: false,
  anchorClipId: null,
  clipIds: [],
  startPositions: new Map(),
  startX: 0,
  hasMoved: false
})

const MIN_TICK_GAP_PX = 50
const MIN_LABEL_GAP_PX = 100
const CONTENT_PADDING = 30

const offsetPadding = CONTENT_PADDING

const pixelsPerSecond = computed(() => 50 * viewState.value.zoom)
const contentPadding = computed(() => CONTENT_PADDING)

const scrollLeft = computed(() => viewState.value.scrollLeft)

const maxTime = computed(() => {
  if (clips.value.length === 0) return 30
  const maxEnd = Math.max(...clips.value.map(c => c.endTime))
  return Math.max(maxEnd + 5, 30)
})

const contentWidth = computed(() => {
  return maxTime.value * pixelsPerSecond.value
})

const contentFullWidth = computed(() => {
  return contentWidth.value + CONTENT_PADDING * 2
})

const playheadPixelPosition = computed(
  () => viewState.value.playheadPosition * pixelsPerSecond.value + CONTENT_PADDING
)

const tickStep = computed(() => {
  const pixels = pixelsPerSecond.value
  
  let step = 0.5
  
  if (pixels * step < MIN_TICK_GAP_PX) {
    step = 1
  }
  if (pixels * step < MIN_TICK_GAP_PX) {
    step = 2
  }
  if (pixels * step < MIN_TICK_GAP_PX) {
    step = 5
  }
  if (pixels * step < MIN_TICK_GAP_PX) {
    step = 10
  }
  
  return step
})

const labelInterval = computed(() => {
  const pixelsPerTick = pixelsPerSecond.value * tickStep.value
  
  let interval = 1
  
  if (pixelsPerTick * interval < MIN_LABEL_GAP_PX) {
    interval = 2
  }
  if (pixelsPerTick * interval < MIN_LABEL_GAP_PX) {
    interval = 5
  }
  
  return interval
})

const visibleTicks = computed(() => {
  const result: {
    value: number
    position: number
    label: string
    isMajor: boolean
    showLabel: boolean
  }[] = []

  const step = tickStep.value
  const labelInt = labelInterval.value

  for (let t = 0; t <= maxTime.value; t += step) {
    const tickValue = Math.round(t * 10) / 10
    const isMajor = Math.round(t * 10) % (labelInt * step * 10) === 0
    
    result.push({
      value: tickValue,
      position: t * pixelsPerSecond.value + CONTENT_PADDING,
      label: Number.isInteger(tickValue) ? `${tickValue}s` : `${tickValue.toFixed(1)}s`,
      isMajor,
      showLabel: isMajor
    })
  }
  return result
})

const visibleGridLines = computed(() => {
  const result: {
    value: number
    position: number
    isMajor: boolean
  }[] = []

  const step = tickStep.value
  const labelInt = labelInterval.value

  for (let t = 0; t <= maxTime.value; t += step) {
    const isMajor = Math.round(t * 10) % (labelInt * step * 10) === 0
    result.push({
      value: t,
      position: t * pixelsPerSecond.value + CONTENT_PADDING,
      isMajor
    })
  }
  return result
})

const allSelectedLocked = computed(() => {
  const selected = clips.value.filter(c => selectedClipIds.value.has(c.id))
  return selected.length > 0 && selected.every(c => c.isLocked)
})

const isClipInConflict = (clipId: string): boolean => {
  return conflicts.value.some(
    c => c.clipId1 === clipId || c.clipId2 === clipId
  )
}

const toggleLock = (clipId: string) => {
  store.toggleLock(clipId)
}

const toggleSelectedLock = () => {
  const shouldLock = !allSelectedLocked.value
  selectedClipIds.value.forEach(id => {
    const clip = clips.value.find(c => c.id === id)
    if (clip && clip.isLocked !== shouldLock) {
      store.toggleLock(id)
    }
  })
}

const syncScrollToState = () => {
  if (!scrollAreaRef.value) return
  const targetScrollLeft = scrollLeft.value
  if (Math.abs(scrollAreaRef.value.scrollLeft - targetScrollLeft) > 1) {
    isProgrammaticScroll.value = true
    scrollAreaRef.value.scrollLeft = targetScrollLeft
  }
}

watch(scrollLeft, () => {
  syncScrollToState()
})

const handleScroll = () => {
  if (isProgrammaticScroll.value) {
    isProgrammaticScroll.value = false
    return
  }
  if (scrollAreaRef.value) {
    store.setScrollLeft(scrollAreaRef.value.scrollLeft)
  }
}

const handleContainerMouseDown = (e: MouseEvent) => {
  if (e.target === containerRef.value) {
    store.deselectAll()
  }
}

const handleTrackClick = (e: MouseEvent) => {
  if (e.target === trackRef.value) {
    store.deselectAll()
  }
}

const handleRulerClick = (e: MouseEvent) => {
  if (!rulerRef.value) return
  const rect = rulerRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left + scrollLeft.value - contentPadding.value
  const time = x / pixelsPerSecond.value
  store.setPlayhead(Math.max(0, time))
}

const handleClipMouseDown = (e: MouseEvent, clip: ClipType) => {
  e.preventDefault()
  e.stopPropagation()

  if (clip.isLocked) return

  const isMultiSelect = e.shiftKey

  if (isMultiSelect) {
    store.selectClip(clip.id, true)
  } else if (!selectedClipIds.value.has(clip.id)) {
    store.selectClip(clip.id, false)
  }

  const draggingIds = Array.from(selectedClipIds.value).filter(id => {
    const c = clips.value.find(cc => cc.id === id)
    return c && !c.isLocked
  })

  if (draggingIds.length === 0) return

  const startPositions = new Map(
    draggingIds.map(id => {
      const c = clips.value.find(cc => cc.id === id)!
      return [id, { startTime: c.startTime, endTime: c.endTime }]
    })
  )

  dragState.value = {
    isActive: true,
    anchorClipId: clip.id,
    clipIds: draggingIds,
    startPositions,
    startX: e.clientX,
    hasMoved: false
  }

  store.isDragging = true
}

const handleMouseMove = (e: MouseEvent) => {
  if (isScrolling.value) {
    const deltaX = e.clientX - dragStartX.value
    const newScrollLeft = dragStartScrollLeft.value - deltaX
    store.setScrollLeft(Math.max(0, newScrollLeft))
    return
  }

  if (!dragState.value.isActive || !dragState.value.anchorClipId) return

  dragState.value.hasMoved = true

  const deltaX = e.clientX - dragState.value.startX
  const deltaSeconds = deltaX / pixelsPerSecond.value

  const newPositions = store.moveClipsGroupWithSnap(
    dragState.value.anchorClipId,
    dragState.value.clipIds,
    deltaSeconds,
    dragState.value.startPositions
  )

  if (newPositions) {
    for (const pos of newPositions) {
      store.updateClip(pos.clip.id, {
        startTime: pos.newStartTime,
        endTime: pos.newEndTime
      })
    }
  }
}

const handleMouseUp = () => {
  if (dragState.value.isActive) {
    if (dragState.value.hasMoved) {
      store.saveState()
    }
    dragState.value.isActive = false
    store.isDragging = false
  }
  isScrolling.value = false
}

const handleWheel = (e: WheelEvent) => {
  e.preventDefault()

  if (e.ctrlKey || e.metaKey) {
    const delta = e.deltaY > 0 ? -0.25 : 0.25
    store.setZoom(viewState.value.zoom + delta)
  } else {
    if (scrollAreaRef.value) {
      const delta = e.deltaX || e.deltaY
      scrollAreaRef.value.scrollLeft += delta
    }
  }
}

onMounted(() => {
  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('mouseup', handleMouseUp)
  nextTick(() => {
    syncScrollToState()
  })
})

onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('mouseup', handleMouseUp)
})
</script>

<style scoped>
.timeline-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #0f0f23;
  overflow: hidden;
}

.timeline-layout {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.timeline-sidebar {
  display: flex;
  flex-direction: column;
  width: 120px;
  min-width: 120px;
  max-width: 120px;
  flex-shrink: 0;
  background-color: #16213e;
  border-right: 1px solid #2a2a4a;
}

.sidebar-header {
  padding: 10px 12px;
  font-size: 0.8125rem;
  color: #a0a0a0;
  background-color: #1a1a2e;
  border-bottom: 1px solid #2a2a4a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-height: 41px;
  display: flex;
  align-items: center;
}

.sidebar-body {
  flex: 1;
  padding: 8px 12px;
  display: flex;
  align-items: flex-start;
  min-height: 0;
}

.track-controls {
  display: flex;
  gap: 6px;
}

.lock-btn {
  padding: 4px 8px;
  background-color: #2a2a4a;
  border-radius: 4px;
  font-size: 0.875rem;
  transition: background-color 0.2s;
}

.lock-btn:hover {
  background-color: #3a3a5a;
}

.timeline-scroll-area {
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
  min-width: 0;
}

.timeline-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  box-sizing: content-box;
}

.timeline-ruler {
  position: relative;
  height: 40px;
  min-height: 40px;
  background-color: #1a1a2e;
  border-bottom: 1px solid #2a2a4a;
  cursor: pointer;
  flex-shrink: 0;
}

.ruler-tick {
  position: absolute;
  bottom: 0;
  width: 1px;
  height: 8px;
  background-color: #3a3a5a;
}

.ruler-tick.major-tick {
  height: 14px;
  background-color: #5a5a7a;
}

.tick-label {
  position: absolute;
  top: 4px;
  left: 4px;
  font-size: 0.6875rem;
  color: #8080a0;
  white-space: nowrap;
  font-weight: 500;
}

.timeline-track {
  flex: 1;
  position: relative;
  background-color: #0a0a1a;
  min-height: 80px;
  min-width: 0;
}

.grid-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background-color: #151528;
}

.grid-line.major-grid {
  background-color: #1a1a35;
}

.playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  z-index: 10;
  pointer-events: none;
}

.playhead-head {
  position: absolute;
  top: -6px;
  left: 50%;
  transform: translateX(-50%);
  width: 12px;
  height: 12px;
  background-color: #e94560;
  border-radius: 2px;
  clip-path: polygon(50% 100%, 0 0, 100% 0);
}

.playhead-line {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 100%;
  background-color: #e94560;
}

@media (max-width: 768px) {
  .timeline-sidebar {
    width: 80px;
    min-width: 80px;
    max-width: 80px;
  }

  .sidebar-header {
    padding: 8px 10px;
    font-size: 0.75rem;
    min-height: 37px;
  }

  .tick-label {
    font-size: 0.625rem;
  }
}

@media (max-width: 480px) {
  .timeline-sidebar {
    width: 50px;
    min-width: 50px;
    max-width: 50px;
  }

  .sidebar-header {
    padding: 6px 8px;
    font-size: 0.625rem;
    min-height: 33px;
  }

  .sidebar-body {
    padding: 4px 6px;
  }

  .tick-label {
    font-size: 0.5625rem;
  }
}

.timeline-scroll-area::-webkit-scrollbar {
  height: 14px;
}

.timeline-scroll-area::-webkit-scrollbar-track {
  background-color: #1a1a2e;
  border-top: 1px solid #2a2a4a;
}

.timeline-scroll-area::-webkit-scrollbar-thumb {
  background-color: #4a4a6a;
  border-radius: 7px;
  border: 2px solid #1a1a2e;
  min-width: 50px;
}

.timeline-scroll-area::-webkit-scrollbar-thumb:hover {
  background-color: #5a5a7a;
}

.timeline-scroll-area::-webkit-scrollbar-thumb:active {
  background-color: #6a6a8a;
}
</style>

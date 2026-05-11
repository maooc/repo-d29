import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Clip, Conflict, HistoryState, ViewState, SnapConfig } from '../types'
import { DEFAULT_SNAP_CONFIG, DEFAULT_VIEW_STATE } from '../types'

const generateId = (): string => Math.random().toString(36).substring(2, 9)

const createInitialClips = (): Clip[] => [
  { id: generateId(), name: '开场动画', startTime: 0, endTime: 3, color: '#3B82F6', isLocked: false },
  { id: generateId(), name: '淡入效果', startTime: 2, endTime: 5, color: '#10B981', isLocked: false },
  { id: generateId(), name: '旋转动画', startTime: 6, endTime: 9, color: '#F59E0B', isLocked: false },
  { id: generateId(), name: '缩放效果', startTime: 8, endTime: 12, color: '#EF4444', isLocked: false },
  { id: generateId(), name: '结尾动画', startTime: 14, endTime: 18, color: '#8B5CF6', isLocked: true }
]

export const useTimelineStore = defineStore('timeline', () => {
  const clips = ref<Clip[]>(createInitialClips())
  const selectedClipIds = ref<Set<string>>(new Set())
  const snapConfig = ref<SnapConfig>({ ...DEFAULT_SNAP_CONFIG })
  const viewState = ref<ViewState>({ ...DEFAULT_VIEW_STATE })
  const history = ref<HistoryState[]>([])
  const historyIndex = ref<number>(-1)
  const isDragging = ref<boolean>(false)

  const saveCurrentState = () => {
    const state: HistoryState = {
      clips: JSON.parse(JSON.stringify(clips.value)),
      selectedClipIds: new Set(selectedClipIds.value)
    }
    return state
  }

  const restoreState = (state: HistoryState) => {
    clips.value = JSON.parse(JSON.stringify(state.clips))
    selectedClipIds.value = new Set(state.selectedClipIds)
  }

  const initHistory = () => {
    history.value = [saveCurrentState()]
    historyIndex.value = 0
  }

  initHistory()

  const conflicts = computed<Conflict[]>(() => {
    const result: Conflict[] = []
    const checkedPairs = new Set<string>()

    for (let i = 0; i < clips.value.length; i++) {
      for (let j = i + 1; j < clips.value.length; j++) {
        const clip1 = clips.value[i]
        const clip2 = clips.value[j]
        const pairKey = [clip1.id, clip2.id].sort().join('-')

        if (checkedPairs.has(pairKey)) continue

        const hasOverlap = !(clip1.endTime <= clip2.startTime || clip2.endTime <= clip1.startTime)

        if (hasOverlap) {
          checkedPairs.add(pairKey)
          result.push({
            id: generateId(),
            clipId1: clip1.id,
            clipId2: clip2.id,
            description: `片段 "${clip1.name}" (${clip1.startTime.toFixed(2)}s - ${clip1.endTime.toFixed(2)}s) 与片段 "${clip2.name}" (${clip2.startTime.toFixed(2)}s - ${clip2.endTime.toFixed(2)}s) 重叠`
          })
        }
      }
    }

    return result
  })

  const hasConflicts = computed(() => conflicts.value.length > 0)

  const selectedClips = computed(() => {
    return clips.value.filter(clip => selectedClipIds.value.has(clip.id))
  })

  const hasSelectedClips = computed(() => selectedClipIds.value.size > 0)

  const canUndo = computed(() => historyIndex.value > 0)

  const canRedo = computed(() => historyIndex.value < history.value.length - 1)

  const saveState = () => {
    const state = saveCurrentState()

    if (historyIndex.value < history.value.length - 1) {
      history.value = history.value.slice(0, historyIndex.value + 1)
    }

    history.value.push(state)
    historyIndex.value = history.value.length - 1
  }

  const undo = () => {
    if (!canUndo.value) return

    historyIndex.value--
    restoreState(history.value[historyIndex.value])
  }

  const redo = () => {
    if (!canRedo.value) return

    historyIndex.value++
    restoreState(history.value[historyIndex.value])
  }

  const selectClip = (clipId: string, multiSelect: boolean = false) => {
    if (multiSelect) {
      if (selectedClipIds.value.has(clipId)) {
        selectedClipIds.value.delete(clipId)
      } else {
        selectedClipIds.value.add(clipId)
      }
    } else {
      selectedClipIds.value = new Set([clipId])
    }
  }

  const deselectAll = () => {
    selectedClipIds.value.clear()
  }

  const toggleLock = (clipId: string) => {
    const clip = clips.value.find(c => c.id === clipId)
    if (clip) {
      clip.isLocked = !clip.isLocked
      saveState()
    }
  }

  const updateClip = (clipId: string, updates: Partial<Clip>) => {
    const clip = clips.value.find(c => c.id === clipId)
    if (clip) {
      Object.assign(clip, updates)
    }
  }

  const moveSelectedClips = (deltaSeconds: number) => {
    const unlockedSelectedClips = selectedClips.value.filter(clip => !clip.isLocked)
    if (unlockedSelectedClips.length === 0) return

    for (const clip of unlockedSelectedClips) {
      clip.startTime += deltaSeconds
      clip.endTime += deltaSeconds

      if (clip.startTime < 0) {
        const adjust = -clip.startTime
        clip.startTime = 0
        clip.endTime += adjust
      }
    }
  }

  const applySnap = (time: number, excludingClipIds: string[] = []): number => {
    let snappedTime = time
    let minDistance = Infinity

    if (snapConfig.value.enableSnapToSeconds) {
      const nearestSecond = Math.round(time)
      const distance = Math.abs(time - nearestSecond)
      if (distance * viewState.value.zoom * 50 <= snapConfig.value.threshold && distance < minDistance) {
        minDistance = distance
        snappedTime = nearestSecond
      }
    }

    if (snapConfig.value.enableSnapToPlayhead) {
      const playheadTime = viewState.value.playheadPosition
      const distance = Math.abs(time - playheadTime)
      if (distance * viewState.value.zoom * 50 <= snapConfig.value.threshold && distance < minDistance) {
        minDistance = distance
        snappedTime = playheadTime
      }
    }

    if (snapConfig.value.enableSnapToClips) {
      for (const clip of clips.value) {
        if (excludingClipIds.includes(clip.id)) continue

        const edges = [clip.startTime, clip.endTime]
        for (const edge of edges) {
          const distance = Math.abs(time - edge)
          if (distance * viewState.value.zoom * 50 <= snapConfig.value.threshold && distance < minDistance) {
            minDistance = distance
            snappedTime = edge
          }
        }
      }
    }

    return snappedTime
  }

  const calculateSnapAdjustment = (
    startTime: number,
    endTime: number,
    excludingClipIds: string[]
  ): number => {
    const tempStart = startTime
    const tempEnd = endTime

    const snappedStart = applySnap(tempStart, excludingClipIds)
    const snappedEnd = applySnap(tempEnd, excludingClipIds)

    const startDiff = Math.abs(snappedStart - tempStart)
    const endDiff = Math.abs(snappedEnd - tempEnd)

    let adjust = 0
    if (startDiff <= endDiff && startDiff * viewState.value.zoom * 50 <= snapConfig.value.threshold) {
      adjust = snappedStart - tempStart
    } else if (endDiff * viewState.value.zoom * 50 <= snapConfig.value.threshold) {
      adjust = snappedEnd - tempEnd
    }

    return adjust
  }

  const moveClipsGroupWithSnap = (
    anchorClipId: string,
    clipIds: string[],
    deltaSeconds: number,
    originalPositions: Map<string, { startTime: number; endTime: number }>
  ) => {
    const targetClips = clipIds
      .map(id => clips.value.find(c => c.id === id))
      .filter((clip): clip is Clip => clip !== undefined && !clip.isLocked)

    if (targetClips.length === 0) return null

    const anchorOriginal = originalPositions.get(anchorClipId)
    if (!anchorOriginal) return null

    const anchorTempStart = anchorOriginal.startTime + deltaSeconds
    const anchorTempEnd = anchorOriginal.endTime + deltaSeconds

    const snapAdjust = calculateSnapAdjustment(anchorTempStart, anchorTempEnd, clipIds)

    const newPositions = targetClips.map(clip => {
      const original = originalPositions.get(clip.id)!
      let newStartTime = original.startTime + deltaSeconds + snapAdjust
      let newEndTime = original.endTime + deltaSeconds + snapAdjust

      if (newStartTime < 0) {
        const adjust = -newStartTime
        newStartTime = 0
        newEndTime += adjust
      }

      return {
        clip,
        newStartTime,
        newEndTime
      }
    })

    return newPositions
  }

  const moveClipsWithSnap = (clipIds: string[], deltaSeconds: number) => {
    const targetClips = clipIds
      .map(id => clips.value.find(c => c.id === id))
      .filter((clip): clip is Clip => clip !== undefined && !clip.isLocked)

    if (targetClips.length === 0) return null

    const newPositions = targetClips.map(clip => ({
      clip,
      newStartTime: clip.startTime + deltaSeconds,
      newEndTime: clip.endTime + deltaSeconds
    }))

    for (const pos of newPositions) {
      const snappedStart = applySnap(pos.newStartTime, clipIds)
      const snappedEnd = applySnap(pos.newEndTime, clipIds)

      const startDiff = Math.abs(snappedStart - pos.newStartTime)
      const endDiff = Math.abs(snappedEnd - pos.newEndTime)

      if (startDiff <= endDiff) {
        const adjust = snappedStart - pos.newStartTime
        pos.newStartTime = snappedStart
        pos.newEndTime += adjust
      } else {
        const adjust = snappedEnd - pos.newEndTime
        pos.newStartTime += adjust
        pos.newEndTime = snappedEnd
      }

      if (pos.newStartTime < 0) {
        const adjust = -pos.newStartTime
        pos.newStartTime = 0
        pos.newEndTime += adjust
      }
    }

    return newPositions
  }

  const setZoom = (zoom: number) => {
    viewState.value.zoom = Math.max(0.25, Math.min(4, zoom))
  }

  const setScrollLeft = (scrollLeft: number) => {
    viewState.value.scrollLeft = Math.max(0, scrollLeft)
  }

  const setPlayhead = (position: number) => {
    viewState.value.playheadPosition = Math.max(0, position)
  }

  const focusOnConflict = (conflict: Conflict) => {
    const clip1 = clips.value.find(c => c.id === conflict.clipId1)
    const clip2 = clips.value.find(c => c.id === conflict.clipId2)

    if (clip1 && clip2) {
      const minStart = Math.min(clip1.startTime, clip2.startTime)
      viewState.value.scrollLeft = Math.max(0, minStart * 50 * viewState.value.zoom - 100)
      selectedClipIds.value = new Set([conflict.clipId1, conflict.clipId2])
    }
  }

  return {
    clips,
    selectedClipIds,
    snapConfig,
    viewState,
    history,
    historyIndex,
    isDragging,
    conflicts,
    hasConflicts,
    selectedClips,
    hasSelectedClips,
    canUndo,
    canRedo,
    saveState,
    undo,
    redo,
    selectClip,
    deselectAll,
    toggleLock,
    updateClip,
    moveSelectedClips,
    applySnap,
    moveClipsWithSnap,
    moveClipsGroupWithSnap,
    setZoom,
    setScrollLeft,
    setPlayhead,
    focusOnConflict
  }
})

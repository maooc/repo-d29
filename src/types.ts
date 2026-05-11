export interface Clip {
  id: string
  name: string
  startTime: number
  endTime: number
  color: string
  isLocked: boolean
}

export interface Conflict {
  id: string
  clipId1: string
  clipId2: string
  description: string
}

export interface HistoryState {
  clips: Clip[]
  selectedClipIds: Set<string>
}

export interface ViewState {
  scrollLeft: number
  zoom: number
  playheadPosition: number
}

export interface SnapConfig {
  threshold: number
  enableSnapToClips: boolean
  enableSnapToSeconds: boolean
  enableSnapToPlayhead: boolean
}

export const DEFAULT_SNAP_CONFIG: SnapConfig = {
  threshold: 5,
  enableSnapToClips: true,
  enableSnapToSeconds: true,
  enableSnapToPlayhead: true
}

export const DEFAULT_VIEW_STATE: ViewState = {
  scrollLeft: 0,
  zoom: 1,
  playheadPosition: 0
}

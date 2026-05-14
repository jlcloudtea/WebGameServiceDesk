import { create } from 'zustand'
import type { MissionType } from './game-types'

interface AppState {
  // Navigation
  screen: 'loading' | 'landing' | 'game' | 'gameover'
  setScreen: (screen: AppState['screen']) => void

  // Player info
  playerId: string
  nickname: string
  setPlayerInfo: (id: string, nickname: string) => void

  // Room info
  roomId: string
  roomCode: string
  setRoomInfo: (id: string, code: string) => void

  // Game info
  mission: MissionType
  gameSessionId: string
  setGameInfo: (mission: MissionType, sessionId: string) => void

  // Active ticket
  activeTicketId: string | null
  setActiveTicketId: (id: string | null) => void

  // Score
  score: number
  setScore: (score: number) => void
  addScore: (delta: number) => void

  // Reset
  reset: () => void
}

const initialState = {
  screen: 'loading' as const,
  playerId: '',
  nickname: '',
  roomId: '',
  roomCode: '',
  mission: 'FIRST_DAY' as MissionType,
  gameSessionId: '',
  activeTicketId: null as string | null,
  score: 0,
}

export const useAppStore = create<AppState>((set) => ({
  ...initialState,

  setScreen: (screen) => set({ screen }),
  setPlayerInfo: (id, nickname) => set({ playerId: id, nickname }),
  setRoomInfo: (id, code) => set({ roomId: id, roomCode: code }),
  setGameInfo: (mission, sessionId) => set({ mission, gameSessionId: sessionId }),
  setActiveTicketId: (id) => set({ activeTicketId: id }),
  setScore: (score) => set({ score }),
  addScore: (delta) => set((state) => ({ score: state.score + delta })),
  reset: () => set(initialState),
}))

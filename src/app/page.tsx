'use client'

import { useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import LandingScreen from '@/components/game/landing-screen'
import GameDashboard from '@/components/game/game-dashboard'
import GameOverScreen from '@/components/game/game-over-screen'

export default function Home() {
  const screen = useAppStore((s) => s.screen)
  const setScreen = useAppStore((s) => s.setScreen)

  // Restore from localStorage on mount
  useEffect(() => {
    const savedGameId = localStorage.getItem('sd_gameId')
    const savedPlayerId = localStorage.getItem('sd_playerId')

    if (savedGameId && savedPlayerId) {
      // User has an active game — restore it
      setScreen('game')
    } else {
      setScreen('landing')
    }
  }, [setScreen])

  if (screen === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-emerald-300 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {screen === 'landing' && <LandingScreen />}
      {screen === 'game' && <GameDashboard />}
      {screen === 'gameover' && <GameOverScreen />}
    </>
  )
}

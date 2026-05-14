'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Headphones, Rocket, Shield, Clock, Trophy, Users } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { MISSION_CONFIGS } from '@/lib/game-types'

export default function LandingScreen() {
  const setPlayerInfo = useAppStore((s) => s.setPlayerInfo)
  const setRoomInfo = useAppStore((s) => s.setRoomInfo)
  const setGameInfo = useAppStore((s) => s.setGameInfo)
  const setScreen = useAppStore((s) => s.setScreen)

  const [nickname, setNickname] = useState('')
  const [selectedMission, setSelectedMission] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showScoreboard, setShowScoreboard] = useState(false)
  const [scoreboard, setScoreboard] = useState<{ id: string; nickname: string; score: number; ticketsResolved: number }[]>([])

  const handleShowScoreboard = async () => {
    if (showScoreboard) {
      setShowScoreboard(false)
      return
    }
    try {
      const res = await fetch('/api/leaderboard')
      if (res.ok) {
        const data = await res.json()
        setScoreboard(Array.isArray(data) ? data : [])
      }
    } catch {}
    setShowScoreboard(true)
  }

  const handleStart = async () => {
    if (!nickname.trim()) {
      setError('Please enter your name')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      // Step 1: Create room (solo mode)
      const roomRes = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname.trim(),
          mission: MISSION_CONFIGS[selectedMission].type,
        }),
      })

      if (!roomRes.ok) {
        const data = await roomRes.json()
        throw new Error(data.error || 'Failed to create session')
      }

      const room = await roomRes.json()
      const player = room.players[0]

      setPlayerInfo(player.id, nickname.trim())
      setRoomInfo(room.id, room.code)

      localStorage.setItem('sd_roomId', room.id)
      localStorage.setItem('sd_roomCode', room.code)
      localStorage.setItem('sd_playerId', player.id)

      // Step 2: Start game session
      const gameRes = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: room.id, missionType: MISSION_CONFIGS[selectedMission].type }),
      })

      if (!gameRes.ok) {
        const data = await gameRes.json()
        throw new Error(data.error || 'Failed to start game')
      }

      const gameSession = await gameRes.json()

      // Step 3: Generate first wave of tickets
      await fetch(`/api/game/${gameSession.id}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wave: 1 }),
      }).catch(() => {})

      setGameInfo(MISSION_CONFIGS[selectedMission].type, gameSession.id)
      localStorage.setItem('sd_gameId', gameSession.id)

      setScreen('game')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-600 text-white mb-4 shadow-lg"
          >
            <Headphones className="w-8 h-8" />
          </motion.div>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Service Desk Sim</h1>
          <p className="text-slate-500 mt-2">Determine and address client support issues in real time</p>
        </div>

        {/* Setup Form */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <Card className="border-slate-200 shadow-lg bg-white/90 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-slate-900 text-base">Start Your Shift</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {/* Nickname */}
                <div className="space-y-2">
                  <Label htmlFor="nickname" className="text-slate-700">Your Name</Label>
                  <Input
                    id="nickname"
                    value={nickname}
                    onChange={(e) => { setNickname(e.target.value); setError('') }}
                    placeholder="Enter your name"
                    className="border-slate-200 focus:border-emerald-500 focus:ring-emerald-500"
                    disabled={isLoading}
                    maxLength={30}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleStart() }}
                  />
                </div>

                {/* Mission Selection */}
                <div className="space-y-2">
                  <Label className="text-slate-700">Select Mission</Label>
                  <div className="space-y-2">
                    {MISSION_CONFIGS.map((mc, i) => (
                      <button
                        key={mc.type}
                        onClick={() => setSelectedMission(i)}
                        className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                          selectedMission === i
                            ? 'border-emerald-500 bg-emerald-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant={selectedMission === i ? 'default' : 'outline'} className="text-xs">
                            {i + 1}
                          </Badge>
                          <span className="font-medium text-sm text-slate-900">{mc.title}</span>
                          <Badge variant="outline" className="text-[10px] ml-auto">{mc.waves} waves</Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 ml-7">{mc.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-red-600 bg-red-50 p-2 rounded-md">{error}</p>
                )}

                {/* Start Button */}
                <Button
                  onClick={handleStart}
                  className="w-full font-semibold h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Starting Shift...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Rocket className="w-4 h-4" />
                      Start Mission
                    </span>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Features & Scoreboard */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 space-y-4"
        >
          {/* Feature badges */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col items-center text-center p-3 rounded-xl bg-white/60 border border-slate-200/50">
              <Shield className="w-5 h-5 text-emerald-600 mb-1" />
              <span className="text-xs text-slate-600 font-medium">5 Missions</span>
            </div>
            <div className="flex flex-col items-center text-center p-3 rounded-xl bg-white/60 border border-slate-200/50">
              <Clock className="w-5 h-5 text-emerald-600 mb-1" />
              <span className="text-xs text-slate-600 font-medium">SLA Timers</span>
            </div>
            <button
              onClick={handleShowScoreboard}
              className="flex flex-col items-center text-center p-3 rounded-xl bg-white/60 border border-slate-200/50 hover:bg-emerald-50 hover:border-emerald-200 transition-colors cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-emerald-600 mb-1" />
              <span className="text-xs text-slate-600 font-medium">Scoreboard</span>
            </button>
          </div>

          {/* Scoreboard panel */}
          {showScoreboard && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <h3 className="font-semibold text-sm text-slate-900">Top Players</h3>
                  </div>
                  {scoreboard.length === 0 ? (
                    <p className="text-center text-sm text-slate-400 py-4">No scores yet. Be the first!</p>
                  ) : (
                    <div className="space-y-1.5 max-h-64 overflow-y-auto">
                      {scoreboard.slice(0, 10).map((entry, index) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-3 p-2 rounded-lg bg-slate-50"
                        >
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            index === 0 ? 'bg-amber-100 text-amber-700' :
                            index === 1 ? 'bg-slate-200 text-slate-700' :
                            index === 2 ? 'bg-orange-100 text-orange-700' :
                            'bg-slate-100 text-slate-500'
                          }`}>
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-slate-900 truncate block">{entry.nickname}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-bold text-slate-900">{entry.score}</span>
                            <span className="text-[10px] text-slate-500 ml-1">pts</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </motion.div>

      {/* Footer */}
      <footer className="mt-auto pt-6 pb-4 text-center">
        <p className="text-xs text-slate-400">Role Web play - determine and address client support issues</p>
      </footer>
    </div>
  )
}

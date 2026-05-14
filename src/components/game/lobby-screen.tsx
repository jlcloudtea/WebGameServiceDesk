'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Users, Copy, Play, LogOut, Bot } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { ROLE_CONFIGS, MISSION_CONFIGS } from '@/lib/game-types'

export default function LobbyScreen() {
  const roomCode = useAppStore((s) => s.roomCode)
  const roomId = useAppStore((s) => s.roomId)
  const playerId = useAppStore((s) => s.playerId)
  const nickname = useAppStore((s) => s.nickname)
  const gameMode = useAppStore((s) => s.gameMode)
  const mission = useAppStore((s) => s.mission)
  const setGameInfo = useAppStore((s) => s.setGameInfo)
  const setScreen = useAppStore((s) => s.setScreen)
  const reset = useAppStore((s) => s.reset)

  const [players, setPlayers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Poll for room updates
  useEffect(() => {
    const fetchRoom = () => {
      fetch(`/api/room?code=${roomCode}`)
        .then((res) => res.ok ? res.json() : null)
        .then((data) => {
          if (data?.players) setPlayers(data.players)
        })
        .catch(() => {})
    }
    fetchRoom()
    const interval = setInterval(fetchRoom, 3000)
    return () => clearInterval(interval)
  }, [roomCode])

  const handleStartGame = async () => {
    setIsLoading(true)
    try {
      // Step 1: Create game session
      const res = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, missionType: mission }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to start game')
      }

      const gameSession = await res.json()
      
      // Step 2: Generate first wave of tickets
      const ticketRes = await fetch(`/api/game/${gameSession.id}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wave: 1 }),
      })
      
      if (!ticketRes.ok) {
        console.error('Failed to generate tickets, but game session created')
      }

      setGameInfo(gameMode, gameSession.missionType, gameSession.id)
      localStorage.setItem('sd_gameId', gameSession.id)
      setScreen('game')
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuit = () => {
    localStorage.removeItem('sd_roomId')
    localStorage.removeItem('sd_roomCode')
    localStorage.removeItem('sd_playerId')
    localStorage.removeItem('sd_gameId')
    reset()
  }

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg"
      >
        <Card className="border-slate-200 shadow-lg">
          <CardContent className="p-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Game Lobby</h2>
              <p className="text-slate-500 mt-1">Waiting for players to join...</p>
            </div>

            {/* Room Code */}
            {gameMode === 'GROUP' && (
              <div className="mb-6 text-center">
                <p className="text-xs text-slate-500 mb-2">Share this code with your team:</p>
                <div className="inline-flex items-center gap-2 bg-slate-100 rounded-lg px-4 py-2">
                  <span className="font-mono text-2xl font-bold tracking-widest text-slate-900">{roomCode}</span>
                  <button onClick={copyCode} className="p-1 hover:bg-slate-200 rounded">
                    <Copy className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
                {copied && <p className="text-xs text-green-600 mt-1">Copied!</p>}
              </div>
            )}

            {/* Players List */}
            <div className="space-y-2 mb-6">
              <p className="text-sm font-medium text-slate-700 flex items-center gap-1">
                <Users className="w-4 h-4" />
                Players ({players.length}/6)
              </p>
              {players.map((p) => {
                const roleConfig = ROLE_CONFIGS.find(r => r.role === p.role)
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      p.id === playerId ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-sm font-bold text-slate-600">
                        {p.nickname.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-medium text-sm text-slate-900">
                          {p.nickname}
                          {p.id === playerId && <span className="text-blue-600 ml-1">(You)</span>}
                        </span>
                        <p className="text-xs text-slate-500">{roleConfig?.label || p.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.isBot && (
                        <Badge variant="outline" className="text-xs">
                          <Bot className="w-3 h-3 mr-1" />
                          Bot
                        </Badge>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleQuit}
                className="flex-1 border-slate-300 text-slate-600"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Quit
              </Button>
              <Button
                onClick={handleStartGame}
                disabled={isLoading || players.length < 1}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Starting...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Start Game
                  </span>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

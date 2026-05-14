'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Trophy, RotateCcw, Target, Clock, Shield, Zap, Crown, Medal, Award } from 'lucide-react'
import { useAppStore } from '@/lib/store'

interface ScoreDetail {
  totalScore: number
  ticketsResolved: number
  avgSatisfaction: number
  slaCompliance: number
}

interface LeaderboardEntry {
  id: string
  nickname: string
  role: string
  score: number
  ticketsResolved: number
  avgSatisfaction: number
}

export default function GameOverScreen() {
  const score = useAppStore((s) => s.score)
  const nickname = useAppStore((s) => s.nickname)
  const gameSessionId = useAppStore((s) => s.gameSessionId)
  const playerId = useAppStore((s) => s.playerId)
  const reset = useAppStore((s) => s.reset)
  const setScreen = useAppStore((s) => s.setScreen)

  const [scoreDetail, setScoreDetail] = useState<ScoreDetail | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [showScoreboard, setShowScoreboard] = useState(false)

  useEffect(() => {
    // Fetch score details
    if (gameSessionId && playerId) {
      fetch(`/api/game/${gameSessionId}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data) {
            const resolved = data.tickets?.filter((t: any) => t.status === 'RESOLVED' || t.status === 'CLOSED').length || 0
            const total = data.tickets?.length || 1
            setScoreDetail({
              totalScore: score,
              ticketsResolved: resolved,
              avgSatisfaction: 0,
              slaCompliance: Math.round((resolved / total) * 100),
            })
          }
        })
        .catch(() => {})
    }

    // Fetch leaderboard
    fetch('/api/leaderboard')
      .then(res => res.ok ? res.json() : [])
      .then(data => setLeaderboard(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [gameSessionId, playerId, score])

  const handlePlayAgain = () => {
    localStorage.removeItem('sd_roomId')
    localStorage.removeItem('sd_roomCode')
    localStorage.removeItem('sd_playerId')
    localStorage.removeItem('sd_gameId')
    reset()
  }

  const handleViewScoreboard = () => {
    setShowScoreboard(!showScoreboard)
  }

  const maxScore = 500
  const percentage = Math.min(100, Math.round((score / maxScore) * 100))
  const ticketsResolved = scoreDetail?.ticketsResolved || 0
  const slaCompliance = scoreDetail?.slaCompliance || 0

  const getGrade = () => {
    if (percentage >= 90) return { grade: 'A+', label: 'Outstanding!', color: 'text-green-600', bg: 'bg-green-50 border-green-200' }
    if (percentage >= 75) return { grade: 'A', label: 'Excellent!', color: 'text-green-600', bg: 'bg-green-50 border-green-200' }
    if (percentage >= 60) return { grade: 'B', label: 'Good Job!', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' }
    if (percentage >= 40) return { grade: 'C', label: 'Satisfactory', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' }
    if (percentage >= 20) return { grade: 'D', label: 'Needs Improvement', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' }
    return { grade: 'F', label: 'Keep Practicing', color: 'text-red-600', bg: 'bg-red-50 border-red-200' }
  }

  const getBadge = () => {
    if (percentage >= 90) return { name: 'Service Desk Champion', icon: '🏆' }
    if (percentage >= 75) return { name: 'Expert Operator', icon: '⭐' }
    if (percentage >= 60) return { name: 'Skilled Agent', icon: '🎯' }
    if (percentage >= 40) return { name: 'Rising Star', icon: '📈' }
    return { name: 'Trainee', icon: '🌱' }
  }

  const gradeInfo = getGrade()
  const badgeInfo = getBadge()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        {/* Score Display */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-600 text-white mb-4 shadow-xl"
          >
            <Trophy className="w-10 h-10" />
          </motion.div>

          <h1 className="text-3xl font-bold text-slate-900">Shift Complete!</h1>
          <p className="text-slate-500 mt-1">{nickname}</p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4"
          >
            <div className={`text-6xl font-bold ${gradeInfo.color}`}>
              {gradeInfo.grade}
            </div>
            <p className="text-lg text-slate-600 mt-1">{gradeInfo.label}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-4 inline-block"
          >
            <div className="text-4xl font-bold text-slate-900">{score}</div>
            <p className="text-sm text-slate-500">points earned</p>
          </motion.div>
        </div>

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="text-center mb-6"
        >
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 ${gradeInfo.bg}`}>
            <span className="text-xl">{badgeInfo.icon}</span>
            <span className={`font-semibold ${gradeInfo.color}`}>{badgeInfo.name}</span>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="grid grid-cols-2 gap-3 mb-6"
        >
          <Card className="border-slate-200">
            <CardContent className="p-4 text-center">
              <Target className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-slate-900">{score}</p>
              <p className="text-xs text-slate-500">Total Score</p>
            </CardContent>
          </Card>
          <Card className="border-slate-200">
            <CardContent className="p-4 text-center">
              <Shield className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-slate-900">{percentage}%</p>
              <p className="text-xs text-slate-500">Performance</p>
            </CardContent>
          </Card>
          <Card className="border-slate-200">
            <CardContent className="p-4 text-center">
              <Zap className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-slate-900">{ticketsResolved}</p>
              <p className="text-xs text-slate-500">Tickets Resolved</p>
            </CardContent>
          </Card>
          <Card className="border-slate-200">
            <CardContent className="p-4 text-center">
              <Clock className="w-5 h-5 text-purple-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-slate-900">{slaCompliance}%</p>
              <p className="text-xs text-slate-500">SLA Compliance</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Scoreboard Toggle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
          className="mb-4"
        >
          <Button
            variant="outline"
            onClick={handleViewScoreboard}
            className="w-full border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            <Trophy className="w-4 h-4 mr-2" />
            {showScoreboard ? 'Hide Scoreboard' : 'View Scoreboard'}
          </Button>
        </motion.div>

        {/* Scoreboard */}
        {showScoreboard && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6"
          >
            <Card className="border-slate-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <h3 className="font-semibold text-sm text-slate-900">Top Players</h3>
                </div>
                <ScrollArea className="max-h-64">
                  {leaderboard.length === 0 ? (
                    <p className="text-center text-sm text-slate-400 py-4">No scores yet. Be the first!</p>
                  ) : (
                    <div className="space-y-1.5">
                      {leaderboard.map((entry, index) => (
                        <div
                          key={entry.id}
                          className={`flex items-center gap-3 p-2 rounded-lg ${
                            entry.id === playerId ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-50'
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            index === 0 ? 'bg-amber-100 text-amber-700' :
                            index === 1 ? 'bg-slate-200 text-slate-700' :
                            index === 2 ? 'bg-orange-100 text-orange-700' :
                            'bg-slate-100 text-slate-500'
                          }`}>
                            {index < 3 ? (
                              index === 0 ? <Crown className="w-3.5 h-3.5" /> :
                              index === 1 ? <Medal className="w-3.5 h-3.5" /> :
                              <Award className="w-3.5 h-3.5" />
                            ) : (
                              index + 1
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-slate-900 truncate block">
                              {entry.nickname}
                              {entry.id === playerId && <span className="text-emerald-600 ml-1">(You)</span>}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-bold text-slate-900">{entry.score}</span>
                            <span className="text-[10px] text-slate-500 ml-1">pts</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Play Again */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="text-center"
        >
          <Button
            onClick={handlePlayAgain}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-12 px-8 text-base"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Play Again
          </Button>
        </motion.div>
      </motion.div>
    </div>
  )
}

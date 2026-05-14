'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
  LogOut,
  Ticket,
  MessageSquare,
  BookOpen,
  BarChart3,
  Send,
  CheckCircle2,
  Clock,
  ArrowUpCircle,
  XCircle,
  PauseCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Headphones,
  Zap,
  Target,
  Flag,
  Plus,
  Trophy,
  Crown,
  Medal,
  Award,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import {
  PRIORITY_CONFIG,
  MOOD_CONFIG,
  CATEGORY_CONFIG,
  type TicketPriority,
  type TicketStatus,
  type ClientMood,
  type TicketCategory,
  type DialogueOption,
  type PlayerRole,
} from '@/lib/game-types'

// ============================================================
// TYPES
// ============================================================

interface TicketMessage {
  id: string
  content: string
  sender: 'CLIENT' | 'PLAYER' | 'SYSTEM' | 'AI_BOT'
  senderName: string
  clientMood?: ClientMood
  createdAt: string
}

interface TicketData {
  id: string
  ticketId: string
  title: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  clientName: string
  clientDepartment: string
  clientMood: ClientMood
  clientPatience: number
  businessImpact: string
  slaDeadline: string | null
  assignedToId: string | null
  escalatedTo: PlayerRole | null
  resolutionNotes: string
  satisfactionRating: number | null
  waveNumber: number
  messages: TicketMessage[]
  createdAt: string
  updatedAt: string
}

interface GameSessionData {
  id: string
  missionType: string
  status: string
  currentWave: number
  totalWaves: number
  timeElapsed: number
  difficulty: number
  tickets: TicketData[]
  scores: {
    id: string
    totalScore: number
    ticketsResolved: number
    avgSatisfaction: number
    slaCompliance: number
    playerId: string
  }[]
}

interface KBArticle {
  id: string
  title: string
  category: TicketCategory
  content: string
  keywords: string
  difficulty: number
}

// ============================================================
// PRIORITY STYLES
// ============================================================

const PRIORITY_STYLES: Record<TicketPriority, { bg: string; text: string; border: string }> = {
  CRITICAL: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  HIGH: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  MEDIUM: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  LOW: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  OPEN: <Ticket className="w-3.5 h-3.5" />,
  IN_PROGRESS: <Clock className="w-3.5 h-3.5" />,
  ESCALATED: <ArrowUpCircle className="w-3.5 h-3.5" />,
  WAITING_CLIENT: <PauseCircle className="w-3.5 h-3.5" />,
  RESOLVED: <CheckCircle2 className="w-3.5 h-3.5" />,
  CLOSED: <XCircle className="w-3.5 h-3.5" />,
}

const STATUS_COLORS: Record<string, string> = {
  OPEN: 'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  ESCALATED: 'bg-red-100 text-red-700',
  WAITING_CLIENT: 'bg-purple-100 text-purple-700',
  RESOLVED: 'bg-green-100 text-green-700',
  CLOSED: 'bg-slate-100 text-slate-600',
}

// ============================================================
// HELPER: SLA COUNTDOWN
// ============================================================

function useSlaCountdown(deadline: string | null): string {
  const [text, setText] = useState(() => {
    if (!deadline) return 'No SLA'
    return '—'
  })

  useEffect(() => {
    if (!deadline) return

    const computeText = () => {
      const now = Date.now()
      const end = new Date(deadline).getTime()
      const diff = end - now

      if (diff <= 0) return 'BREACHED'

      const hours = Math.floor(diff / 3600000)
      const minutes = Math.floor((diff % 3600000) / 60000)
      const seconds = Math.floor((diff % 60000) / 1000)

      if (hours > 0) return `${hours}h ${minutes}m`
      if (minutes > 0) return `${minutes}m ${seconds}s`
      return `${seconds}s`
    }

    // Schedule initial and recurring updates via interval
    const interval = setInterval(() => {
      setText(computeText())
    }, 1000)

    // Also compute the first tick after a microtask to avoid synchronous setState
    const raf = requestAnimationFrame(() => {
      setText(computeText())
    })

    return () => {
      clearInterval(interval)
      cancelAnimationFrame(raf)
    }
  }, [deadline])

  return text
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function SlaTimer({ deadline }: { deadline: string | null }) {
  const text = useSlaCountdown(deadline)
  const isBreached = text === 'BREACHED'
  const isUrgent = !isBreached && text !== 'No SLA' && !text.includes('h') && text.includes('m')

  return (
    <span className={`text-xs font-mono font-semibold ${isBreached ? 'text-red-600' : isUrgent ? 'text-orange-600' : 'text-slate-600'}`}>
      {isBreached ? '🔴 BREACHED' : `⏱ ${text}`}
    </span>
  )
}

function PatienceBar({ value }: { value: number }) {
  const color = value >= 70 ? 'bg-green-500' : value >= 40 ? 'bg-yellow-500' : value >= 20 ? 'bg-orange-500' : 'bg-red-500'

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
      <span className="text-xs text-slate-500 w-8 text-right">{value}%</span>
    </div>
  )
}

function TicketCard({
  ticket,
  isActive,
  onClick,
}: {
  ticket: TicketData
  isActive: boolean
  onClick: () => void
}) {
  const style = PRIORITY_STYLES[ticket.priority]
  const moodInfo = MOOD_CONFIG[ticket.clientMood]

  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg border-2 transition-all hover:shadow-md ${
        isActive
          ? `${style.border} ${style.bg} shadow-sm`
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <span className="text-xs font-mono text-slate-500">{ticket.ticketId}</span>
        <Badge className={`${style.bg} ${style.text} border ${style.border} text-[10px] px-1.5 py-0`}>
          {PRIORITY_CONFIG[ticket.priority].label}
        </Badge>
      </div>
      <p className="text-sm font-medium text-slate-900 line-clamp-1 mb-1">{ticket.title}</p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 truncate">{ticket.clientName}</span>
        <div className="flex items-center gap-1.5">
          <SlaTimer deadline={ticket.slaDeadline} />
          <span className="text-sm" title={moodInfo.label}>{moodInfo.emoji}</span>
        </div>
      </div>
    </motion.button>
  )
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function GameDashboard() {
  // ---- Zustand store ----
  const gameSessionId = useAppStore((s) => s.gameSessionId)
  const playerId = useAppStore((s) => s.playerId)
  const nickname = useAppStore((s) => s.nickname)
  const score = useAppStore((s) => s.score)
  const activeTicketId = useAppStore((s) => s.activeTicketId)
  const setActiveTicketId = useAppStore((s) => s.setActiveTicketId)
  const addScore = useAppStore((s) => s.addScore)
  const setScreen = useAppStore((s) => s.setScreen)
  const reset = useAppStore((s) => s.reset)

  // ---- Local state ----
  const [tickets, setTickets] = useState<TicketData[]>([])
  const [leaderboard, setLeaderboard] = useState<{id: string; nickname: string; score: number}[]>([])
  const [gameSession, setGameSession] = useState<GameSessionData | null>(null)
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'ALL'>('ALL')
  const [chatInput, setChatInput] = useState('')
  const [dialogueOptions, setDialogueOptions] = useState<DialogueOption[]>([])
  const [isSending, setIsSending] = useState(false)
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null)
  const [kbQuery, setKbQuery] = useState('')
  const [kbResults, setKbResults] = useState<KBArticle[]>([])
  const [kbSearching, setKbSearching] = useState(false)
  const [expandedKb, setExpandedKb] = useState<string | null>(null)
  const [statsData, setStatsData] = useState({ ticketsResolved: 0, slaCompliance: 0 })
  const [mobileTab, setMobileTab] = useState('tickets')
  const [isEndingShift, setIsEndingShift] = useState(false)
  const [isGeneratingWave, setIsGeneratingWave] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  // ---- Active ticket ----
  const activeTicket = tickets.find((t) => t.id === activeTicketId) || null

  // ---- Data fetching ----
  const fetchGameState = useCallback(async () => {
    if (!gameSessionId) return
    try {
      const res = await fetch(`/api/game/${gameSessionId}`)
      if (!res.ok) return
      const data: GameSessionData = await res.json()
      setGameSession(data)
      setTickets(data.tickets)

      // Fetch leaderboard
      try {
        const lbRes = await fetch('/api/leaderboard')
        if (lbRes.ok) {
          const lbData = await lbRes.json()
          setLeaderboard(Array.isArray(lbData) ? lbData : [])
        }
      } catch {}

      // Calculate stats from scores
      const myScore = data.scores.find((s) => s.playerId === playerId)
      if (myScore) {
        setStatsData({
          ticketsResolved: myScore.ticketsResolved,
          slaCompliance: myScore.slaCompliance,
        })
      }
    } catch (err) {
      console.error('Failed to fetch game state:', err)
    }
  }, [gameSessionId, playerId])

  // Initial load + polling
  useEffect(() => {
    fetchGameState()
    pollRef.current = setInterval(fetchGameState, 10000)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [fetchGameState])

  // Fetch dialogue options when active ticket changes
  useEffect(() => {
    if (!activeTicketId) {
      setDialogueOptions([])
      return
    }
    fetch(`/api/chat?ticketId=${activeTicketId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.dialogueOptions) {
          setDialogueOptions(data.dialogueOptions)
        }
      })
      .catch(() => {})
  }, [activeTicketId])

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeTicket?.messages?.length])

  // ---- Handlers ----
  const handleSendMessage = async (message?: string) => {
    const msg = message || chatInput.trim()
    if (!msg || !activeTicketId || isSending) return

    setIsSending(true)
    setChatInput('')

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId: activeTicketId, playerId, message: msg }),
      })

      if (!res.ok) throw new Error('Failed to send message')

      const data = await res.json()

      // Update tickets with new messages and mood
      setTickets((prev) =>
        prev.map((t) =>
          t.id === activeTicketId
            ? {
                ...t,
                clientMood: data.clientMood || t.clientMood,
                clientPatience: data.clientPatience ?? t.clientPatience,
                messages: [
                  ...t.messages,
                  { id: data.playerMessage.id, content: msg, sender: 'PLAYER' as const, senderName: nickname, createdAt: new Date().toISOString() },
                  { id: data.clientMessage.id, content: data.clientMessage.content, sender: 'CLIENT' as const, senderName: t.clientName, clientMood: data.clientMood, createdAt: new Date().toISOString() },
                ],
              }
            : t
        )
      )

      if (data.dialogueOptions) {
        setDialogueOptions(data.dialogueOptions)
      }
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setIsSending(false)
    }
  }

  const handleAction = async (actionType: string, details: Record<string, unknown> = {}) => {
    if (!activeTicketId || isActionLoading) return

    setIsActionLoading(actionType)
    try {
      const res = await fetch(`/api/ticket/${activeTicketId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionType, playerId, details }),
      })

      if (!res.ok) throw new Error('Action failed')

      const data = await res.json()
      addScore(data.pointsDelta)

      // Update the ticket in local state
      if (data.ticket) {
        setTickets((prev) =>
          prev.map((t) => (t.id === activeTicketId ? { ...t, ...data.ticket } : t))
        )
      }
    } catch (err) {
      console.error('Action failed:', err)
    } finally {
      setIsActionLoading(null)
    }
  }

  const handleKbSearch = async () => {
    if (!kbQuery.trim()) return
    setKbSearching(true)
    try {
      const res = await fetch(`/api/knowledge-base?q=${encodeURIComponent(kbQuery)}`)
      if (res.ok) {
        const data = await res.json()
        setKbResults(data)
      }
    } catch (err) {
      console.error('KB search failed:', err)
    } finally {
      setKbSearching(false)
    }
  }

  const handleGenerateNextWave = async () => {
    if (!gameSessionId || isGeneratingWave) return
    setIsGeneratingWave(true)
    try {
      const nextWave = (gameSession?.currentWave || 1) + 1
      if (nextWave > (gameSession?.totalWaves || 5)) {
        // All waves complete - end the game
        await handleEndShift()
        return
      }
      const res = await fetch(`/api/game/${gameSessionId}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wave: nextWave }),
      })
      if (res.ok) {
        fetchGameState()
      }
    } catch (err) {
      console.error('Failed to generate next wave:', err)
    } finally {
      setIsGeneratingWave(false)
    }
  }

  const handleEndShift = async () => {
    if (!gameSessionId || isEndingShift) return
    setIsEndingShift(true)
    try {
      // Complete the game session
      await fetch(`/api/game/${gameSessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED' }),
      })

      // Create final score
      const resolvedCount = tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length
      const totalWithSla = tickets.filter(t => t.slaDeadline)
      const slaOk = totalWithSla.filter(t => {
        if (t.status !== 'RESOLVED' && t.status !== 'CLOSED') return true
        return new Date(t.updatedAt) <= new Date(t.slaDeadline!)
      }).length
      const slaPercent = totalWithSla.length > 0 ? Math.round((slaOk / totalWithSla.length) * 100) : 100

      await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameSessionId,
          playerId,
          totalScore: score,
          ticketsResolved: resolvedCount,
          avgSatisfaction: 0,
          slaCompliance: slaPercent,
          communicationScore: 0,
          escalationAccuracy: 0,
          documentationScore: 0,
        }),
      })

      if (pollRef.current) clearInterval(pollRef.current)
      setScreen('gameover')
    } catch (err) {
      console.error('Failed to end shift:', err)
    } finally {
      setIsEndingShift(false)
    }
  }

  const handleQuit = () => {
    if (pollRef.current) clearInterval(pollRef.current)
    localStorage.removeItem('sd_roomId')
    localStorage.removeItem('sd_roomCode')
    localStorage.removeItem('sd_playerId')
    localStorage.removeItem('sd_gameId')
    reset()
    setScreen('landing')
  }

  // ---- Filtered tickets ----
  const filteredTickets = statusFilter === 'ALL'
    ? tickets
    : tickets.filter((t) => t.status === statusFilter)

  const statusCounts = tickets.reduce<Record<string, number>>((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1
    return acc
  }, {})

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* ===== HEADER ===== */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-4 py-2.5 max-w-[1920px] mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Headphones className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold text-slate-900 leading-tight">Role Web play</h1>
              <p className="text-xs text-slate-500">
                {gameSession?.missionType?.replace(/_/g, ' ')} &middot; Wave {gameSession?.currentWave || 1}/{gameSession?.totalWaves || 5}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Player info */}
            <div className="hidden md:flex items-center gap-2 text-sm">
              <Badge variant="outline" className="text-xs gap-1">
                <Zap className="w-3 h-3 text-amber-500" />
                {score} pts
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {nickname}
              </Badge>
            </div>

            {/* Next Wave button */}
            {gameSession && gameSession.currentWave < gameSession.totalWaves && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerateNextWave}
                disabled={isGeneratingWave}
                className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 text-xs"
              >
                {isGeneratingWave ? (
                  <span className="w-3 h-3 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5 mr-1" />
                )}
                <span className="hidden sm:inline">Next Wave</span>
              </Button>
            )}

            {/* End Shift button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleEndShift}
              disabled={isEndingShift}
              className="text-amber-700 border-amber-300 hover:bg-amber-50 text-xs"
            >
              {isEndingShift ? (
                <span className="w-3 h-3 border-2 border-amber-300 border-t-amber-600 rounded-full animate-spin" />
              ) : (
                <Flag className="w-3.5 h-3.5 mr-1" />
              )}
              <span className="hidden sm:inline">End Shift</span>
            </Button>

            <Button variant="ghost" size="sm" onClick={handleQuit} className="text-slate-500 hover:text-red-600">
              <LogOut className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Quit</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ===== MAIN CONTENT ===== */}
      <main className="flex-1 overflow-hidden">
        {/* DESKTOP: 3-column layout */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 h-full p-4 max-w-[1920px] mx-auto">
          {/* LEFT PANEL — Ticket Queue */}
          <div className="col-span-3 flex flex-col min-h-0">
            <TicketQueuePanel
              tickets={filteredTickets}
              allTickets={tickets}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              statusCounts={statusCounts}
              activeTicketId={activeTicketId}
              setActiveTicketId={setActiveTicketId}
            />
          </div>

          {/* CENTER PANEL — Active Ticket + Chat */}
          <div className="col-span-6 flex flex-col min-h-0">
            <ActiveTicketPanel
              ticket={activeTicket}
              playerId={playerId}
              nickname={nickname}
              chatInput={chatInput}
              setChatInput={setChatInput}
              isSending={isSending}
              isActionLoading={isActionLoading}
              dialogueOptions={dialogueOptions}
              onSendMessage={handleSendMessage}
              onAction={handleAction}
              chatEndRef={chatEndRef}
            />
          </div>

          {/* RIGHT PANEL — KB + Team + Stats */}
          <div className="col-span-3 flex flex-col min-h-0">
            <RightPanel
              kbQuery={kbQuery}
              setKbQuery={setKbQuery}
              kbResults={kbResults}
              kbSearching={kbSearching}
              expandedKb={expandedKb}
              setExpandedKb={setExpandedKb}
              onKbSearch={handleKbSearch}
              leaderboard={leaderboard}
              playerId={playerId}
              score={score}
              statsData={statsData}
              tickets={tickets}
            />
          </div>
        </div>

        {/* MOBILE: Tabbed layout */}
        <div className="lg:hidden h-full flex flex-col">
          <Tabs value={mobileTab} onValueChange={setMobileTab} className="flex-1 flex flex-col min-h-0">
            <div className="px-2 pt-2">
              <TabsList className="w-full">
                <TabsTrigger value="tickets" className="flex-1 text-xs">
                  <Ticket className="w-3.5 h-3.5 mr-1" />
                  Queue
                </TabsTrigger>
                <TabsTrigger value="active" className="flex-1 text-xs">
                  <MessageSquare className="w-3.5 h-3.5 mr-1" />
                  Ticket
                </TabsTrigger>
                <TabsTrigger value="tools" className="flex-1 text-xs">
                  <BookOpen className="w-3.5 h-3.5 mr-1" />
                  Tools
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="tickets" className="flex-1 overflow-hidden px-2 pb-2">
              <TicketQueuePanel
                tickets={filteredTickets}
                allTickets={tickets}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                statusCounts={statusCounts}
                activeTicketId={activeTicketId}
                setActiveTicketId={setActiveTicketId}
              />
            </TabsContent>

            <TabsContent value="active" className="flex-1 overflow-hidden px-2 pb-2">
              <ActiveTicketPanel
                ticket={activeTicket}
                playerId={playerId}
                nickname={nickname}
                chatInput={chatInput}
                setChatInput={setChatInput}
                isSending={isSending}
                isActionLoading={isActionLoading}
                dialogueOptions={dialogueOptions}
                onSendMessage={handleSendMessage}
                onAction={handleAction}
                chatEndRef={chatEndRef}
              />
            </TabsContent>

            <TabsContent value="tools" className="flex-1 overflow-hidden px-2 pb-2">
              <RightPanel
                kbQuery={kbQuery}
                setKbQuery={setKbQuery}
                kbResults={kbResults}
                kbSearching={kbSearching}
                expandedKb={expandedKb}
                setExpandedKb={setExpandedKb}
                onKbSearch={handleKbSearch}
                leaderboard={leaderboard}
                playerId={playerId}
                score={score}
                statsData={statsData}
                tickets={tickets}
              />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}

// ============================================================
// TICKET QUEUE PANEL
// ============================================================

function TicketQueuePanel({
  tickets,
  allTickets,
  statusFilter,
  setStatusFilter,
  statusCounts,
  activeTicketId,
  setActiveTicketId,
}: {
  tickets: TicketData[]
  allTickets: TicketData[]
  statusFilter: TicketStatus | 'ALL'
  setStatusFilter: (f: TicketStatus | 'ALL') => void
  statusCounts: Record<string, number>
  activeTicketId: string | null
  setActiveTicketId: (id: string | null) => void
}) {
  const filterOptions: Array<{ value: TicketStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'All' },
    { value: 'OPEN', label: 'Open' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'ESCALATED', label: 'Escalated' },
    { value: 'WAITING_CLIENT', label: 'Waiting' },
    { value: 'RESOLVED', label: 'Resolved' },
    { value: 'CLOSED', label: 'Closed' },
  ]

  return (
    <Card className="flex-1 flex flex-col min-h-0 border-slate-200 shadow-sm">
      <CardHeader className="pb-3 px-4 pt-4">
        <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Ticket className="w-4 h-4 text-blue-600" />
          Ticket Queue
          <Badge variant="secondary" className="ml-auto text-[10px]">{allTickets.length}</Badge>
        </CardTitle>

        {/* Status filter */}
        <ScrollArea className="w-full">
          <div className="flex gap-1 pb-1 pt-1">
            {filterOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap ${
                  statusFilter === opt.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
                {opt.value !== 'ALL' && statusCounts[opt.value] ? ` (${statusCounts[opt.value]})` : ''}
              </button>
            ))}
          </div>
        </ScrollArea>
      </CardHeader>

      <CardContent className="flex-1 min-h-0 px-3 pb-3">
        <ScrollArea className="h-full">
          <div className="space-y-2 pr-1">
            <AnimatePresence mode="popLayout">
              {tickets.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-sm">
                  No tickets found
                </div>
              )}
              {tickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  isActive={ticket.id === activeTicketId}
                  onClick={() => setActiveTicketId(ticket.id === activeTicketId ? null : ticket.id)}
                />
              ))}
            </AnimatePresence>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

// ============================================================
// ACTIVE TICKET PANEL
// ============================================================

function ActiveTicketPanel({
  ticket,
  playerId,
  nickname,
  chatInput,
  setChatInput,
  isSending,
  isActionLoading,
  dialogueOptions,
  onSendMessage,
  onAction,
  chatEndRef,
}: {
  ticket: TicketData | null
  playerId: string
  nickname: string
  chatInput: string
  setChatInput: (v: string) => void
  isSending: boolean
  isActionLoading: string | null
  dialogueOptions: DialogueOption[]
  onSendMessage: (message?: string) => void
  onAction: (actionType: string, details?: Record<string, unknown>) => void
  chatEndRef: React.RefObject<HTMLDivElement | null>
}) {
  if (!ticket) {
    return (
      <Card className="flex-1 flex flex-col min-h-0 border-slate-200 shadow-sm">
        <CardContent className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-slate-500 font-medium">No Ticket Selected</h3>
            <p className="text-sm text-slate-400 mt-1">Select a ticket from the queue to begin</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const style = PRIORITY_STYLES[ticket.priority]
  const moodInfo = MOOD_CONFIG[ticket.clientMood]
  const catInfo = CATEGORY_CONFIG[ticket.category]
  const isAssigned = ticket.assignedToId === playerId
  const isOpen = ticket.status === 'OPEN'
  const isInProgress = ticket.status === 'IN_PROGRESS'
  const isEscalated = ticket.status === 'ESCALATED'
  const isWaiting = ticket.status === 'WAITING_CLIENT'
  const isResolved = ticket.status === 'RESOLVED'

  return (
    <Card className="flex-1 flex flex-col min-h-0 border-slate-200 shadow-sm">
      {/* Ticket header */}
      <CardHeader className="pb-3 px-4 pt-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-slate-500">{ticket.ticketId}</span>
              <Badge className={`${STATUS_COLORS[ticket.status] || ''} text-[10px] gap-1`}>
                {STATUS_ICONS[ticket.status]}
                {ticket.status.replace(/_/g, ' ')}
              </Badge>
              <Badge className={`${style.bg} ${style.text} border ${style.border} text-[10px]`}>
                {PRIORITY_CONFIG[ticket.priority].label}
              </Badge>
            </div>
            <CardTitle className="text-base font-semibold text-slate-900 leading-tight">{ticket.title}</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">{catInfo?.label || ticket.category.replace(/_/g, ' ')}</p>
          </div>
          <SlaTimer deadline={ticket.slaDeadline} />
        </div>

        {/* Client info */}
        <div className="mt-3 flex items-center gap-3 bg-slate-50 rounded-lg p-2.5">
          <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-lg">
            {moodInfo.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-900">{ticket.clientName}</span>
              <Badge variant="outline" className="text-[10px]">{ticket.clientDepartment}</Badge>
            </div>
            <div className="mt-1">
              <PatienceBar value={ticket.clientPatience} />
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-600 mt-2 line-clamp-2">{ticket.description}</p>
      </CardHeader>

      {/* Action buttons */}
      {(isOpen || isInProgress || isEscalated || isWaiting) && (
        <div className="px-4 py-2 border-b border-slate-100 flex flex-wrap gap-2">
          {isOpen && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction('claim')}
              disabled={!!isActionLoading}
              className="text-xs h-7"
            >
              {isActionLoading === 'claim' ? (
                <span className="w-3 h-3 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              )}
              Claim
            </Button>
          )}
          {(isInProgress || isEscalated) && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onAction('escalate')}
                disabled={!!isActionLoading}
                className="text-xs h-7 border-orange-300 text-orange-700 hover:bg-orange-50"
              >
                {isActionLoading === 'escalate' ? (
                  <span className="w-3 h-3 border-2 border-orange-300 border-t-orange-600 rounded-full animate-spin" />
                ) : (
                  <ArrowUpCircle className="w-3.5 h-3.5 mr-1" />
                )}
                Escalate
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onAction('resolve', { resolutionNotes: 'Resolved via service desk' })}
                disabled={!!isActionLoading}
                className="text-xs h-7 border-green-300 text-green-700 hover:bg-green-50"
              >
                {isActionLoading === 'resolve' ? (
                  <span className="w-3 h-3 border-2 border-green-300 border-t-green-600 rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                )}
                Resolve
              </Button>
            </>
          )}
          {isInProgress && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction('wait_client')}
              disabled={!!isActionLoading}
              className="text-xs h-7"
            >
              {isActionLoading === 'wait_client' ? (
                <span className="w-3 h-3 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
              ) : (
                <PauseCircle className="w-3.5 h-3.5 mr-1" />
              )}
              Wait for Client
            </Button>
          )}
          {isResolved && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction('close')}
              disabled={!!isActionLoading}
              className="text-xs h-7"
            >
              {isActionLoading === 'close' ? (
                <span className="w-3 h-3 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
              ) : (
                <XCircle className="w-3.5 h-3.5 mr-1" />
              )}
              Close
            </Button>
          )}
        </div>
      )}

      {/* Chat area */}
      <CardContent className="flex-1 flex flex-col min-h-0 p-0">
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {ticket.messages.length === 0 && (
              <div className="text-center py-6 text-slate-400 text-sm">
                No messages yet. Start the conversation!
              </div>
            )}
            <AnimatePresence initial={false}>
              {ticket.messages.map((msg) => {
                const isPlayer = msg.sender === 'PLAYER'
                const isSystem = msg.sender === 'SYSTEM'

                if (isSystem) {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-center text-xs text-slate-400 bg-slate-50 rounded-lg py-1.5 px-3"
                    >
                      {msg.content}
                    </motion.div>
                  )
                }

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isPlayer ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${
                      isPlayer
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm shadow-sm'
                    }`}>
                      {!isPlayer && (
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-xs font-medium text-slate-600">{msg.senderName}</span>
                          {msg.clientMood && (
                            <span className="text-xs">{MOOD_CONFIG[msg.clientMood]?.emoji}</span>
                          )}
                        </div>
                      )}
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            <div ref={chatEndRef} />
          </div>
        </ScrollArea>

        {/* Dialogue options */}
        {dialogueOptions.length > 0 && (isInProgress || isOpen) && (
          <div className="px-4 py-2 border-t border-slate-100">
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mb-1.5">Suggested Responses</p>
            <div className="flex flex-wrap gap-1.5">
              {dialogueOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onSendMessage(opt.text)}
                  disabled={isSending}
                  className="text-xs px-2.5 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
                >
                  {opt.text.length > 60 ? opt.text.slice(0, 57) + '...' : opt.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message input */}
        {(isAssigned || isInProgress) && (
          <div className="px-4 py-3 border-t border-slate-200 bg-white">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSendMessage()
              }}
              className="flex gap-2"
            >
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your response..."
                disabled={isSending}
                className="flex-1 text-sm border-slate-200 focus:border-blue-500 focus:ring-blue-500"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!chatInput.trim() || isSending}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3"
              >
                {isSending ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// RIGHT PANEL — KB + Scoreboard + Stats
// ============================================================

function RightPanel({
  kbQuery,
  setKbQuery,
  kbResults,
  kbSearching,
  expandedKb,
  setExpandedKb,
  onKbSearch,
  leaderboard,
  playerId,
  score,
  statsData,
  tickets,
}: {
  kbQuery: string
  setKbQuery: (v: string) => void
  kbResults: KBArticle[]
  kbSearching: boolean
  expandedKb: string | null
  setExpandedKb: (v: string | null) => void
  onKbSearch: () => void
  leaderboard: {id: string; nickname: string; score: number}[]
  playerId: string
  score: number
  statsData: { ticketsResolved: number; slaCompliance: number }
  tickets: TicketData[]
}) {
  const resolved = tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length
  const open = tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Quick Stats */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <CardTitle className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            Your Stats
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="text-center p-2 bg-emerald-50 rounded-lg">
              <p className="text-lg font-bold text-emerald-700">{score}</p>
              <p className="text-[10px] text-emerald-600">Points</p>
            </div>
            <div className="text-center p-2 bg-blue-50 rounded-lg">
              <p className="text-lg font-bold text-blue-700">{resolved}</p>
              <p className="text-[10px] text-blue-600">Resolved</p>
            </div>
            <div className="text-center p-2 bg-amber-50 rounded-lg">
              <p className="text-lg font-bold text-amber-700">{open}</p>
              <p className="text-[10px] text-amber-600">Active</p>
            </div>
            <div className="text-center p-2 bg-purple-50 rounded-lg">
              <p className="text-lg font-bold text-purple-700">{statsData.slaCompliance}%</p>
              <p className="text-[10px] text-purple-600">SLA</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Scoreboard */}
      <Card className="flex-1 flex flex-col min-h-0 border-slate-200 shadow-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <CardTitle className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            Scoreboard
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 px-3 pb-3">
          <ScrollArea className="h-full">
            {leaderboard.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-4">No scores yet</p>
            ) : (
              <div className="space-y-1">
                {leaderboard.slice(0, 10).map((entry, i) => (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-2 p-1.5 rounded-md text-xs ${
                      entry.id === playerId ? 'bg-emerald-50 border border-emerald-200' : ''
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      i === 0 ? 'bg-amber-100 text-amber-700' :
                      i === 1 ? 'bg-slate-200 text-slate-600' :
                      i === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-slate-100 text-slate-500'
                    }`}>
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate text-slate-900 font-medium">{entry.nickname}</span>
                    <span className="font-bold text-slate-900">{entry.score}</span>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Knowledge Base */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-2 px-4 pt-3">
          <CardTitle className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Knowledge Base
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <div className="flex gap-1.5 mb-2">
            <Input
              value={kbQuery}
              onChange={(e) => setKbQuery(e.target.value)}
              placeholder="Search KB..."
              className="text-xs h-7 border-slate-200"
              onKeyDown={(e) => { if (e.key === 'Enter') onKbSearch() }}
            />
            <Button size="sm" variant="outline" onClick={onKbSearch} disabled={kbSearching} className="h-7 px-2">
              <Search className="w-3 h-3" />
            </Button>
          </div>
          <ScrollArea className="max-h-40">
            <div className="space-y-1.5">
              {kbResults.map((article) => (
                <div key={article.id} className="text-xs">
                  <button
                    onClick={() => setExpandedKb(expandedKb === article.id ? null : article.id)}
                    className="w-full text-left p-1.5 rounded hover:bg-slate-50 flex items-center gap-1"
                  >
                    {expandedKb === article.id ? <ChevronDown className="w-3 h-3 text-slate-400" /> : <ChevronUp className="w-3 h-3 text-slate-400" />}
                    <span className="font-medium text-slate-900 truncate">{article.title}</span>
                  </button>
                  {expandedKb === article.id && (
                    <div className="ml-5 mt-1 p-2 bg-slate-50 rounded text-slate-600 text-[11px] leading-relaxed max-h-32 overflow-y-auto">
                      {article.content.slice(0, 500)}{article.content.length > 500 ? '...' : ''}
                    </div>
                  )}
                </div>
              ))}
              {kbResults.length === 0 && kbQuery && !kbSearching && (
                <p className="text-center text-slate-400 py-2">No results</p>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

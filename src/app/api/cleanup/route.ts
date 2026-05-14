import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

const CLEANUP_OLDER_THAN_DAYS = 90

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '')
    const secretKey = process.env.CLEANUP_SECRET || 'service-desk-cleanup-2025'

    if (token !== secretKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - CLEANUP_OLDER_THAN_DAYS)

    const deletedActions = await db.ticketAction.deleteMany({
      where: { createdAt: { lt: cutoffDate } },
    })
    const deletedMessages = await db.ticketMessage.deleteMany({
      where: { createdAt: { lt: cutoffDate } },
    })
    const deletedTickets = await db.ticket.deleteMany({
      where: { createdAt: { lt: cutoffDate }, actions: { none: {} }, messages: { none: {} } },
    })
    const deletedScores = await db.score.deleteMany({
      where: { createdAt: { lt: cutoffDate } },
    })
    const deletedSessions = await db.gameSession.deleteMany({
      where: { createdAt: { lt: cutoffDate }, tickets: { none: {} } },
    })
    const deletedPlayers = await db.player.deleteMany({
      where: { createdAt: { lt: cutoffDate }, room: { gameSession: { none: {} } } },
    })
    const deletedRooms = await db.room.deleteMany({
      where: { createdAt: { lt: cutoffDate }, gameSession: { none: {} }, players: { none: {} } },
    })

    const result = {
      status: 'ok',
      cutoffDate: cutoffDate.toISOString(),
      olderThanDays: CLEANUP_OLDER_THAN_DAYS,
      deleted: {
        ticketActions: deletedActions.count,
        ticketMessages: deletedMessages.count,
        tickets: deletedTickets.count,
        scores: deletedScores.count,
        gameSessions: deletedSessions.count,
        players: deletedPlayers.count,
        rooms: deletedRooms.count,
      },
      timestamp: new Date().toISOString(),
    }

    console.log('🧹 Cleanup completed:', JSON.stringify(result))
    return NextResponse.json(result)
  } catch (error) {
    console.error('Cleanup failed:', error)
    return NextResponse.json({ status: 'error', message: 'Cleanup failed' }, { status: 500 })
  }
}

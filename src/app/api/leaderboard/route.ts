import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/leaderboard — Top players by score
export async function GET() {
  try {
    const players = await db.player.findMany({
      where: { isBot: false },
      orderBy: { score: 'desc' },
      take: 20,
      select: {
        id: true,
        nickname: true,
        role: true,
        score: true,
        ticketsResolved: true,
        avgSatisfaction: true,
      },
    })

    return NextResponse.json(players)
  } catch (error) {
    console.error('Error fetching leaderboard:', error)
    return NextResponse.json({ error: 'Failed to fetch leaderboard' }, { status: 500 })
  }
}

// POST /api/leaderboard — Save a score entry
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      gameSessionId,
      playerId,
      totalScore = 0,
      ticketsResolved = 0,
      avgSatisfaction = 0,
      slaCompliance = 0,
      communicationScore = 0,
      escalationAccuracy = 0,
      documentationScore = 0,
    } = body

    if (!gameSessionId || !playerId) {
      return NextResponse.json({ error: 'Game session ID and player ID are required' }, { status: 400 })
    }

    const scoreEntry = await db.score.create({
      data: {
        totalScore,
        ticketsResolved,
        avgSatisfaction,
        slaCompliance,
        communicationScore,
        escalationAccuracy,
        documentationScore,
        gameSessionId,
        playerId,
      },
    })

    return NextResponse.json(scoreEntry, { status: 201 })
  } catch (error) {
    console.error('Error saving score:', error)
    return NextResponse.json({ error: 'Failed to save score' }, { status: 500 })
  }
}

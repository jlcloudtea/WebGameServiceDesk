import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/game/start — Start a game session
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { roomId, missionType = 'FIRST_DAY' } = body

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    const room = await db.room.findUnique({
      where: { id: roomId },
      include: { players: true },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    // Check if game already exists
    const existingSession = await db.gameSession.findFirst({
      where: { roomId: room.id, status: 'ACTIVE' },
    })

    if (existingSession) {
      return NextResponse.json({ error: 'Game already in progress' }, { status: 409 })
    }

    // Create game session only - tickets will be created via a separate endpoint
    const gameSession = await db.gameSession.create({
      data: {
        missionType,
        status: 'ACTIVE',
        totalWaves: 4,
        roomId: room.id,
      },
    })

    return NextResponse.json({
      id: gameSession.id,
      missionType: gameSession.missionType,
      status: gameSession.status,
      currentWave: gameSession.currentWave,
      totalWaves: gameSession.totalWaves,
      roomId: gameSession.roomId,
    }, { status: 201 })
  } catch (error) {
    console.error('Error starting game:', error)
    return NextResponse.json({ error: 'Failed to start game' }, { status: 500 })
  }
}

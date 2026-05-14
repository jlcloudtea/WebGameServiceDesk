import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/room — Create a new game room
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { nickname, mission = 'FIRST_DAY', role = 'SERVICE_DESK_OPERATOR' } = body

    if (!nickname || typeof nickname !== 'string' || nickname.trim().length < 2) {
      return NextResponse.json({ error: 'Nickname is required (min 2 characters)' }, { status: 400 })
    }

    const sanitizedName = nickname.trim().slice(0, 30)

    // Generate a short room code
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase()

    // Create room with the host player
    const room = await db.room.create({
      data: {
        code: roomCode,
        name: `${sanitizedName}'s Room`,
        gameMode: 'SOLO',
        players: {
          create: {
            nickname: sanitizedName,
            role,
            isBot: false,
          },
        },
      },
      include: { players: true },
    })

    return NextResponse.json(room, { status: 201 })
  } catch (error) {
    console.error('Error creating room:', error)
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 })
  }
}

// GET /api/room?code=XXXX — Get room details
export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get('code')
    if (!code) {
      return NextResponse.json({ error: 'Room code required' }, { status: 400 })
    }

    const room = await db.room.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        players: true,
        gameSession: { include: { tickets: true } },
      },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    return NextResponse.json(room)
  } catch (error) {
    console.error('Error fetching room:', error)
    return NextResponse.json({ error: 'Failed to fetch room' }, { status: 500 })
  }
}

import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/game/[id] — Get game session state
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const gameSession = await db.gameSession.findUnique({
      where: { id },
    })

    if (!gameSession) {
      return NextResponse.json({ error: 'Game session not found' }, { status: 404 })
    }

    // Get tickets separately (lighter query)
    const tickets = await db.ticket.findMany({
      where: { gameSessionId: id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ticketId: true,
        title: true,
        description: true,
        category: true,
        priority: true,
        status: true,
        clientName: true,
        clientDepartment: true,
        clientMood: true,
        clientPatience: true,
        businessImpact: true,
        slaDeadline: true,
        assignedToId: true,
        escalatedTo: true,
        resolutionNotes: true,
        satisfactionRating: true,
        waveNumber: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    // Get messages for each ticket
    const ticketsWithMessages = await Promise.all(
      tickets.map(async (ticket) => {
        const messages = await db.ticketMessage.findMany({
          where: { ticketId: ticket.id },
          orderBy: { createdAt: 'asc' },
        })
        const actions = await db.ticketAction.findMany({
          where: { ticketId: ticket.id },
          orderBy: { createdAt: 'asc' },
        })
        return { ...ticket, messages, actions }
      })
    )

    return NextResponse.json({
      ...gameSession,
      tickets: ticketsWithMessages,
    })
  } catch (error) {
    console.error('Error fetching game state:', error)
    return NextResponse.json({ error: 'Failed to fetch game state' }, { status: 500 })
  }
}

// PATCH /api/game/[id] — Update game session (e.g., complete it)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    const gameSession = await db.gameSession.findUnique({ where: { id } })
    if (!gameSession) {
      return NextResponse.json({ error: 'Game session not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (status) updateData.status = status

    const updated = await db.gameSession.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating game session:', error)
    return NextResponse.json({ error: 'Failed to update game session' }, { status: 500 })
  }
}

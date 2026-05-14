import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'

// POST /api/ticket/[id]/action — Perform action on a ticket
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { actionType, playerId, details = {} } = body

    if (!actionType || !playerId) {
      return NextResponse.json({ error: 'Action type and player ID are required' }, { status: 400 })
    }

    const ticket = await db.ticket.findUnique({
      where: { id },
      include: { actions: true },
    })

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    let pointsDelta = 0
    let statusUpdate: string | null = null
    let updateData: Record<string, unknown> = {}

    switch (actionType) {
      case 'claim':
        statusUpdate = 'IN_PROGRESS'
        updateData = { assignedToId: playerId, status: 'IN_PROGRESS' }
        pointsDelta = 2
        break

      case 'escalate':
        statusUpdate = 'ESCALATED'
        updateData = {
          status: 'ESCALATED',
          escalatedTo: details.escalatedTo || null,
        }
        // Points for correct escalation
        const isAppropriate = details.isAppropriate !== false
        pointsDelta = isAppropriate ? 5 : -10
        break

      case 'update_priority':
        updateData = { priority: details.newPriority || ticket.priority }
        const isCorrect = details.isCorrect !== false
        pointsDelta = isCorrect ? 3 : -5
        break

      case 'resolve':
        statusUpdate = 'RESOLVED'
        updateData = {
          status: 'RESOLVED',
          resolutionNotes: details.resolutionNotes || '',
          satisfactionRating: details.satisfactionRating || null,
        }
        // SLA check
        const now = new Date()
        const slaOk = !ticket.slaDeadline || now <= new Date(ticket.slaDeadline)
        pointsDelta = slaOk ? 15 : 5 // Still points for resolving, but less if SLA missed
        break

      case 'close':
        statusUpdate = 'CLOSED'
        updateData = { status: 'CLOSED' }
        pointsDelta = 5
        break

      case 'wait_client':
        statusUpdate = 'WAITING_CLIENT'
        updateData = { status: 'WAITING_CLIENT' }
        pointsDelta = 1
        break

      case 'kb_search':
        pointsDelta = 2 // Points for using knowledge base
        break

      default:
        return NextResponse.json({ error: 'Unknown action type' }, { status: 400 })
    }

    // Update ticket status if changed
    if (Object.keys(updateData).length > 0) {
      await db.ticket.update({
        where: { id },
        data: updateData,
      })
    }

    // Log the action
    const action = await db.ticketAction.create({
      data: {
        actionType,
        details: JSON.stringify(details),
        pointsDelta,
        ticketId: id,
        playerId,
      },
    })

    // Update player score
    if (pointsDelta !== 0) {
      await db.player.update({
        where: { id: playerId },
        data: { score: { increment: pointsDelta } },
      })

      if (actionType === 'resolve' || actionType === 'close') {
        await db.player.update({
          where: { id: playerId },
          data: { ticketsResolved: { increment: 1 } },
        })
      }
    }

    // Return updated ticket
    const updatedTicket = await db.ticket.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } }, actions: { orderBy: { createdAt: 'asc' } } },
    })

    return NextResponse.json({ ticket: updatedTicket, action, pointsDelta })
  } catch (error) {
    console.error('Error performing ticket action:', error)
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 })
  }
}

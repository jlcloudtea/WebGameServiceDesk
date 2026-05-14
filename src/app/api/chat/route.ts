import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'

// Pre-generated client responses based on mood
const RESPONSES_BY_MOOD: Record<string, string[]> = {
  CALM: [
    "Thank you for looking into this. I appreciate your help.",
    "OK, that makes sense. What should I do next?",
    "Sure, I can try that. How long will this take?",
    "I understand. Is there anything else I need to do on my end?",
  ],
  CONCERNED: [
    "I'm a bit worried about this. Can you give me a timeline?",
    "OK, but I really need this fixed soon. I have work to do.",
    "Are you sure that will work? I've tried something similar before.",
    "I hope this gets resolved quickly. My team is depending on me.",
  ],
  FRUSTRATED: [
    "This is really frustrating! I've been dealing with this for too long!",
    "I've already tried that and it didn't work. What else can you do?",
    "How much longer is this going to take? I'm losing productivity here!",
    "I need to speak to someone who can actually fix this!",
  ],
  ANGRY: [
    "This is unacceptable! I need this fixed NOW!",
    "I've been waiting for hours! This is the worst support experience ever!",
    "Get me your manager! I can't work like this!",
    "If this isn't resolved in the next 10 minutes, I'm escalating this myself!",
  ],
  PANICKED: [
    "Oh no, this is an emergency! Everything is down!",
    "Please help me quickly! I'm going to miss my deadline!",
    "I don't know what to do! This is critical!",
    "HURRY! I can't afford to lose this data!",
  ],
  RELIEVED: [
    "Oh thank goodness! I was so worried about this.",
    "Great, that seems to be working now. Thank you!",
    "Phew! I'm glad that's sorted. You've been very helpful.",
    "Wonderful! I can finally get back to work. Thanks for your help.",
  ],
  SATISFIED: [
    "That's exactly what I needed. Thank you so much!",
    "Perfect! You've been very helpful and professional.",
    "Excellent service! I really appreciate how quickly this was resolved.",
    "Great job! Everything is working perfectly now.",
  ],
}

// Default dialogue options
const DEFAULT_DIALOGUE_OPTIONS = [
  { id: 'a', text: "I understand your frustration. Let me look into this for you right away.", category: 'empathy', quality: 4 },
  { id: 'b', text: "Can you tell me more about the issue you're experiencing?", category: 'clarification', quality: 3 },
  { id: 'c', text: "Have you tried restarting your computer or the application?", category: 'troubleshooting', quality: 2 },
  { id: 'd', text: "Let me escalate this to our specialist team for faster resolution.", category: 'escalation', quality: 3 },
]

// Mood transitions based on message quality keywords
function inferMoodFromMessage(message: string, currentMood: string): { newMood: string; patienceChange: number } {
  const lower = message.toLowerCase()

  // Empathetic messages improve mood
  if (lower.includes('sorry') || lower.includes('understand') || lower.includes('apologize')) {
    const moodImprovement: Record<string, { newMood: string; patienceChange: number }> = {
      CALM: { newMood: 'SATISFIED', patienceChange: 15 },
      CONCERNED: { newMood: 'CALM', patienceChange: 10 },
      FRUSTRATED: { newMood: 'CONCERNED', patienceChange: 5 },
      ANGRY: { newMood: 'FRUSTRATED', patienceChange: 5 },
      PANICKED: { newMood: 'CONCERNED', patienceChange: 10 },
      RELIEVED: { newMood: 'SATISFIED', patienceChange: 10 },
      SATISFIED: { newMood: 'SATISFIED', patienceChange: 5 },
    }
    return moodImprovement[currentMood] || { newMood: currentMood, patienceChange: 5 }
  }

  // Resolution messages improve mood significantly
  if (lower.includes('resolved') || lower.includes('fixed') || lower.includes('working now') || lower.includes('done')) {
    return { newMood: 'SATISFIED', patienceChange: 20 }
  }

  // Escalation messages - slight improvement
  if (lower.includes('escalate') || lower.includes('specialist') || lower.includes('senior')) {
    return { newMood: currentMood === 'ANGRY' ? 'FRUSTRATED' : currentMood === 'PANICKED' ? 'CONCERNED' : currentMood, patienceChange: 5 }
  }

  // Dismissive or unhelpful messages worsen mood
  if (lower.includes('not my job') || lower.includes('call back later') || lower.includes("can't help")) {
    const moodDecline: Record<string, { newMood: string; patienceChange: number }> = {
      CALM: { newMood: 'CONCERNED', patienceChange: -15 },
      CONCERNED: { newMood: 'FRUSTRATED', patienceChange: -20 },
      FRUSTRATED: { newMood: 'ANGRY', patienceChange: -25 },
      ANGRY: { newMood: 'ANGRY', patienceChange: -30 },
      PANICKED: { newMood: 'ANGRY', patienceChange: -25 },
    }
    return moodDecline[currentMood] || { newMood: currentMood, patienceChange: -15 }
  }

  // Neutral or technical messages - slight patience decrease over time
  return { newMood: currentMood, patienceChange: -3 }
}

// POST /api/chat — Send a message and get client response
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'unknown'
    const { allowed } = checkRateLimit(`chat:${ip}`)
    if (!allowed) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const body = await request.json()
    const { ticketId, playerId, message, sender = 'PLAYER' } = body

    if (!ticketId || !message) {
      return NextResponse.json({ error: 'Ticket ID and message are required' }, { status: 400 })
    }

    const ticket = await db.ticket.findUnique({
      where: { id: ticketId },
    })

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Save player message
    let playerNickname = 'Player'
    if (playerId) {
      const player = await db.player.findUnique({ where: { id: playerId } })
      if (player) playerNickname = player.nickname
    }

    const playerMessage = await db.ticketMessage.create({
      data: {
        content: message,
        sender: sender,
        senderName: playerNickname,
        ticketId,
        playerId: playerId || null,
      },
    })

    // Generate client response using rules (no AI SDK)
    const { newMood, patienceChange } = inferMoodFromMessage(message, ticket.clientMood)
    const responses = RESPONSES_BY_MOOD[newMood] || RESPONSES_BY_MOOD.CALM
    const aiMessage = responses[Math.floor(Math.random() * responses.length)]

    // Save client response
    const clientMessage = await db.ticketMessage.create({
      data: {
        content: aiMessage,
        sender: 'CLIENT',
        senderName: ticket.clientName,
        clientMood: newMood,
        metadata: JSON.stringify({ patienceChange }),
        ticketId,
      },
    })

    // Update ticket mood and patience
    const newPatience = Math.max(0, Math.min(100, ticket.clientPatience + patienceChange))
    await db.ticket.update({
      where: { id: ticketId },
      data: {
        clientMood: newMood,
        clientPatience: newPatience,
      },
    })

    // Generate contextual dialogue options
    const dialogueOptions = [
      { id: 'a', text: "I understand this is frustrating. Let me prioritize this for you.", category: 'empathy', quality: 4 },
      { id: 'b', text: "Can you provide more details about when this started happening?", category: 'clarification', quality: 3 },
      { id: 'c', text: "I've found a knowledge base article that might help. Let me walk you through it.", category: 'troubleshooting', quality: 4 },
      { id: 'd', text: "I'm going to escalate this to our specialist team right away.", category: 'escalation', quality: 3 },
    ]

    return NextResponse.json({
      playerMessage,
      clientMessage,
      clientMood: newMood,
      clientPatience: newPatience,
      dialogueOptions,
    })
  } catch (error) {
    console.error('Error in chat:', error)
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 })
  }
}

// GET /api/chat?ticketId=xxx — Get dialogue options for a ticket
export async function GET(request: NextRequest) {
  try {
    const ticketId = request.nextUrl.searchParams.get('ticketId')
    if (!ticketId) {
      return NextResponse.json({ error: 'Ticket ID required' }, { status: 400 })
    }

    return NextResponse.json({ dialogueOptions: DEFAULT_DIALOGUE_OPTIONS })
  } catch (error) {
    console.error('Error generating dialogue options:', error)
    return NextResponse.json({ error: 'Failed to generate options' }, { status: 500 })
  }
}

import ZAI from 'z-ai-web-dev-sdk'

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null

async function getAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

// ============================================================
// CLIENT RESPONSE GENERATION
// ============================================================

interface ClientResponseInput {
  clientName: string
  clientMood: string
  clientPersonality: string
  ticketTitle: string
  ticketDescription: string
  playerMessage: string
  category: string
  conversationHistory: string
}

export async function generateClientResponse(input: ClientResponseInput): Promise<{
  message: string
  newMood: string
  patienceChange: number
}> {
  try {
    const ai = await getAI()
    const response = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are roleplaying as a client named ${input.clientName} calling an IT service desk.

PERSONALITY: ${input.clientPersonality}
CURRENT MOOD: ${input.clientMood}
ISSUE: ${input.ticketTitle} — ${input.ticketDescription}
CATEGORY: ${input.category}

RULES:
- Stay in character as the client at all times
- Respond naturally to what the support staff says
- Your mood should shift based on how well the staff handles the situation
- If the staff is helpful and professional, you become more satisfied
- If the staff is rude, dismissive, or unhelpful, you become more frustrated
- Keep responses concise (1-3 sentences typically)
- Include relevant technical details when asked
- React emotionally based on your personality and mood

You must respond in this JSON format:
{"message": "your response text", "newMood": "CALM|CONCERNED|FRUSTRATED|ANGRY|PANICKED|RELIEVED|SATISFIED", "patienceChange": -20 to +20}

PATIENCE CHANGE GUIDE:
- Staff was professional and helpful: +10 to +20
- Staff was adequate: 0 to +5
- Staff was dismissive or slow: -10 to -5
- Staff was rude or unhelpful: -20 to -10`,
        },
        {
          role: 'user',
          content: `Conversation so far:\n${input.conversationHistory}\n\nSupport staff says: "${input.playerMessage}"\n\nRespond as the client.`,
        },
      ],
      thinking: { type: 'disabled' },
    })

    const content = response.choices[0]?.message?.content || ''
    // Try to parse JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        message: parsed.message || 'I see, can you help me with this?',
        newMood: parsed.newMood || input.clientMood,
        patienceChange: typeof parsed.patienceChange === 'number' ? parsed.patienceChange : 0,
      }
    }

    return {
      message: content || 'I see, can you help me with this?',
      newMood: input.clientMood,
      patienceChange: 0,
    }
  } catch (error) {
    console.error('AI generation failed:', error)
    // Fallback: return a generic response
    return {
      message: "I'm not sure I understand. Can you look into this for me?",
      newMood: input.clientMood,
      patienceChange: -5,
    }
  }
}

// ============================================================
// TICKET GENERATION
// ============================================================

interface TicketGenerationInput {
  missionType: string
  waveNumber: number
  difficulty: number
  category: string
  clientPersonality: string
}

export async function generateTicket(input: TicketGenerationInput): Promise<{
  title: string
  description: string
  clientName: string
  clientDepartment: string
  businessImpact: string
  initialMessage: string
  correctPriority: string
  suggestedCategory: string
}> {
  try {
    const ai = await getAI()
    const response = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are generating a realistic IT support ticket for an educational game.

MISSION: ${input.missionType}
WAVE: ${input.waveNumber}
DIFFICULTY: ${input.difficulty}/5
CATEGORY: ${input.category}
CLIENT PERSONALITY: ${input.clientPersonality}

Generate a realistic support ticket. The ticket should:
- Sound like a real IT support request
- Match the category and difficulty level
- Include enough detail to be solvable but not trivial
- Have a realistic client name and department
- Include business impact appropriate to the severity

Respond in this JSON format:
{
  "title": "short ticket title",
  "description": "detailed description of the issue",
  "clientName": "realistic full name",
  "clientDepartment": "department name",
  "businessImpact": "how this affects the business",
  "initialMessage": "what the client says when they first contact the service desk",
  "correctPriority": "CRITICAL|HIGH|MEDIUM|LOW",
  "suggestedCategory": "the most appropriate category"
}`,
        },
        {
          role: 'user',
          content: 'Generate a support ticket now.',
        },
      ],
      thinking: { type: 'disabled' },
    })

    const content = response.choices[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }

    throw new Error('Failed to parse AI response')
  } catch (error) {
    console.error('Ticket generation failed, using fallback:', error)
    return getFallbackTicket(input.category)
  }
}

// ============================================================
// DIALOGUE OPTIONS GENERATION
// ============================================================

interface DialogueOptionsInput {
  ticketTitle: string
  ticketDescription: string
  clientMood: string
  category: string
  conversationHistory: string
  currentStatus: string
}

export async function generateDialogueOptions(input: DialogueOptionsInput): Promise<{
  options: Array<{
    id: string
    text: string
    category: string
    quality: number
  }>
}> {
  try {
    const ai = await getAI()
    const response = await ai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are generating dialogue options for a player in an IT service desk simulation game.

TICKET: ${input.ticketTitle} — ${input.ticketDescription}
CLIENT MOOD: ${input.clientMood}
CATEGORY: ${input.category}
TICKET STATUS: ${input.currentStatus}

Generate 4 response options the player could say to the client. Each option should:
- Be professional and realistic
- Range in quality from poor to excellent
- Cover different approaches (empathy, technical, procedural, etc.)

Categories: greeting, clarification, empathy, troubleshooting, escalation, resolution, closure
Quality: 1 (poor) to 5 (excellent)

Respond in JSON format:
{
  "options": [
    {"id": "a", "text": "what the player says", "category": "clarification", "quality": 3},
    {"id": "b", "text": "...", "category": "empathy", "quality": 4},
    {"id": "c", "text": "...", "category": "troubleshooting", "quality": 2},
    {"id": "d", "text": "...", "category": "escalation", "quality": 3}
  ]
}`,
        },
        {
          role: 'user',
          content: `Conversation so far:\n${input.conversationHistory}\n\nGenerate 4 dialogue options.`,
        },
      ],
      thinking: { type: 'disabled' },
    })

    const content = response.choices[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }

    throw new Error('Failed to parse dialogue options')
  } catch (error) {
    console.error('Dialogue generation failed, using fallback:', error)
    return {
      options: [
        { id: 'a', text: "I understand your frustration. Let me look into this for you right away.", category: 'empathy', quality: 4 },
        { id: 'b', text: "Can you tell me more about the issue you're experiencing?", category: 'clarification', quality: 3 },
        { id: 'c', text: "Have you tried restarting your computer?", category: 'troubleshooting', quality: 2 },
        { id: 'd', text: "Let me escalate this to our specialist team.", category: 'escalation', quality: 3 },
      ],
    }
  }
}

// ============================================================
// FALLBACK TICKETS (when AI is unavailable)
// ============================================================

function getFallbackTicket(category: string) {
  const fallbacks: Record<string, ReturnType<typeof getFallbackTicket>> = {
    PASSWORD_RESET: {
      title: 'Cannot log in — password expired',
      description: 'User is unable to log in because their password has expired and they cannot remember the old one.',
      clientName: 'Sarah Mitchell',
      clientDepartment: 'Marketing',
      businessImpact: 'Cannot access email or shared drives for an ongoing campaign deadline.',
      initialMessage: "Hi, I can't log in to my computer. It says my password has expired and I need to change it, but I don't remember my old password. I have a campaign deadline today!",
      correctPriority: 'MEDIUM',
      suggestedCategory: 'PASSWORD_RESET',
    },
    PRINTER_ISSUE: {
      title: 'Printer not responding on Level 3',
      description: 'The shared printer on Level 3 is not responding to any print jobs from any user.',
      clientName: 'David Chen',
      clientDepartment: 'Finance',
      businessImpact: 'Finance team cannot print invoices for end-of-month processing.',
      initialMessage: "The printer on Level 3 isn't working. None of us can print our invoices and it's end of month!",
      correctPriority: 'HIGH',
      suggestedCategory: 'PRINTER_ISSUE',
    },
    NETWORK_OUTAGE: {
      title: 'No network access in Building B',
      description: 'All users in Building B have lost network connectivity. No internet or internal network access.',
      clientName: 'James Wilson',
      clientDepartment: 'Operations',
      businessImpact: 'All operations in Building B are at a standstill. 40+ staff affected.',
      initialMessage: "This is urgent! Nobody in Building B can access the network. We're completely offline!",
      correctPriority: 'CRITICAL',
      suggestedCategory: 'NETWORK_OUTAGE',
    },
  }

  return fallbacks[category] || {
    title: 'General IT support request',
    description: 'A user is experiencing a technical issue that needs attention.',
    clientName: 'Alex Johnson',
    clientDepartment: 'General',
    businessImpact: 'User is unable to perform their normal work duties.',
    initialMessage: "Hi, I'm having an issue with my computer. Can someone help me?",
    correctPriority: 'MEDIUM',
    suggestedCategory: category,
  }
}

// Export the type
export type { ClientResponseInput, TicketGenerationInput, DialogueOptionsInput }

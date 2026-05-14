import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/game/[id]/tickets — Generate tickets for a wave
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { wave = 1 } = body

    const gameSession = await db.gameSession.findUnique({
      where: { id },
    })

    if (!gameSession) {
      return NextResponse.json({ error: 'Game session not found' }, { status: 404 })
    }

    // Ticket templates for different categories
    const templatesByCategory: Record<string, Array<{
      title: string; description: string; priority: string;
      clientName: string; clientDepartment: string; clientMood: string;
      clientPatience: number; businessImpact: string; initialMessage: string;
    }>> = {
      PASSWORD_RESET: [{
        title: 'Cannot log in — password expired',
        description: 'User is unable to log in because their password has expired and they cannot remember the old one.',
        priority: 'MEDIUM',
        clientName: 'Sarah Mitchell',
        clientDepartment: 'Marketing',
        clientMood: 'CALM',
        clientPatience: 60,
        businessImpact: 'Cannot access email or shared drives for an ongoing campaign deadline.',
        initialMessage: "Hi, I can't log in to my computer. It says my password has expired and I need to change it, but I don't remember my old password.",
      }],
      PRINTER_ISSUE: [{
        title: 'Printer not responding on Level 3',
        description: 'The shared printer on Level 3 is not responding to any print jobs from any user.',
        priority: 'HIGH',
        clientName: 'David Chen',
        clientDepartment: 'Finance',
        clientMood: 'FRUSTRATED',
        clientPatience: 40,
        businessImpact: 'Finance team cannot print invoices for end-of-month processing.',
        initialMessage: "The printer on Level 3 isn't working. None of us can print our invoices and it's end of month!",
      }],
      LOGIN_FAILURE: [{
        title: 'Account locked after multiple login attempts',
        description: 'User account has been locked due to multiple failed login attempts.',
        priority: 'HIGH',
        clientName: 'James Wilson',
        clientDepartment: 'Operations',
        clientMood: 'CONCERNED',
        clientPatience: 50,
        businessImpact: 'User cannot access any company systems including email and CRM.',
        initialMessage: "My account got locked! I tried logging in a few times and now it says I'm locked out. I need access urgently!",
      }],
      EMAIL_PROBLEM: [{
        title: 'Emails not sending — stuck in Outbox',
        description: 'User reports that emails are stuck in their Outbox and not being sent.',
        priority: 'HIGH',
        clientName: 'Emily Brown',
        clientDepartment: 'HR',
        clientMood: 'CONCERNED',
        clientPatience: 50,
        businessImpact: 'Cannot send important client communications.',
        initialMessage: "My emails aren't going out! They're all stuck in my Outbox. I can receive fine but nothing sends.",
      }],
      NETWORK_OUTAGE: [{
        title: 'No network access in Building B',
        description: 'All users in Building B have lost network connectivity.',
        priority: 'CRITICAL',
        clientName: 'Michael Lee',
        clientDepartment: 'Sales',
        clientMood: 'PANICKED',
        clientPatience: 15,
        businessImpact: 'All operations in Building B are at a standstill. 40+ staff affected.',
        initialMessage: "This is urgent! Nobody in Building B can access the network. We're completely offline!",
      }],
      SOFTWARE_CRASH: [{
        title: 'Excel keeps crashing when opening large files',
        description: 'Microsoft Excel crashes whenever the user tries to open large spreadsheets.',
        priority: 'HIGH',
        clientName: 'Lisa Anderson',
        clientDepartment: 'Legal',
        clientMood: 'FRUSTRATED',
        clientPatience: 30,
        businessImpact: 'Cannot process quarterly reports.',
        initialMessage: "Excel keeps crashing on me! I've got reports to finish and every time I open the big spreadsheet it just closes.",
      }],
      SLOW_COMPUTER: [{
        title: 'Computer extremely slow after update',
        description: 'Computer became extremely slow after the latest Windows update.',
        priority: 'MEDIUM',
        clientName: 'Robert Taylor',
        clientDepartment: 'Engineering',
        clientMood: 'CONCERNED',
        clientPatience: 55,
        businessImpact: 'User productivity severely impacted.',
        initialMessage: "Ever since that update last night, my computer is so slow! Everything takes ages to open.",
      }],
      VPN_ISSUE: [{
        title: 'Cannot connect to VPN from home',
        description: 'User is working from home and cannot establish a VPN connection.',
        priority: 'HIGH',
        clientName: 'Amanda White',
        clientDepartment: 'Support',
        clientMood: 'CONCERNED',
        clientPatience: 40,
        businessImpact: 'User cannot access internal systems while working remotely.',
        initialMessage: "I'm working from home today and my VPN won't connect. I keep getting error 800.",
      }],
      SECURITY_CONCERN: [{
        title: 'Suspicious email with attachment received',
        description: 'User received an email from an unknown sender with a suspicious attachment.',
        priority: 'CRITICAL',
        clientName: 'Jennifer Park',
        clientDepartment: 'Executive',
        clientMood: 'CONCERNED',
        clientPatience: 45,
        businessImpact: 'Potential security breach if attachment is malware.',
        initialMessage: "I got a really weird email from someone I don't know. It has an attachment and says urgent. It looks fishy.",
      }],
      HARDWARE_FAILURE: [{
        title: 'Monitor displaying strange colors',
        description: 'Monitor is displaying distorted colors and flickering.',
        priority: 'MEDIUM',
        clientName: 'Tom Harris',
        clientDepartment: 'Design',
        clientMood: 'FRUSTRATED',
        clientPatience: 35,
        businessImpact: 'Cannot work properly due to display issues.',
        initialMessage: "My monitor is going crazy! The colors are all wrong and it keeps flickering. I restarted but it's still doing it.",
      }],
      INTERNET_CONNECTIVITY: [{
        title: 'No internet access but internal network works',
        description: 'User can access internal resources but cannot browse the internet.',
        priority: 'HIGH',
        clientName: 'Karen Nguyen',
        clientDepartment: 'Research',
        clientMood: 'CONCERNED',
        clientPatience: 45,
        businessImpact: 'Cannot access cloud services or external tools needed for work.',
        initialMessage: "I can get to our internal stuff fine, but I can't open any websites. Nothing external works.",
      }],
      MISSING_FILES: [{
        title: 'Project files disappeared from shared drive',
        description: 'Important project folders have disappeared from the shared network drive.',
        priority: 'HIGH',
        clientName: 'Chris Martinez',
        clientDepartment: 'Projects',
        clientMood: 'PANICKED',
        clientPatience: 20,
        businessImpact: 'Critical project files missing. Team cannot continue work.',
        initialMessage: "Help! My project files are gone from the shared drive! The whole folder from yesterday is just not there anymore.",
      }],
      SOFTWARE_LICENSE: [{
        title: 'Adobe Creative Suite license expired',
        description: 'The Adobe Creative Suite license for the marketing team has expired.',
        priority: 'MEDIUM',
        clientName: 'Rachel Green',
        clientDepartment: 'Marketing',
        clientMood: 'FRUSTRATED',
        clientPatience: 40,
        businessImpact: 'Marketing team cannot use Photoshop, Illustrator, or InDesign.',
        initialMessage: "My Adobe apps are saying the license expired! None of us can use Photoshop or Illustrator now.",
      }],
      ACCOUNT_SETUP: [{
        title: 'New employee needs account setup',
        description: 'A new employee starting tomorrow needs all their accounts configured.',
        priority: 'MEDIUM',
        clientName: 'Derek Brooks',
        clientDepartment: 'HR',
        clientMood: 'CALM',
        clientPatience: 55,
        businessImpact: 'New hire cannot start work without system access.',
        initialMessage: "We have a new person starting tomorrow and their accounts aren't set up yet! They need email and VPN access.",
      }],
    }

    // Mission-specific ticket pools
    const missionPools: Record<string, string[]> = {
      FIRST_DAY: ['PASSWORD_RESET', 'PRINTER_ISSUE', 'LOGIN_FAILURE', 'SLOW_COMPUTER', 'EMAIL_PROBLEM'],
      EMAIL_CRISIS: ['EMAIL_PROBLEM', 'LOGIN_FAILURE', 'SOFTWARE_CRASH', 'INTERNET_CONNECTIVITY', 'VPN_ISSUE'],
      SECURITY_BREACH: ['SECURITY_CONCERN', 'LOGIN_FAILURE', 'ACCOUNT_SETUP', 'SOFTWARE_LICENSE', 'NETWORK_OUTAGE'],
      VIP_DAY: ['SLOW_COMPUTER', 'EMAIL_PROBLEM', 'VPN_ISSUE', 'SOFTWARE_CRASH', 'HARDWARE_FAILURE', 'MISSING_FILES'],
      END_OF_QUARTER: ['LOGIN_FAILURE', 'PASSWORD_RESET', 'PRINTER_ISSUE', 'NETWORK_OUTAGE', 'SOFTWARE_CRASH', 'EMAIL_PROBLEM'],
    }

    const pool = missionPools[gameSession.missionType] || missionPools.FIRST_DAY
    const ticketCount = wave === 1 ? 3 : 2
    const created: string[] = []

    // Get existing ticket count for this game to generate sequential IDs
    const existingCount = await db.ticket.count({ where: { gameSessionId: id } })

    for (let i = 0; i < ticketCount; i++) {
      const category = pool[(existingCount + i) % pool.length]
      const template = templatesByCategory[category]?.[0] || templatesByCategory.PASSWORD_RESET[0]

      const slaMap: Record<string, number> = { CRITICAL: 30, HIGH: 60, MEDIUM: 120, LOW: 240 }
      const slaMinutes = slaMap[template.priority] || 60
      const slaDeadline = new Date(Date.now() + slaMinutes * 60 * 1000)

      const ticket = await db.ticket.create({
        data: {
          ticketId: `TG-${String(existingCount + i + 1).padStart(4, '0')}`,
          title: template.title,
          description: template.description,
          category: category,
          priority: template.priority,
          clientName: template.clientName,
          clientDepartment: template.clientDepartment,
          clientMood: template.clientMood,
          clientPatience: template.clientPatience,
          businessImpact: template.businessImpact,
          slaDeadline,
          waveNumber: wave,
          gameSessionId: id,
        },
      })

      await db.ticketMessage.create({
        data: {
          content: template.initialMessage,
          sender: 'CLIENT',
          senderName: template.clientName,
          clientMood: template.clientMood,
          ticketId: ticket.id,
        },
      })

      created.push(ticket.id)
    }

    // Update wave number
    await db.gameSession.update({
      where: { id },
      data: { currentWave: wave },
    })

    return NextResponse.json({ created: created.length, wave }, { status: 201 })
  } catch (error) {
    console.error('Error creating tickets:', error)
    return NextResponse.json({ error: 'Failed to create tickets' }, { status: 500 })
  }
}

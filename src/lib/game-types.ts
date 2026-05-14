// ============================================================
// ENUMS — Must match Prisma schema
// ============================================================

export type GameStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED'
export type PlayerRole = 'SERVICE_DESK_OPERATOR' | 'FIRST_LEVEL_SUPPORT' | 'NETWORK_SUPPORT' | 'SYSTEMS_ADMIN' | 'ESCALATION_SPECIALIST' | 'CLIENT_LIAISON'
export type TicketCategory = 'LOGIN_FAILURE' | 'PASSWORD_RESET' | 'PRINTER_ISSUE' | 'NETWORK_OUTAGE' | 'SOFTWARE_CRASH' | 'EMAIL_PROBLEM' | 'SLOW_COMPUTER' | 'MISSING_FILES' | 'INTERNET_CONNECTIVITY' | 'HARDWARE_FAILURE' | 'SECURITY_CONCERN' | 'SOFTWARE_LICENSE' | 'VPN_ISSUE' | 'ACCOUNT_SETUP' | 'OTHER'
export type TicketPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'ESCALATED' | 'WAITING_CLIENT' | 'RESOLVED' | 'CLOSED'
export type MissionType = 'FIRST_DAY' | 'EMAIL_CRISIS' | 'SECURITY_BREACH' | 'VIP_DAY' | 'END_OF_QUARTER'
export type MessageSender = 'CLIENT' | 'PLAYER' | 'SYSTEM' | 'AI_BOT'
export type ClientMood = 'CALM' | 'CONCERNED' | 'FRUSTRATED' | 'ANGRY' | 'PANICKED' | 'RELIEVED' | 'SATISFIED'

// ============================================================
// ROLE CONFIG
// ============================================================

export interface RoleConfig {
  role: PlayerRole
  label: string
  icon: string
  description: string
  color: string
}

export const ROLE_CONFIGS: RoleConfig[] = [
  { role: 'SERVICE_DESK_OPERATOR', label: 'Service Desk Operator', icon: 'Headphones', description: 'First point of contact — receives calls, creates tickets, triages issues', color: 'blue' },
  { role: 'FIRST_LEVEL_SUPPORT', label: 'First Level Support', icon: 'Wrench', description: 'Handles common troubleshooting and basic resolutions', color: 'green' },
  { role: 'NETWORK_SUPPORT', label: 'Network Support', icon: 'Wifi', description: 'Diagnoses and resolves network-related issues', color: 'purple' },
  { role: 'SYSTEMS_ADMIN', label: 'Systems Administrator', icon: 'Server', description: 'Manages servers, accounts, and system configurations', color: 'orange' },
  { role: 'ESCALATION_SPECIALIST', label: 'Escalation Specialist', icon: 'AlertTriangle', description: 'Handles complex escalated issues and critical incidents', color: 'red' },
  { role: 'CLIENT_LIAISON', label: 'Client Liaison Officer', icon: 'MessageCircle', description: 'Manages client communication and satisfaction', color: 'teal' },
]

// ============================================================
// MISSION CONFIG
// ============================================================

export interface MissionConfig {
  type: MissionType
  title: string
  description: string
  waves: number
  ticketPool: TicketCategory[]
  clientPersonalities: string[]
  slaMinutes: Record<TicketPriority, number>
}

export const MISSION_CONFIGS: MissionConfig[] = [
  {
    type: 'FIRST_DAY',
    title: 'First Day on the Job',
    description: 'Your first shift at TechGuard Solutions. Handle basic support requests and learn the ropes.',
    waves: 4,
    ticketPool: ['PASSWORD_RESET', 'PRINTER_ISSUE', 'LOGIN_FAILURE', 'SLOW_COMPUTER', 'EMAIL_PROBLEM'],
    clientPersonalities: ['friendly', 'confused', 'impatient'],
    slaMinutes: { CRITICAL: 30, HIGH: 60, MEDIUM: 120, LOW: 240 },
  },
  {
    type: 'EMAIL_CRISIS',
    title: 'Email System Crisis',
    description: 'The company email system is experiencing widespread issues. Multiple departments are affected.',
    waves: 5,
    ticketPool: ['EMAIL_PROBLEM', 'LOGIN_FAILURE', 'SOFTWARE_CRASH', 'INTERNET_CONNECTIVITY', 'VPN_ISSUE'],
    clientPersonalities: ['panicked', 'frustrated', 'urgent'],
    slaMinutes: { CRITICAL: 15, HIGH: 30, MEDIUM: 60, LOW: 120 },
  },
  {
    type: 'SECURITY_BREACH',
    title: 'Security Incident',
    description: 'A potential security breach has been detected. Handle with extreme care and follow protocol.',
    waves: 5,
    ticketPool: ['SECURITY_CONCERN', 'LOGIN_FAILURE', 'ACCOUNT_SETUP', 'SOFTWARE_LICENSE', 'NETWORK_OUTAGE'],
    clientPersonalities: ['worried', 'suspicious', 'executive'],
    slaMinutes: { CRITICAL: 10, HIGH: 20, MEDIUM: 45, LOW: 90 },
  },
  {
    type: 'VIP_DAY',
    title: 'VIP Support Day',
    description: 'Executive users need priority support today. High expectations and low patience.',
    waves: 4,
    ticketPool: ['SLOW_COMPUTER', 'EMAIL_PROBLEM', 'VPN_ISSUE', 'SOFTWARE_CRASH', 'HARDWARE_FAILURE', 'MISSING_FILES'],
    clientPersonalities: ['executive', 'demanding', 'impatient'],
    slaMinutes: { CRITICAL: 10, HIGH: 20, MEDIUM: 40, LOW: 80 },
  },
  {
    type: 'END_OF_QUARTER',
    title: 'End of Quarter Crunch',
    description: 'It is the busiest day of the quarter. High ticket volume with limited resources.',
    waves: 6,
    ticketPool: ['LOGIN_FAILURE', 'PASSWORD_RESET', 'PRINTER_ISSUE', 'NETWORK_OUTAGE', 'SOFTWARE_CRASH', 'EMAIL_PROBLEM', 'SLOW_COMPUTER', 'INTERNET_CONNECTIVITY'],
    clientPersonalities: ['stressed', 'rushed', 'frustrated', 'friendly'],
    slaMinutes: { CRITICAL: 15, HIGH: 30, MEDIUM: 60, LOW: 120 },
  },
]

// ============================================================
// PRIORITY CONFIG
// ============================================================

export const PRIORITY_CONFIG: Record<TicketPriority, { label: string; color: string; weight: number }> = {
  CRITICAL: { label: 'Critical', color: 'red', weight: 4 },
  HIGH: { label: 'High', color: 'orange', weight: 3 },
  MEDIUM: { label: 'Medium', color: 'yellow', weight: 2 },
  LOW: { label: 'Low', color: 'green', weight: 1 },
}

// ============================================================
// CATEGORY CONFIG
// ============================================================

export const CATEGORY_CONFIG: Record<TicketCategory, { label: string; icon: string; defaultPriority: TicketPriority }> = {
  LOGIN_FAILURE: { label: 'Login Failure', icon: 'LogIn', defaultPriority: 'HIGH' },
  PASSWORD_RESET: { label: 'Password Reset', icon: 'Key', defaultPriority: 'MEDIUM' },
  PRINTER_ISSUE: { label: 'Printer Issue', icon: 'Printer', defaultPriority: 'MEDIUM' },
  NETWORK_OUTAGE: { label: 'Network Outage', icon: 'Wifi', defaultPriority: 'CRITICAL' },
  SOFTWARE_CRASH: { label: 'Software Crash', icon: 'MonitorX', defaultPriority: 'HIGH' },
  EMAIL_PROBLEM: { label: 'Email Problem', icon: 'Mail', defaultPriority: 'HIGH' },
  SLOW_COMPUTER: { label: 'Slow Computer', icon: 'Gauge', defaultPriority: 'LOW' },
  MISSING_FILES: { label: 'Missing Files', icon: 'FileX', defaultPriority: 'MEDIUM' },
  INTERNET_CONNECTIVITY: { label: 'Internet Connectivity', icon: 'Globe', defaultPriority: 'HIGH' },
  HARDWARE_FAILURE: { label: 'Hardware Failure', icon: 'HardDrive', defaultPriority: 'HIGH' },
  SECURITY_CONCERN: { label: 'Security Concern', icon: 'Shield', defaultPriority: 'CRITICAL' },
  SOFTWARE_LICENSE: { label: 'Software License', icon: 'License', defaultPriority: 'LOW' },
  VPN_ISSUE: { label: 'VPN Issue', icon: 'Shield', defaultPriority: 'HIGH' },
  ACCOUNT_SETUP: { label: 'Account Setup', icon: 'UserPlus', defaultPriority: 'MEDIUM' },
  OTHER: { label: 'Other', icon: 'HelpCircle', defaultPriority: 'MEDIUM' },
}

// ============================================================
// MOOD CONFIG
// ============================================================

export const MOOD_CONFIG: Record<ClientMood, { label: string; emoji: string; color: string; patienceMod: number }> = {
  CALM: { label: 'Calm', emoji: '😊', color: 'green', patienceMod: 1.0 },
  CONCERNED: { label: 'Concerned', emoji: '😟', color: 'yellow', patienceMod: 0.85 },
  FRUSTRATED: { label: 'Frustrated', emoji: '😤', color: 'orange', patienceMod: 0.6 },
  ANGRY: { label: 'Angry', emoji: '🤬', color: 'red', patienceMod: 0.3 },
  PANICKED: { label: 'Panicked', emoji: '😰', color: 'red', patienceMod: 0.2 },
  RELIEVED: { label: 'Relieved', emoji: '😮‍💨', color: 'green', patienceMod: 1.2 },
  SATISFIED: { label: 'Satisfied', emoji: '😀', color: 'green', patienceMod: 1.3 },
}

// ============================================================
// AI DIALOGUE OPTIONS
// ============================================================

export interface DialogueOption {
  id: string
  text: string
  category: 'greeting' | 'clarification' | 'empathy' | 'troubleshooting' | 'escalation' | 'resolution' | 'closure'
  quality: number // 1-5, affects client mood and score
}

// ============================================================
// CLIENT PERSONALITY TEMPLATES
// ============================================================

export interface ClientPersonality {
  type: string
  patienceLevel: number // 0-100
  technicalKnowledge: number // 0-100
  communicationStyle: string
  typicalMood: ClientMood
  description: string
}

export const CLIENT_PERSONALITIES: ClientPersonality[] = [
  { type: 'friendly', patienceLevel: 80, technicalKnowledge: 30, communicationStyle: 'Casual and appreciative', typicalMood: 'CALM', description: 'A friendly client who is patient but not very technical.' },
  { type: 'confused', patienceLevel: 50, technicalKnowledge: 10, communicationStyle: 'Uncertain and needs guidance', typicalMood: 'CONCERNED', description: 'A confused client who struggles to describe their problem.' },
  { type: 'impatient', patienceLevel: 25, technicalKnowledge: 40, communicationStyle: 'Direct and rushed', typicalMood: 'FRUSTRATED', description: 'An impatient client who wants fast results.' },
  { type: 'panicked', patienceLevel: 15, technicalKnowledge: 20, communicationStyle: 'Urgent and emotional', typicalMood: 'PANICKED', description: 'A panicked client facing a critical issue.' },
  { type: 'frustrated', patienceLevel: 20, technicalKnowledge: 50, communicationStyle: 'Annoyed and demanding', typicalMood: 'ANGRY', description: 'A frustrated client who has been dealing with the issue for a while.' },
  { type: 'executive', patienceLevel: 15, technicalKnowledge: 20, communicationStyle: 'Professional and expects priority', typicalMood: 'CONCERNED', description: 'An executive user who expects immediate attention.' },
  { type: 'demanding', patienceLevel: 10, technicalKnowledge: 60, communicationStyle: 'Knows what they want and expects it now', typicalMood: 'FRUSTRATED', description: 'A demanding client with some technical knowledge.' },
  { type: 'stressed', patienceLevel: 30, technicalKnowledge: 25, communicationStyle: 'Under pressure from deadlines', typicalMood: 'CONCERNED', description: 'A stressed client juggling multiple issues.' },
  { type: 'rushed', patienceLevel: 20, technicalKnowledge: 35, communicationStyle: 'Quick and to the point', typicalMood: 'FRUSTRATED', description: 'A client in a hurry who cannot wait.' },
  { type: 'worried', patienceLevel: 40, technicalKnowledge: 15, communicationStyle: 'Anxious about data or security', typicalMood: 'CONCERNED', description: 'A worried client concerned about potential data loss.' },
  { type: 'suspicious', patienceLevel: 25, technicalKnowledge: 45, communicationStyle: 'Questioning and skeptical', typicalMood: 'CONCERNED', description: 'A suspicious client who questions every suggestion.' },
  { type: 'urgent', patienceLevel: 10, technicalKnowledge: 30, communicationStyle: 'Desperate and immediate', typicalMood: 'PANICKED', description: 'A client with a truly urgent business-critical issue.' },
]

// ============================================================
// GAME STATE (Frontend)
// ============================================================

export interface GameState {
  screen: 'loading' | 'landing' | 'game' | 'gameover'
  roomId: string
  roomCode: string
  playerId: string
  nickname: string
  role: PlayerRole
  mission: MissionType
}

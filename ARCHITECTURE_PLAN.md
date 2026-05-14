# ICT Service Desk Simulation Game — Architecture Plan

## Project Overview

A multiplayer ICT Service Desk simulation where players manage incoming tickets,
chat with AI-generated "clients", consult a knowledge base, and resolve issues
within SLA deadlines. Designed for ICT students to practice real-world helpdesk
skills: triage, communication, documentation, and escalation.

**Stack**: Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Prisma + Neon Postgres · z-ai-web-dev-sdk · Socket.io · framer-motion · Zustand

**Constraints**:
- Deploys free on Vercel + Neon Postgres
- Single page route: `src/app/page.tsx` (SPA with client-side routing)
- API routes under `src/app/api/`
- z-ai-web-dev-sdk **backend only** (never in client bundle)
- Socket.io mini-service on separate port via `mini-services/`
- Frontend connects: `io("/?XTransformPort=PORT")` (Caddy proxies)
- Mobile responsive
- Data auto-cleanup after 90 days

---

## PHASE 1: Database Schema & Core Models

### 1.1 Prisma Schema

**File**: `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── Room (lobby for multiplayer) ───────────────────────────
model Room {
  id          String    @id @default(cuid())
  code        String    @unique @default(cuid())   // 6-char join code
  name        String
  mode        RoomMode  @default(SOLO)
  maxPlayers  Int       @default(4)
  status      RoomStatus @default(WAITING)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  players     Player[]
  sessions    GameSession[]
}

enum RoomMode {
  SOLO
  COOP       // players share a ticket queue
  VERSUS     // competing for highest score
}

enum RoomStatus {
  WAITING
  ACTIVE
  COMPLETED
  ABANDONED
}

// ─── Player ─────────────────────────────────────────────────
model Player {
  id           String       @id @default(cuid())
  nickname     String
  roomId       String
  room         Room         @relation(fields: [roomId], references: [id])
  isHost       Boolean      @default(false)
  score        Int          @default(0)
  level        Int          @default(1)
  achievements String       @default("[]")  // JSON array of achievement IDs
  joinedAt     DateTime     @default(now())
  leftAt       DateTime?
  sessions     GameSession[]
  tickets      Ticket[]     @relation("AssignedTickets")
  @@unique([nickname, roomId])
}

// ─── GameSession (one per play-through) ─────────────────────
model GameSession {
  id            String          @id @default(cuid())
  roomId        String
  room          Room            @relation(fields: [roomId], references: [id])
  players       Player[]
  missionType   MissionType
  difficulty    Difficulty      @default(NORMAL)
  status        SessionStatus   @default(SETUP)
  currentWave   Int             @default(0)    // which wave of tickets
  totalWaves    Int             @default(5)
  timeElapsed   Int             @default(0)    // seconds
  timeLimit     Int             @default(600)  // 10 min
  settings      String          @default("{}") // JSON: per-mission config
  startedAt     DateTime?
  completedAt   DateTime?
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt
  tickets       Ticket[]
  scores        Score[]
}

enum MissionType {
  FIRST_DAY       // Tutorial: simple password resets & account unlocks
  EMAIL_CRISIS    // Email server down, flood of urgent tickets
  SECURITY_BREACH // Active security incident, must contain & document
  VIP_DAY         // High-priority clients, SLA pressure
  END_OF_QUARTER  // Maximum volume, all priorities mixed
}

enum Difficulty {
  EASY
  NORMAL
  HARD
}

enum SessionStatus {
  SETUP
  ACTIVE
  PAUSED
  COMPLETED
  FAILED
}

// ─── Ticket ─────────────────────────────────────────────────
model Ticket {
  id              String          @id @default(cuid())
  gameSessionId   String
  gameSession     GameSession     @relation(fields: [gameSessionId], references: [id])
  assigneeId      String?
  assignee        Player?         @relation("AssignedTickets", fields: [assigneeId], references: [id])

  // Ticket metadata
  title           String
  description     String
  category        TicketCategory
  priority        Priority
  status          TicketStatus    @default(OPEN)

  // Client info (AI persona)
  clientName      String
  clientRole      String          // e.g. "Marketing Manager", "CEO"
  clientAvatar    String          @default("👤") // emoji avatar
  clientMood      Float           @default(0.7) // 0-1, affects chat tone

  // SLA
  slaMinutes      Int             // resolution deadline in minutes
  createdAt       DateTime        @default(now())
  slaDeadline     DateTime
  resolvedAt      DateTime?
  closedAt        DateTime?

  // Scoring
  baseScore       Int             @default(0)
  scoreAwarded    Int             @default(0)
  penalty         Int             @default(0)
  satisfaction    Float?          // 0-1 customer satisfaction

  // Resolution
  resolution      String?         // JSON: resolution details
  escalationReason String?

  // Relations
  messages        TicketMessage[]
  kbArticleIds    String          @default("[]")  // JSON: suggested KB article IDs

  wave            Int             @default(1)     // which wave this ticket appears in

  @@index([gameSessionId, status])
  @@index([slaDeadline])
}

enum TicketCategory {
  PASSWORD_RESET
  ACCOUNT_UNLOCK
  NETWORK_ISSUE
  EMAIL_ISSUE
  SOFTWARE_INSTALL
  HARDWARE_FAILURE
  SECURITY_INCIDENT
  ACCESS_REQUEST
  VPN_ISSUE
  PRINTER_ISSUE
  DATA_RECOVERY
  OTHER
}

enum Priority {
  CRITICAL  // P1 - immediate
  HIGH      // P2 - within 1 hour
  MEDIUM    // P3 - within 4 hours
  LOW       // P4 - within 24 hours
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  WAITING    // waiting for client response
  ESCALATED
  RESOLVED
  CLOSED
  EXPIRED    // SLA breached
}

// ─── TicketMessage (chat between player & AI client) ────────
model TicketMessage {
  id          String      @id @default(cuid())
  ticketId    String
  ticket      Ticket      @relation(fields: [ticketId], references: [id], onDelete: Cascade)

  sender      MessageSender
  content     String
  metadata    String      @default("{}")  // JSON: tone, intent, suggested_action

  createdAt   DateTime    @default(now())

  @@index([ticketId, createdAt])
}

enum MessageSender {
  CLIENT
  AGENT       // player
  SYSTEM      // auto-generated notices
  AI_ASSIST   // KB suggestion, SLA warning
}

// ─── KnowledgeBaseArticle ───────────────────────────────────
model KnowledgeBaseArticle {
  id          String    @id @default(cuid())
  title       String
  content     String    // Markdown
  category    TicketCategory
  tags        String    @default("[]")  // JSON array of string tags
  relevance   Float     @default(1.0)  // search weight
  updatedAt   DateTime  @updatedAt
  createdAt   DateTime  @default(now())

  @@index([category])
}

// ─── Score (persisted leaderboard) ──────────────────────────
model Score {
  id            String       @id @default(cuid())
  gameSessionId String
  gameSession   GameSession  @relation(fields: [gameSessionId], references: [id])
  playerId      String
  player        Player       @relation(fields: [playerId], references: [id])

  nickname      String       // denormalized for fast reads
  totalScore    Int
  ticketsResolved Int
  avgSatisfaction Float
  avgResponseTime Float      // seconds
  slaCompliance  Float       // percentage 0-1
  missionType   MissionType
  difficulty    Difficulty
  completedAt   DateTime     @default(now())

  @@index([totalScore(sort: Desc)])
  @@index([missionType, difficulty, totalScore(sort: Desc)])
}
```

### 1.2 Seed Data

**File**: `prisma/seed.ts`

Seed content:

| Category | # Articles | Example Titles |
|---|---|---|
| PASSWORD_RESET | 3 | "Password Reset via Self-Service Portal", "Expired Password Recovery", "Admin Password Override" |
| ACCOUNT_UNLOCK | 2 | "Active Directory Account Unlock", "MFA Lockout Recovery" |
| NETWORK_ISSUE | 4 | "VPN Connection Troubleshooting", "Wi-Fi Certificate Renewal", "DNS Resolution Failure", "Proxy Configuration Reset" |
| EMAIL_ISSUE | 3 | "Outlook Disconnected Fix", "Email Quota Exceeded", "Shared Mailbox Access" |
| SOFTWARE_INSTALL | 3 | "Standard Software Request Process", "License Key Retrieval", "Sandboxed Software Install" |
| HARDWARE_FAILURE | 2 | "Hard Drive Failure Protocol", "Peripheral Device Replacement" |
| SECURITY_INCIDENT | 4 | "Malware Containment Procedure", "Phishing Email Report Process", "Data Breach Response Checklist", "Compromised Account Recovery" |
| ACCESS_REQUEST | 2 | "Role-Based Access Provisioning", "Temporary Elevated Access" |
| VPN_ISSUE | 2 | "VPN Tunnel Reset", "Split Tunnel Configuration" |
| PRINTER_ISSUE | 2 | "Network Printer Reconnection", "Print Queue Clear" |

Plus 5 mission scenario templates with wave configs:

```typescript
interface MissionTemplate {
  type: MissionType;
  name: string;
  description: string;
  totalWaves: number;
  ticketPool: TicketTemplate[];  // 20-30 per mission
  difficulty: Difficulty;
  timeLimit: number;
}
```

### 1.3 Files to Create/Modify

| File | Action |
|---|---|
| `prisma/schema.prisma` | **CREATE** — Full schema above |
| `prisma/seed.ts` | **CREATE** — KB articles + mission templates |
| `prisma/migrations/` | **GENERATE** — via `prisma migrate dev` |
| `src/lib/db.ts` | **CREATE** — Prisma client singleton |
| `src/lib/types.ts` | **CREATE** — TypeScript interfaces mirroring models + game types |

### 1.4 Key Data Structures (`src/lib/types.ts`)

```typescript
// Frontend-only game types (not in DB)
interface GameState {
  screen: 'landing' | 'lobby' | 'game' | 'results';
  room: Room | null;
  currentPlayer: Player | null;
  gameSession: GameSession | null;
  tickets: Ticket[];
  activeTicket: Ticket | null;
  chatMessages: TicketMessage[];
  kbResults: KnowledgeBaseArticle[];
  notifications: GameNotification[];
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
}

interface GameNotification {
  id: string;
  type: 'sla_warning' | 'sla_breached' | 'ticket_new' | 'ticket_assigned' | 'achievement' | 'wave_complete';
  title: string;
  message: string;
  timestamp: number;
  priority: 'info' | 'warning' | 'critical';
}

interface MissionWave {
  waveNumber: number;
  ticketCount: number;
  spawnInterval: number;     // ms between ticket spawns
  categoryWeights: Partial<Record<TicketCategory, number>>;
  priorityWeights: Partial<Record<Priority, number>>;
  specialEvents?: string[];  // e.g., "vip_client", "system_outage"
}

interface ScoringRule {
  baseScore: number;           // points per ticket resolved
  slaBonusMultiplier: number;  // e.g., 1.5x if resolved within 50% of SLA
  slaPenaltyPerMinute: number; // points lost per minute past SLA
  satisfactionBonus: number;   // extra points for high satisfaction
  escalationPenalty: number;   // points lost for unnecessary escalation
  wrongCategoryPenalty: number; // points lost for mis-categorization
}
```

---

## PHASE 2: Backend API Routes

### 2.1 API Route Overview

| Route | Method | Purpose |
|---|---|---|
| `/api/room` | POST | Create room |
| `/api/room` | PATCH | Join room by code |
| `/api/room/[id]` | GET | Get room state |
| `/api/game/start` | POST | Start game session |
| `/api/game/[id]` | GET | Get game state with tickets |
| `/api/game/[id]/pause` | POST | Pause/resume game |
| `/api/ticket` | GET | List tickets for session (with filters) |
| `/api/ticket` | POST | Create ticket (system/mission-driven) |
| `/api/ticket/[id]` | GET | Get ticket detail with messages |
| `/api/ticket/[id]/action` | POST | Handle: assign, escalate, resolve, close |
| `/api/ticket/[id]/message` | POST | Send message to client (triggers AI reply) |
| `/api/chat` | POST | AI-powered client conversation (z-ai-web-dev-sdk) |
| `/api/knowledge-base` | GET | Search KB articles |
| `/api/knowledge-base/[id]` | GET | Get full article |
| `/api/leaderboard` | GET | Top scores with filters |
| `/api/health` | GET | Health check (DB + AI SDK status) |
| `/api/cleanup` | POST | Delete data older than 90 days |

### 2.2 Detailed API Contracts

#### POST `/api/room`
```typescript
// Request
{ name: string; mode: 'SOLO' | 'COOP' | 'VERSUS'; maxPlayers?: number; hostNickname: string }
// Response 201
{ room: { id, code, name, mode, maxPlayers, status }, player: { id, nickname, isHost: true } }
```

#### PATCH `/api/room`
```typescript
// Request
{ code: string; nickname: string }
// Response 200
{ room: { id, code, name, mode, maxPlayers, status, players[] }, player: { id, nickname, isHost: false } }
// Error 404: Room not found
// Error 409: Room full / nickname taken
```

#### GET `/api/room/[id]`
```typescript
// Response 200
{ id, code, name, mode, maxPlayers, status, players: { id, nickname, isHost, score }[] }
```

#### POST `/api/game/start`
```typescript
// Request
{ roomId: string; missionType: MissionType; difficulty?: Difficulty }
// Response 201
{ gameSession: { id, missionType, difficulty, status, totalWaves, timeLimit, tickets: Ticket[] } }
// Also: creates first wave of tickets, emits socket event
```

#### GET `/api/game/[id]`
```typescript
// Response 200
{
  id, missionType, difficulty, status, currentWave, totalWaves,
  timeElapsed, timeLimit, startedAt,
  tickets: { id, title, category, priority, status, clientName, clientAvatar, slaDeadline, wave }[],
  players: { id, nickname, score }[]
}
```

#### POST `/api/game/[id]/pause`
```typescript
// Request
{ action: 'pause' | 'resume' }
// Response 200
{ status: 'PAUSED' | 'ACTIVE' }
```

#### GET `/api/ticket?sessionId=xxx&status=OPEN&wave=1`
```typescript
// Query params: sessionId (required), status?, priority?, category?, assigneeId?, wave?
// Response 200
{ tickets: Ticket[] }
```

#### POST `/api/ticket`
```typescript
// Request (internal/system use for spawning mission tickets)
{ sessionId: string; title, description, category, priority, clientName, clientRole, clientAvatar, clientMood, slaMinutes, baseScore, wave, kbArticleIds: string[] }
// Response 201
{ ticket: Ticket }
```

#### GET `/api/ticket/[id]`
```typescript
// Response 200
{ ticket: Ticket & { messages: TicketMessage[] } }
```

#### POST `/api/ticket/[id]/action`
```typescript
// Request
{
  action: 'assign' | 'escalate' | 'resolve' | 'close';
  playerId: string;
  resolution?: string;          // for resolve/close
  escalationReason?: string;    // for escalate
  category?: TicketCategory;    // for re-categorization on resolve
}
// Response 200
{ ticket: Ticket, scoreDelta: number, notifications: GameNotification[] }
```

#### POST `/api/ticket/[id]/message`
```typescript
// Request
{ sender: 'AGENT', content: string, playerId: string }
// Response 200
{ clientMessage: TicketMessage, satisfaction: number }
// Internally: calls /api/chat to generate AI client response
```

#### POST `/api/chat`
```typescript
// Request
{
  ticketId: string;
  ticketContext: { title, category, priority, clientName, clientRole, clientMood };
  conversationHistory: { sender: string, content: string }[];
  playerMessage: string;
}
// Response 200
{ clientResponse: string, mood: number, intent: string, suggestedAction?: string }
// Uses z-ai-web-dev-sdk
```

**Internal AI System Prompt** (not exposed to frontend):
```
You are a client calling an IT service desk. Your persona:
- Name: {clientName}, Role: {clientRole}
- Mood: {moodDescription} (calm/frustrated/angry/panicked)
- Issue: {ticketDescription}

Rules:
- Stay in character as the client
- Respond naturally to the agent's messages
- Your mood may shift based on the agent's helpfulness
- Do NOT break character or reveal you are AI
- Provide realistic details about your issue
- If the agent is unhelpful, become more frustrated
- If the agent resolves your issue, express relief
- Keep responses concise (1-3 sentences)
- Sometimes provide incomplete information initially
```

#### GET `/api/knowledge-base?q=vpn&category=NETWORK_ISSUE`
```typescript
// Query params: q (search text), category?, limit? (default 10)
// Response 200
{ articles: { id, title, category, tags, relevance, snippet: string }[] }
```

#### GET `/api/knowledge-base/[id]`
```typescript
// Response 200
{ article: { id, title, content, category, tags, updatedAt } }
```

#### GET `/api/leaderboard?missionType=FIRST_DAY&difficulty=NORMAL&limit=20`
```typescript
// Query params: missionType?, difficulty?, limit? (default 20)
// Response 200
{ entries: { rank, playerId, nickname, totalScore, ticketsResolved, avgSatisfaction, missionType, difficulty, completedAt }[] }
```

#### GET `/api/health`
```typescript
// Response 200
{ status: 'ok', database: 'connected', timestamp: string }
```

#### POST `/api/cleanup`
```typescript
// No body required (authenticated via cron secret header)
// Deletes: Rooms, Players, GameSessions, Tickets, TicketMessages, Scores older than 90 days
// Response 200
{ deleted: { rooms: number, players: number, sessions: number, tickets: number, messages: number, scores: number } }
```

### 2.3 Files to Create/Modify

| File | Action |
|---|---|
| `src/lib/db.ts` | **CREATE** — Prisma singleton with connection pooling for Neon |
| `src/lib/types.ts` | **CREATE** — All TypeScript types |
| `src/lib/ai-client.ts` | **CREATE** — z-ai-web-dev-sdk wrapper (backend only) |
| `src/lib/scoring.ts` | **CREATE** — Scoring engine logic |
| `src/lib/ticket-generator.ts` | **CREATE** — Mission-based ticket spawning |
| `src/lib/missions.ts` | **CREATE** — Mission definitions & wave configs |
| `src/app/api/room/route.ts` | **CREATE** — POST + PATCH |
| `src/app/api/room/[id]/route.ts` | **CREATE** — GET |
| `src/app/api/game/start/route.ts` | **CREATE** — POST |
| `src/app/api/game/[id]/route.ts` | **CREATE** — GET |
| `src/app/api/game/[id]/pause/route.ts` | **CREATE** — POST |
| `src/app/api/ticket/route.ts` | **CREATE** — GET + POST |
| `src/app/api/ticket/[id]/route.ts` | **CREATE** — GET |
| `src/app/api/ticket/[id]/action/route.ts` | **CREATE** — POST |
| `src/app/api/ticket/[id]/message/route.ts` | **CREATE** — POST |
| `src/app/api/chat/route.ts` | **CREATE** — POST (z-ai-web-dev-sdk) |
| `src/app/api/knowledge-base/route.ts` | **CREATE** — GET |
| `src/app/api/knowledge-base/[id]/route.ts` | **CREATE** — GET |
| `src/app/api/leaderboard/route.ts` | **CREATE** — GET |
| `src/app/api/health/route.ts` | **CREATE** — GET |
| `src/app/api/cleanup/route.ts` | **CREATE** — POST |

### 2.4 Key Module: `src/lib/ai-client.ts`

```typescript
import ZAI from 'z-ai-web-dev-sdk';

const zai = new ZAI();

export async function generateClientResponse(
  systemPrompt: string,
  conversationHistory: { role: string; content: string }[],
  playerMessage: string
): Promise<{ response: string; mood: number; intent: string }> {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory,
    { role: 'user', content: playerMessage },
  ];

  const result = await zai.chat.completions.create({
    model: 'default',
    messages,
    temperature: 0.8,
    max_tokens: 200,
  });

  // Parse structured response or extract from text
  return {
    response: result.choices[0].message.content,
    mood: 0.7,       // TODO: parse from response metadata
    intent: 'reply',  // TODO: classify intent
  };
}

export async function generateInitialClientMessage(
  ticketContext: { title: string; description: string; clientName: string; clientRole: string }
): Promise<string> {
  const result = await zai.chat.completions.create({
    model: 'default',
    messages: [
      { role: 'system', content: `You are ${ticketContext.clientName}, a ${ticketContext.clientRole} calling IT support. Describe your issue naturally in 1-2 sentences.` },
      { role: 'user', content: `Your issue: ${ticketContext.description}. Make the call.` },
    ],
    temperature: 0.9,
    max_tokens: 150,
  });

  return result.choices[0].message.content;
}
```

### 2.5 Key Module: `src/lib/scoring.ts`

```typescript
const SCORING_RULES: Record<Difficulty, ScoringRule> = {
  EASY:   { baseScore: 10, slaBonusMultiplier: 1.3, slaPenaltyPerMinute: 1, satisfactionBonus: 5, escalationPenalty: 3, wrongCategoryPenalty: 2 },
  NORMAL: { baseScore: 15, slaBonusMultiplier: 1.5, slaPenaltyPerMinute: 2, satisfactionBonus: 8, escalationPenalty: 5, wrongCategoryPenalty: 4 },
  HARD:   { baseScore: 20, slaBonusMultiplier: 2.0, slaPenaltyPerMinute: 3, satisfactionBonus: 12, escalationPenalty: 8, wrongCategoryPenalty: 6 },
};

export function calculateTicketScore(
  ticket: Ticket,
  resolution: { category: TicketCategory; timeTaken: number; satisfaction: number; wasEscalated: boolean },
  difficulty: Difficulty
): { score: number; breakdown: ScoreBreakdown } {
  const rules = SCORING_RULES[difficulty];
  let score = rules.baseScore;

  // SLA bonus
  const slaRatio = resolution.timeTaken / (ticket.slaMinutes * 60);
  if (slaRatio <= 0.5) score = Math.round(score * rules.slaBonusMultiplier);
  else if (slaRatio > 1.0) score -= Math.round((slaRatio - 1.0) * ticket.slaMinutes * rules.slaPenaltyPerMinute);

  // Satisfaction bonus
  if (resolution.satisfaction >= 0.8) score += rules.satisfactionBonus;
  else if (resolution.satisfaction < 0.3) score -= rules.satisfactionBonus;

  // Penalties
  if (resolution.wasEscalated && ticket.priority !== 'CRITICAL') score -= rules.escalationPenalty;
  if (resolution.category !== ticket.category) score -= rules.wrongCategoryPenalty;

  return { score: Math.max(0, score), breakdown: { base: rules.baseScore, slaBonus, satisfactionBonus, penalties } };
}
```

---

## PHASE 3: Multiplayer Service (Socket.io)

### 3.1 Mini-Service Architecture

**File**: `mini-services/service-desk-socket/server.ts`

Port: **3003** (matching Caddy XTransformPort pattern)

```
mini-services/
  service-desk-socket/
    server.ts          # Main Socket.io server
    package.json       # Dependencies: socket.io, uuid
    events.ts          # Shared event types (also copied to src/lib/)
    rooms.ts           # Room state management (in-memory)
```

### 3.2 Socket Event Types

```typescript
// ─── Client → Server Events ────────────────────────────────
interface ClientToServerEvents {
  'room:join':       (data: { roomId: string; playerId: string; nickname: string }) => void;
  'room:leave':      (data: { roomId: string; playerId: string }) => void;
  'room:update':     (data: { roomId: string }) => void;
  'game:start':      (data: { roomId: string; missionType: MissionType; difficulty: Difficulty }) => void;
  'game:pause':      (data: { sessionId: string; action: 'pause' | 'resume' }) => void;
  'ticket:assign':   (data: { ticketId: string; playerId: string }) => void;
  'ticket:unassign': (data: { ticketId: string }) => void;
  'ticket:action':   (data: { ticketId: string; action: string; playerId: string; resolution?: string }) => void;
  'ticket:message':  (data: { ticketId: string; playerId: string; content: string }) => void;
  'presence:heartbeat': (data: { playerId: string }) => void;
}

// ─── Server → Client Events ────────────────────────────────
interface ServerToClientEvents {
  'room:updated':       (data: RoomState) => void;
  'room:playerJoined':  (data: { player: PlayerState }) => void;
  'room:playerLeft':    (data: { playerId: string }) => void;
  'game:started':       (data: { sessionId: string; tickets: Ticket[] }) => void;
  'game:paused':        (data: { status: string }) => void;
  'game:wave':          (data: { wave: number; tickets: Ticket[] }) => void;
  'game:completed':     (data: { sessionId: string; scores: Score[] }) => void;
  'ticket:new':         (data: Ticket) => void;
  'ticket:assigned':    (data: { ticketId: string; playerId: string; nickname: string }) => void;
  'ticket:updated':     (data: { ticketId: string; status: TicketStatus; scoreDelta?: number }) => void;
  'ticket:sla_warning': (data: { ticketId: string; minutesLeft: number }) => void;
  'ticket:sla_breached':(data: { ticketId: string }) => void;
  'chat:message':       (data: { ticketId: string; message: TicketMessage }) => void;
  'notification':       (data: GameNotification) => void;
  'presence:update':    (data: { players: { id: string; online: boolean }[] }) => void;
  'error':              (data: { code: string; message: string }) => void;
}
```

### 3.3 Core Server Logic

```typescript
// mini-services/service-desk-socket/server.ts

import { createServer } from 'http'
import { Server } from 'socket.io'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

// In-memory room state (persisted to DB on key events)
const roomStates = new Map<string, RoomState>()

io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`)

  // ── Room Management ──
  socket.on('room:join', async (data) => {
    socket.join(data.roomId)
    const state = roomStates.get(data.roomId) || await loadRoomFromDB(data.roomId)
    state.players.set(data.playerId, { ...data, socketId: socket.id, online: true })
    roomStates.set(data.roomId, state)
    io.to(data.roomId).emit('room:updated', state)
    io.to(data.roomId).emit('room:playerJoined', { player: state.players.get(data.playerId) })
  })

  socket.on('room:leave', (data) => {
    socket.leave(data.roomId)
    const state = roomStates.get(data.roomId)
    if (state) {
      state.players.delete(data.playerId)
      io.to(data.roomId).emit('room:playerLeft', { playerId: data.playerId })
    }
  })

  // ── Ticket Events ──
  socket.on('ticket:assign', (data) => {
    io.to(data.roomId).emit('ticket:assigned', data)
  })

  socket.on('ticket:message', async (data) => {
    // Forward to all in room, then trigger AI response via HTTP callback to Next.js
    io.to(data.roomId).emit('chat:message', {
      ticketId: data.ticketId,
      message: { sender: 'AGENT', content: data.content, createdAt: new Date() }
    })
    // AI response is handled by the Next.js API route, which emits back via socket
  })

  // ── Presence ──
  socket.on('presence:heartbeat', (data) => {
    // Update last-seen timestamp
  })

  socket.on('disconnect', () => {
    // Mark player offline, emit presence update
  })
})

const PORT = 3003
httpServer.listen(PORT, () => console.log(`Service Desk Socket running on :${PORT}`))
```

### 3.4 Frontend Connection

```typescript
// src/lib/socket.ts
import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    socket = io('/?XTransformPort=3003', {
      transports: ['websocket'],
      autoConnect: false,
    })
  }
  return socket
}
```

### 3.5 Files to Create/Modify

| File | Action |
|---|---|
| `mini-services/service-desk-socket/package.json` | **CREATE** |
| `mini-services/service-desk-socket/server.ts` | **CREATE** — Main server |
| `mini-services/service-desk-socket/rooms.ts` | **CREATE** — In-memory room state |
| `mini-services/service-desk-socket/events.ts` | **CREATE** — Shared type definitions |
| `src/lib/socket.ts` | **CREATE** — Frontend socket client |
| `src/lib/socket-events.ts` | **CREATE** — Re-exported shared event types |

---

## PHASE 4: Frontend — Core UI

### 4.1 Component Hierarchy

```
src/app/page.tsx                          ← Single route, root component
├── GameProvider (Zustand store wrapper)
│   ├── ThemeProvider (next-themes)
│   └── SocketProvider (socket connection)
│
├── LandingScreen                         ← Default view
│   ├── GameLogo
│   ├── ModeSelector (Solo / Coop / Versus)
│   ├── NicknameInput
│   ├── RoomCreator (Create Room button)
│   ├── RoomJoiner (Room code input + Join)
│   └── QuickPlay (instant solo match)
│
├── LobbyScreen                           ← Waiting room (multiplayer)
│   ├── RoomInfo (code, mode, player list)
│   ├── MissionSelector (host picks mission)
│   ├── DifficultySelector
│   ├── PlayerList (avatars, ready status)
│   └── StartButton (host only)
│
├── GameScreen                            ← Main gameplay
│   ├── GameHeader
│   │   ├── MissionBadge
│   │   ├── WaveIndicator
│   │   ├── GlobalTimer
│   │   ├── ScoreDisplay (animated)
│   │   ├── SatisfactionMeter
│   │   └── PauseButton
│   │
│   ├── GameLayout (responsive 3-panel)
│   │   ├── TicketQueue (left panel / top mobile)
│   │   │   ├── TicketCard (compact) × N
│   │   │   ├── SLAIndicator (color-coded timer)
│   │   │   ├── PriorityBadge
│   │   │   └── DragToAssign (dnd-kit)
│   │   │
│   │   ├── ActiveTicketPanel (center panel)
│   │   │   ├── TicketDetail
│   │   │   │   ├── TicketHeader (title, category, priority, SLA countdown)
│   │   │   │   ├── ClientInfo (name, role, avatar, mood)
│   │   │   │   ├── DescriptionSection
│   │   │   │   └── ActionToolbar
│   │   │   │       ├── AssignButton
│   │   │   │       ├── EscalateButton
│   │   │   │       ├── ResolveButton (opens resolution form)
│   │   │   │       └── CloseButton
│   │   │   │
│   │   │   └── ChatPanel (embedded in active ticket)
│   │   │       ├── MessageList (ScrollArea)
│   │   │       │   ├── ClientMessage (AI-generated, mood-colored)
│   │   │       │   ├── AgentMessage (player)
│   │   │       │   └── SystemMessage (SLA warnings, KB hints)
│   │   │       ├── QuickReplyButtons (suggested responses)
│   │   │       └── MessageInput
│   │   │
│   │   └── SidePanel (right panel / bottom mobile)
│   │       ├── PanelTabs
│   │       │   ├── KnowledgeBase
│   │       │   │   ├── SearchBar
│   │       │   │   ├── ArticleList
│   │       │   │   └── ArticleViewer (Markdown rendered)
│   │       │   │
│   │       │   ├── TeamChat (COOP mode)
│   │       │   │   ├── MessageList
│   │       │   │   └── MessageInput
│   │       │   │
│   │       │   └── Stats
│   │       │       ├── TicketsResolved
│   │       │       ├── SLACompliance
│   │       │       ├── AvgResponseTime
│   │       │       └── CustomerSatisfactionChart
│   │       │
│   │       └── NotificationFeed
│   │           └── NotificationToast × N
│   │
│   └── ResolutionModal
│       ├── ResolutionForm
│       │   ├── CategoryConfirm (or re-categorize)
│       │   ├── ResolutionNotes (textarea)
│       │   └── KBArticleReference (autocomplete)
│       ├── EscalationForm
│       │   ├── EscalationReason (select)
│       │   └── EscalationNotes (textarea)
│       └── FeedbackDisplay (points earned/lost)
│
└── ResultsScreen                        ← Post-game
    ├── FinalScore (animated counter)
    ├── MissionSummary
    │   ├── TicketsResolvedTable
    │   ├── SLAComplianceChart
    │   └── SatisfactionChart
    ├── AchievementUnlocks
    ├── LeaderboardPosition
    └── PlayAgainButton
```

### 4.2 Zustand Store

**File**: `src/lib/store.ts`

```typescript
import { create } from 'zustand'

interface GameStore {
  // ── Screen State ──
  screen: 'landing' | 'lobby' | 'game' | 'results'
  setScreen: (screen: GameStore['screen']) => void

  // ── Room ──
  room: Room | null
  setRoom: (room: Room) => void

  // ── Player ──
  currentPlayer: Player | null
  setCurrentPlayer: (player: Player) => void

  // ── Game Session ──
  gameSession: GameSession | null
  setGameSession: (session: GameSession) => void

  // ── Tickets ──
  tickets: Ticket[]
  activeTicketId: string | null
  setTickets: (tickets: Ticket[]) => void
  addTicket: (ticket: Ticket) => void
  updateTicket: (id: string, updates: Partial<Ticket>) => void
  setActiveTicket: (id: string | null) => void

  // ── Chat ──
  chatMessages: Record<string, TicketMessage[]>  // ticketId → messages
  addChatMessage: (ticketId: string, message: TicketMessage) => void

  // ── Knowledge Base ──
  kbSearchResults: KnowledgeBaseArticle[]
  kbActiveArticle: KnowledgeBaseArticle | null
  setKbSearchResults: (results: KnowledgeBaseArticle[]) => void
  setKbActiveArticle: (article: KnowledgeBaseArticle | null) => void

  // ── Notifications ──
  notifications: GameNotification[]
  addNotification: (n: GameNotification) => void
  dismissNotification: (id: string) => void

  // ── Side Panel ──
  sidePanelTab: 'kb' | 'team' | 'stats'
  setSidePanelTab: (tab: GameStore['sidePanelTab']) => void

  // ── Results ──
  finalScores: Score[]
  setFinalScores: (scores: Score[]) => void

  // ── Connection ──
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting'
  setConnectionStatus: (status: GameStore['connectionStatus']) => void
}
```

### 4.3 Responsive Layout Strategy

```
Desktop (≥1024px):
┌──────────────────────────────────────────────────────┐
│ GameHeader                                            │
├──────────┬────────────────────┬───────────────────────┤
│ Ticket   │ Active Ticket      │ Side Panel            │
│ Queue    │ + Chat             │ (KB/Team/Stats)       │
│ (250px)  │ (flex-1)           │ (320px)               │
│          │                    │                        │
│          │                    │                        │
└──────────┴────────────────────┴───────────────────────┘

Tablet (768-1023px):
┌──────────────────────────────────────────────────────┐
│ GameHeader                                            │
├───────────────────────────────────────────────────────┤
│ Ticket Queue (horizontal scroll)                      │
├───────────────────────────┬───────────────────────────┤
│ Active Ticket + Chat      │ Side Panel (collapsible)  │
└───────────────────────────┴───────────────────────────┘

Mobile (<768px):
┌───────────────────────────┐
│ GameHeader (compact)      │
├───────────────────────────┤
│ Ticket Queue (horizontal) │
├───────────────────────────┤
│ Tab: Ticket | Chat | KB   │
│ (swipe between tabs)      │
│                           │
│                           │
└───────────────────────────┘
```

### 4.4 Files to Create/Modify

| File | Action |
|---|---|
| `src/app/page.tsx` | **MODIFY** — Root with providers + screen router |
| `src/app/layout.tsx` | **MODIFY** — Add ThemeProvider, metadata update |
| `src/lib/store.ts` | **CREATE** — Zustand store |
| `src/lib/socket.ts` | **CREATE** — Socket.io client |
| `src/lib/socket-events.ts` | **CREATE** — Event type definitions |
| `src/lib/api.ts` | **CREATE** — Typed fetch helpers for all API routes |
| `src/components/game/game-provider.tsx` | **CREATE** — Combined providers wrapper |
| `src/components/game/landing-screen.tsx` | **CREATE** — Landing view |
| `src/components/game/lobby-screen.tsx` | **CREATE** — Multiplayer lobby |
| `src/components/game/game-screen.tsx` | **CREATE** — Main game layout |
| `src/components/game/game-header.tsx` | **CREATE** — Top bar |
| `src/components/game/ticket-queue.tsx` | **CREATE** — Left panel ticket list |
| `src/components/game/ticket-card.tsx` | **CREATE** — Compact ticket in queue |
| `src/components/game/active-ticket-panel.tsx` | **CREATE** — Center panel |
| `src/components/game/ticket-detail.tsx` | **CREATE** — Full ticket view |
| `src/components/game/client-info.tsx` | **CREATE** — Client avatar + mood |
| `src/components/game/action-toolbar.tsx` | **CREATE** — Resolve/escalate buttons |
| `src/components/game/chat-panel.tsx` | **CREATE** — AI client chat |
| `src/components/game/message-input.tsx` | **CREATE** — Chat input |
| `src/components/game/quick-replies.tsx` | **CREATE** — Suggested responses |
| `src/components/game/side-panel.tsx` | **CREATE** — Right panel container |
| `src/components/game/knowledge-base-panel.tsx` | **CREATE** — KB search + view |
| `src/components/game/team-chat-panel.tsx` | **CREATE** — COOP team chat |
| `src/components/game/stats-panel.tsx` | **CREATE** — Live statistics |
| `src/components/game/resolution-modal.tsx` | **CREATE** — Resolve/escalate form |
| `src/components/game/escalation-modal.tsx` | **CREATE** — Escalation form |
| `src/components/game/notification-feed.tsx` | **CREATE** — Toast notifications |
| `src/components/game/results-screen.tsx` | **CREATE** — Post-game results |
| `src/components/game/sla-indicator.tsx` | **CREATE** — SLA countdown timer |
| `src/components/game/satisfaction-meter.tsx` | **CREATE** — Customer satisfaction bar |
| `src/components/game/score-display.tsx` | **CREATE** — Animated score counter |

---

## PHASE 5: Frontend — Game Logic

### 5.1 Mission System

**5 Mission Types** with unique gameplay dynamics:

| Mission | Theme | Waves | Ticket Mix | Special Mechanics |
|---|---|---|---|---|
| **FIRST_DAY** | Tutorial | 3 | Easy categories (PASSWORD_RESET, ACCOUNT_UNLOCK) | Hints enabled, extended SLA, KB auto-suggest |
| **EMAIL_CRISIS** | Outage | 4 | EMAIL_ISSUE heavy, some NETWORK_ISSUE | All tickets start CRITICAL, "system status" widget, wave 3 = server restart |
| **SECURITY_BREACH** | Incident | 5 | SECURITY_INCIDENT, ACCOUNT_UNLOCK, ACCESS_REQUEST | Containment priority, escalation required for some, evidence chain tracking |
| **VIP_DAY** | Pressure | 4 | Mixed but HIGH/CRITICAL priority | Short SLA (30 min), mood drops fast, satisfaction matters double |
| **END_OF_QUARTER** | Chaos | 5 | All categories, all priorities | High volume (3-4 tickets per wave), random "urgent call" interrupts |

**File**: `src/lib/missions.ts`

```typescript
export const MISSIONS: Record<MissionType, MissionConfig> = {
  FIRST_DAY: {
    name: 'First Day on the Desk',
    description: 'Welcome! Handle your first day of simple support requests.',
    icon: '🎓',
    totalWaves: 3,
    baseTimeLimit: 480,      // 8 minutes
    ticketsPerWave: [2, 3, 2],
    spawnInterval: [5000, 4000, 3000],  // ms between ticket spawns per wave
    categoryWeights: { PASSWORD_RESET: 5, ACCOUNT_UNLOCK: 3, PRINTER_ISSUE: 2 },
    priorityWeights: { LOW: 3, MEDIUM: 5, HIGH: 2, CRITICAL: 0 },
    hintsEnabled: true,
    slaMultiplier: 1.5,      // 50% longer SLA
    satisfactionDecay: 0.1,  // slow mood decay
  },
  EMAIL_CRISIS: {
    name: 'Email Crisis',
    description: 'The email server is down! Everyone needs it fixed NOW.',
    icon: '📧',
    totalWaves: 4,
    baseTimeLimit: 600,
    ticketsPerWave: [3, 4, 3, 2],
    spawnInterval: [3000, 2000, 2000, 3000],
    categoryWeights: { EMAIL_ISSUE: 6, NETWORK_ISSUE: 3, VPN_ISSUE: 1 },
    priorityWeights: { LOW: 0, MEDIUM: 2, HIGH: 4, CRITICAL: 4 },
    hintsEnabled: false,
    specialEvents: [{ wave: 3, event: 'server_restart', message: '📢 Email server is restarting! Brief outage expected.' }],
  },
  SECURITY_BREACH: {
    name: 'Security Breach',
    description: 'Active security incident. Contain the threat and recover accounts.',
    icon: '🔒',
    totalWaves: 5,
    baseTimeLimit: 720,
    ticketsPerWave: [2, 3, 4, 3, 2],
    spawnInterval: [4000, 3000, 2000, 3000, 4000],
    categoryWeights: { SECURITY_INCIDENT: 5, ACCOUNT_UNLOCK: 3, ACCESS_REQUEST: 2 },
    priorityWeights: { LOW: 0, MEDIUM: 1, HIGH: 4, CRITICAL: 5 },
    mustEscalateCategories: ['SECURITY_INCIDENT'], // must escalate these for full points
    specialEvents: [{ wave: 2, event: 'phishing_campaign', message: '🚨 Phishing campaign detected! More reports incoming.' }],
  },
  VIP_DAY: {
    name: 'VIP Day',
    description: 'C-suite executives need help. Keep them happy!',
    icon: '👔',
    totalWaves: 4,
    baseTimeLimit: 480,
    ticketsPerWave: [2, 3, 3, 2],
    spawnInterval: [4000, 3000, 3000, 4000],
    categoryWeights: { ACCESS_REQUEST: 3, EMAIL_ISSUE: 2, VPN_ISSUE: 2, SOFTWARE_INSTALL: 2, OTHER: 1 },
    priorityWeights: { LOW: 0, MEDIUM: 2, HIGH: 5, CRITICAL: 3 },
    clientMoodStart: 0.5,    // already slightly frustrated
    satisfactionMultiplier: 2.0,
    slaMultiplier: 0.5,      // 50% shorter SLA
  },
  END_OF_QUARTER: {
    name: 'End of Quarter Chaos',
    description: 'Everyone needs everything fixed before the deadline!',
    icon: '🔥',
    totalWaves: 5,
    baseTimeLimit: 600,
    ticketsPerWave: [3, 4, 5, 4, 3],
    spawnInterval: [3000, 2000, 1500, 2000, 3000],
    categoryWeights: { /* all categories equal */ },
    priorityWeights: { LOW: 2, MEDIUM: 4, HIGH: 3, CRITICAL: 1 },
    randomInterrupts: true,
    satisfactionDecay: 0.3,
  },
};
```

### 5.2 Scoring Engine (Frontend Display)

**File**: `src/lib/scoring-hooks.ts`

```typescript
// Real-time score tracking on frontend
export function useGameScoring() {
  const { gameSession, tickets, currentPlayer } = useGameStore()

  const stats = useMemo(() => ({
    totalScore: currentPlayer?.score ?? 0,
    ticketsResolved: tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length,
    ticketsOpen: tickets.filter(t => t.status === 'OPEN').length,
    ticketsInProgress: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    slaBreaches: tickets.filter(t => t.status === 'EXPIRED').length,
    avgSatisfaction: average(tickets.filter(t => t.satisfaction).map(t => t.satisfaction!)),
    slaCompliance: tickets.filter(t => t.status !== 'EXPIRED').length / Math.max(tickets.length, 1),
  }), [tickets, currentPlayer])

  return stats
}
```

### 5.3 SLA Timer System

**File**: `src/lib/sla-timer.ts`

```typescript
// Client-side SLA tracking synced with server
export function useSLATimer(ticket: Ticket) {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft(ticket.slaDeadline))
  const [status, setStatus] = useState<'ok' | 'warning' | 'critical' | 'breached'>('ok')

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = calculateTimeLeft(ticket.slaDeadline)
      setTimeLeft(remaining)
      if (remaining <= 0) setStatus('breached')
      else if (remaining <= 5 * 60 * 1000) setStatus('critical')  // 5 min
      else if (remaining <= 15 * 60 * 1000) setStatus('warning')  // 15 min
    }, 1000)
    return () => clearInterval(interval)
  }, [ticket.slaDeadline])

  return { timeLeft, status, formattedTime: formatDuration(timeLeft) }
}
```

### 5.4 Priority Queue Management

**File**: `src/lib/ticket-queue.ts`

```typescript
// Smart sorting: SLA urgency × Priority weight
export function sortTicketsByUrgency(tickets: Ticket[]): Ticket[] {
  return [...tickets].sort((a, b) => {
    // 1. SLA-breached tickets first
    if (isSLABreached(a) && !isSLABreached(b)) return -1
    if (!isSLABreached(a) && isSLABreached(b)) return 1

    // 2. Priority weight
    const priorityWeight = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
    const pwDiff = priorityWeight[b.priority] - priorityWeight[a.priority]
    if (pwDiff !== 0) return pwDiff

    // 3. SLA deadline (soonest first)
    return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime()
  })
}
```

### 5.5 Customer Satisfaction Meter

The satisfaction meter is driven by:
- **Initial mood**: Set per ticket (0.3-0.9)
- **Response time**: First response within 2 min → +0.1, within 5 min → +0.05, > 10 min → -0.15
- **Resolution quality**: Correct category → +0.1, wrong → -0.2
- **Escalation appropriateness**: Needed escalation → +0.05, unnecessary → -0.1
- **Chat tone**: Friendly language → +0.05, dismissive → -0.15

Displayed as a gradient bar: 🔴 0-0.3 | 🟡 0.3-0.6 | 🟢 0.6-1.0

### 5.6 Files to Create/Modify

| File | Action |
|---|---|
| `src/lib/missions.ts` | **CREATE** — Mission configs |
| `src/lib/scoring-hooks.ts` | **CREATE** — Frontend score tracking |
| `src/lib/sla-timer.ts` | **CREATE** — SLA countdown hooks |
| `src/lib/ticket-queue.ts` | **CREATE** — Priority sorting logic |
| `src/lib/api.ts` | **CREATE** — Typed API client |
| `src/components/game/game-screen.tsx` | **MODIFY** — Wire up game loop |
| `src/components/game/ticket-queue.tsx` | **MODIFY** — Use sorting + SLA timers |
| `src/components/game/chat-panel.tsx` | **MODIFY** — Wire to AI chat API |
| `src/components/game/action-toolbar.tsx` | **MODIFY** — Wire to ticket action API |
| `src/components/game/knowledge-base-panel.tsx` | **MODIFY** — Wire to KB API |
| `src/components/game/satisfaction-meter.tsx` | **MODIFY** — Real-time mood tracking |

---

## PHASE 6: Polish

### 6.1 Achievements/Badges

**File**: `src/lib/achievements.ts`

```typescript
interface Achievement {
  id: string
  name: string
  description: string
  icon: string       // emoji
  condition: (stats: PlayerStats) => boolean
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary'
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_resolve', name: 'First Call Resolution', description: 'Resolve your first ticket', icon: '🎯', rarity: 'common',
    condition: (s) => s.ticketsResolved >= 1 },
  { id: 'speed_demon', name: 'Speed Demon', description: 'Resolve 3 tickets in under 2 minutes each', icon: '⚡', rarity: 'uncommon',
    condition: (s) => s.fastResolutions >= 3 },
  { id: 'sla_master', name: 'SLA Master', description: 'Complete a mission with 100% SLA compliance', icon: '⏱️', rarity: 'rare',
    condition: (s) => s.slaCompliance === 1.0 },
  { id: 'people_person', name: 'People Person', description: 'Achieve avg satisfaction > 0.9', icon: '😊', rarity: 'uncommon',
    condition: (s) => s.avgSatisfaction > 0.9 },
  { id: 'triage_king', name: 'Triage King', description: 'Correctly categorize 10 tickets in a row', icon: '👑', rarity: 'rare',
    condition: (s) => s.correctCategoryStreak >= 10 },
  { id: 'firefighter', name: 'Firefighter', description: 'Resolve 5 CRITICAL tickets in one session', icon: '🚒', rarity: 'uncommon',
    condition: (s) => s.criticalResolved >= 5 },
  { id: 'knowledge_seeker', name: 'Knowledge Seeker', description: 'Use the KB for 5 different tickets', icon: '📚', rarity: 'common',
    condition: (s) => s.kbUses >= 5 },
  { id: 'cool_head', name: 'Cool Head', description: 'Complete SECURITY_BREACH without any SLA breach', icon: '🧊', rarity: 'legendary',
    condition: (s) => s.missionType === 'SECURITY_BREACH' && s.slaBreaches === 0 },
  { id: 'full_house', name: 'Full House', description: 'Play a COOP game with 4 players', icon: '🏠', rarity: 'common',
    condition: (s) => s.coopPlayers === 4 },
  { id: 'perfectionist', name: 'Perfectionist', description: 'Score 100% on any mission', icon: '💎', rarity: 'legendary',
    condition: (s) => s.perfectMission },
]
```

### 6.2 Animations (framer-motion)

| Element | Animation | Library |
|---|---|---|
| Screen transitions | Fade + slide | framer-motion AnimatePresence |
| Ticket card entrance | Slide-in from left with stagger | framer-motion |
| Score change | Count-up/down animation | framer-motion + useSpring |
| SLA warning pulse | Red pulse on card border | framer-motion keyframes |
| Chat message entrance | Bubble pop-in | framer-motion scale |
| Achievement unlock | Confetti + modal fly-in | framer-motion |
| Satisfaction meter | Smooth gradient transition | CSS transition |
| Ticket resolve | Shrink + fade to green checkmark | framer-motion layout animation |
| Wave complete | Full-screen flash + banner | framer-motion |
| Drag assign ticket | dnd-kit drag overlay | @dnd-kit/core |

### 6.3 Mobile Responsive Details

- **Touch targets**: Minimum 44px tap targets on all interactive elements
- **Bottom sheet**: On mobile, ticket detail opens as a bottom sheet (vaul/shadcn Drawer)
- **Tab navigation**: Mobile uses tabs for Ticket/Chat/KB instead of 3-column layout
- **Swipe gestures**: Swipe left on ticket card to quick-assign, swipe right to dismiss
- **Orientation**: Works in both portrait and landscape
- **Font scaling**: Use `rem` units, test with 200% zoom

### 6.4 Dark/Light Mode

- Use `next-themes` ThemeProvider
- Game-themed color palette:
  - Light: White/gray backgrounds, blue primary, green/red/yellow for status
  - Dark: Dark navy backgrounds, bright accent colors, glowing status indicators
- Custom CSS variables per theme in `globals.css`
- Respects system preference, toggle in header

### 6.5 Onboarding Tutorial

**File**: `src/components/game/onboarding-tutorial.tsx`

Step-by-step overlay tutorial (only on FIRST_DAY mission or first play):

1. "Welcome to the Service Desk!" — Highlight ticket queue
2. "Click a ticket to open it" — Highlight active ticket panel
3. "Chat with the client" — Highlight chat panel
4. "Search the Knowledge Base" — Highlight KB panel
5. "Resolve the ticket" — Highlight action toolbar
6. "Watch the SLA timer!" — Highlight SLA indicator
7. "You're ready! 🎉" — Dismiss tutorial

Implementation: Joyride-style overlay with spotlight + tooltip, driven by a step index in Zustand.

### 6.6 Files to Create/Modify

| File | Action |
|---|---|
| `src/lib/achievements.ts` | **CREATE** — Achievement definitions + check logic |
| `src/components/game/achievement-toast.tsx` | **CREATE** — Unlock notification |
| `src/components/game/onboarding-tutorial.tsx` | **CREATE** — Step-by-step overlay |
| `src/components/game/confetti.tsx` | **CREATE** — Canvas confetti effect |
| `src/app/globals.css` | **MODIFY** — Add custom game theme variables |
| `src/app/layout.tsx` | **MODIFY** — Add ThemeProvider |
| `src/app/page.tsx` | **MODIFY** — Add framer-motion AnimatePresence |
| All game components | **MODIFY** — Add framer-motion animations |

---

## Cross-Cutting Concerns

### Environment Variables

```env
# .env.local
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/dbname?sslmode=require"
AI_SDK_API_KEY="..."              # z-ai-web-dev-sdk key (if needed)
CLEANUP_SECRET="random-secret"    # For /api/cleanup authorization
NEXT_PUBLIC_SOCKET_PORT="3003"    # Socket.io mini-service port
```

### Vercel Deployment Notes

- **Build**: `prisma generate && next build` (already in package.json)
- **Neon**: Free tier supports 0.5GB storage, 100 concurrent connections
- **Serverless**: API routes run as serverless functions; keep cold starts in mind
- **Socket.io**: Cannot run on Vercel; must be a separate service (mini-service on persistent server or Railway/fly.io free tier)
- **Cleanup cron**: Use Vercel Cron Jobs (vercel.json) or external cron to hit `/api/cleanup` daily

### Vercel Cron Config

**File**: `vercel.json` (addition)

```json
{
  "crons": [{
    "path": "/api/cleanup",
    "schedule": "0 3 * * *"
  }]
}
```

### Performance Considerations

- **Neon connection pooling**: Use `@prisma/adapter-neon` with `@neondatabase/serverless` for edge-compatible pooling
- **Optimistic updates**: Frontend updates Zustand immediately, reconciles with server responses
- **Debounced search**: KB search debounced 300ms client-side
- **Lazy loading**: Mission configs loaded on game start, not on page load
- **Socket throttling**: Rate-limit ticket:action events to 1 per second per player

### File Tree Summary

```
src/
├── app/
│   ├── page.tsx                          ← Single page route
│   ├── layout.tsx                        ← Root layout + ThemeProvider
│   ├── globals.css                       ← Tailwind + custom theme vars
│   └── api/
│       ├── room/
│       │   ├── route.ts                  ← POST create, PATCH join
│       │   └── [id]/route.ts             ← GET room state
│       ├── game/
│       │   ├── start/route.ts            ← POST start session
│       │   └── [id]/
│       │       ├── route.ts              ← GET game state
│       │       └── pause/route.ts        ← POST pause/resume
│       ├── ticket/
│       │   ├── route.ts                  ← GET list, POST create
│       │   └── [id]/
│       │       ├── route.ts              ← GET ticket detail
│       │       ├── action/route.ts       ← POST assign/escalate/resolve/close
│       │       └── message/route.ts      ← POST send message
│       ├── chat/route.ts                 ← POST AI chat (z-ai-web-dev-sdk)
│       ├── knowledge-base/
│       │   ├── route.ts                  ← GET search
│       │   └── [id]/route.ts             ← GET article
│       ├── leaderboard/route.ts          ← GET scores
│       ├── health/route.ts               ← GET health check
│       └── cleanup/route.ts              ← POST 90-day cleanup
├── lib/
│   ├── utils.ts                          ← cn() utility (exists)
│   ├── db.ts                             ← Prisma client singleton
│   ├── types.ts                          ← All TypeScript types
│   ├── store.ts                          ← Zustand game store
│   ├── socket.ts                         ← Socket.io client
│   ├── socket-events.ts                  ← Event type definitions
│   ├── api.ts                            ← Typed API fetch helpers
│   ├── ai-client.ts                      ← z-ai-web-dev-sdk wrapper (server only)
│   ├── scoring.ts                        ← Scoring engine (server)
│   ├── scoring-hooks.ts                  ← Frontend score tracking hooks
│   ├── missions.ts                       ← Mission configs
│   ├── ticket-generator.ts               ← Mission ticket spawner
│   ├── ticket-queue.ts                   ← Priority sorting logic
│   ├── sla-timer.ts                      ← SLA countdown hooks
│   └── achievements.ts                   ← Achievement definitions
├── components/
│   ├── ui/                               ← shadcn/ui (exists)
│   └── game/
│       ├── game-provider.tsx             ← Providers wrapper
│       ├── landing-screen.tsx            ← Landing page
│       ├── lobby-screen.tsx              ← Multiplayer lobby
│       ├── game-screen.tsx               ← Main game layout
│       ├── game-header.tsx               ← Top bar
│       ├── ticket-queue.tsx              ← Left panel
│       ├── ticket-card.tsx               ← Compact ticket
│       ├── active-ticket-panel.tsx       ← Center panel
│       ├── ticket-detail.tsx             ← Full ticket view
│       ├── client-info.tsx               ← Client avatar + mood
│       ├── action-toolbar.tsx            ← Resolve/escalate buttons
│       ├── chat-panel.tsx                ← AI client chat
│       ├── message-input.tsx             ← Chat input
│       ├── quick-replies.tsx             ← Suggested responses
│       ├── side-panel.tsx                ← Right panel container
│       ├── knowledge-base-panel.tsx      ← KB search + view
│       ├── team-chat-panel.tsx           ← COOP team chat
│       ├── stats-panel.tsx               ← Live statistics
│       ├── resolution-modal.tsx          ← Resolve form
│       ├── escalation-modal.tsx          ← Escalation form
│       ├── notification-feed.tsx         ← Toast notifications
│       ├── results-screen.tsx            ← Post-game results
│       ├── sla-indicator.tsx             ← SLA countdown
│       ├── satisfaction-meter.tsx        ← Satisfaction bar
│       ├── score-display.tsx             ← Animated score
│       ├── achievement-toast.tsx         ← Unlock notification
│       ├── onboarding-tutorial.tsx       ← Step-by-step overlay
│       └── confetti.tsx                  ← Celebration effect
└── hooks/
    ├── use-mobile.ts                     ← Mobile detection (exists)
    └── use-toast.ts                      ← Toast hook (exists)

mini-services/
└── service-desk-socket/
    ├── package.json                      ← socket.io, uuid
    ├── server.ts                         ← Socket.io server
    ├── rooms.ts                          ← In-memory room state
    └── events.ts                         ← Shared event types

prisma/
├── schema.prisma                         ← Full DB schema
├── seed.ts                               ← KB articles + mission templates
└── migrations/                           ← Auto-generated
```

---

## Implementation Order & Dependencies

```
Phase 1 (DB Schema)
  └─→ Phase 2 (API Routes) ── depends on Phase 1
       └─→ Phase 3 (Socket.io) ── depends on Phase 2 for DB operations
            └─→ Phase 4 (Core UI) ── depends on Phase 2 API contracts
                 └─→ Phase 5 (Game Logic) ── depends on Phase 4 components
                      └─→ Phase 6 (Polish) ── depends on Phase 5

Note: Phase 3 and Phase 4 can proceed in parallel once Phase 2 is complete.
Phase 4 can start with mocked API responses while Phase 2 is still in progress.
```

### Estimated Effort per Phase

| Phase | Files | Effort |
|---|---|---|
| Phase 1: Database | 5 | 2-3 hours |
| Phase 2: Backend APIs | 16 | 4-6 hours |
| Phase 3: Multiplayer | 5 | 2-3 hours |
| Phase 4: Core UI | 28 | 6-8 hours |
| Phase 5: Game Logic | 11 | 3-4 hours |
| Phase 6: Polish | 8 | 3-4 hours |
| **Total** | **73 files** | **20-28 hours** |

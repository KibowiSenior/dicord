# CTF UNKNOW — Discord-style Voice & Chat App

Full Discord-like real-time voice + text chat app with auth, user profiles, server management, and invite system.

## Quick Start (Local)

```bash
bash start.sh
```

Or manually:
```bash
npm install -g pnpm    # once
pnpm install
PORT=8080 pnpm --filter @workspace/api-server run dev &
BASE_PATH=/ pnpm --filter @workspace/ctf-unknown run dev
```

- Frontend: http://localhost:22510
- API/WebSocket: http://localhost:8080
- Database: `./database/data.json` (auto-created, JSON file, no setup needed)

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **Frontend**: React + Vite + Tailwind CSS v4 (Discord exact dark theme)
- **Backend**: Express 5 + WebSockets (`ws`)
- **Database**: Local JSON file (`database/data.json`) — no PostgreSQL, no external DB
- **Real-time**: WebRTC mesh for voice, WebSocket for chat/signaling/presence
- **Auth**: PBKDF2 password hashing, session tokens in localStorage (7-day expiry)
- **TypeScript**: 5.9

## Structure

```
├── artifacts/
│   ├── api-server/        # Express API + WebSocket server
│   │   └── src/
│   │       ├── lib/
│   │       │   ├── jsonDb.ts      # JSON file database with full schema
│   │       │   └── voiceRoom.ts   # Multi-channel WebRTC signaling
│   │       ├── routes/
│   │       │   ├── auth.ts        # register, login, logout, /me, profile
│   │       │   ├── channels.ts    # channel CRUD + message history
│   │       │   ├── server.ts      # server info, members
│   │       │   └── invites.ts     # invite creation, listing, deletion
│   │       └── middlewares/
│   │           ├── requireAuth.ts
│   │           ├── requireAdmin.ts
│   │           └── requireOwner.ts
│   └── ctf-unknown/       # React frontend (Discord UI)
│       └── src/
│           ├── pages/
│           │   ├── app.tsx        # Main layout (auth-gated Discord layout)
│           │   └── auth-page.tsx  # Login / Register page
│           ├── components/
│           │   ├── server-sidebar.tsx    # Channel list + user panel
│           │   ├── text-channel.tsx      # Text channel + chat
│           │   ├── voice-channel.tsx     # Voice channel + participant grid
│           │   ├── profile-modal.tsx     # Edit display name / bio / avatar color
│           │   └── server-settings.tsx   # Channels, invites, members management
│           └── hooks/
│               ├── use-auth.tsx          # Auth context + provider
│               ├── use-ws-connection.ts  # WebSocket lifecycle + auth
│               └── use-voice-room.ts     # Multi-channel WebRTC state machine
├── database/
│   └── data.json          # Local JSON database (users, sessions, channels, messages, invites)
├── start.sh               # One-command local startup
└── pnpm-workspace.yaml
```

## Features

- **Auth system**: Register / Login / Logout, PBKDF2 hashed passwords, session tokens
- **Roles**: First user to register becomes server owner; subsequent users are members
- **Invite system**: Owner/admin can create invite codes with optional max-use limits
- **Text channels**: Multiple text channels, real-time chat via WebSocket, message history
- **Voice channels**: Multiple voice channels, WebRTC mesh, mute/deafen controls
- **Profile editing**: Display name, bio, avatar color picker
- **Server settings**: Create/delete channels, manage invites, view members
- **Discord exact UI**: #313338 main, #2B2D31 sidebar, #1E1F22 channel list, #5865F2 blurple

## Database Schema (`data.json`)

```json
{
  "server": { "name", "description", "ownerId" },
  "users": [{ "id", "username", "displayName", "passwordHash", "passwordSalt", "avatarColor", "bio", "role", "createdAt" }],
  "sessions": [{ "token", "userId", "expiresAt" }],
  "channels": [{ "id", "name", "type (text|voice)", "position", "createdAt" }],
  "messages": { "<channelId>": [{ "id", "channelId", "userId", "displayName", "avatarColor", "text", "ts" }] },
  "invites": [{ "code", "createdBy", "createdAt", "maxUses", "uses", "expiresAt" }]
}
```

## API Routes

```
POST   /api/auth/register          Register (first user = owner)
POST   /api/auth/login             Login → session token
POST   /api/auth/logout            Invalidate session
GET    /api/auth/me                Current user info
PATCH  /api/auth/profile           Update display name / bio / avatar color

GET    /api/channels               List all channels
POST   /api/channels               Create channel (admin+)
DELETE /api/channels/:id           Delete channel (admin+)
GET    /api/channels/:id/messages  Get message history

GET    /api/server                 Server info
GET    /api/server/members         Member list

GET    /api/invites                List invites (admin+)
POST   /api/invites                Create invite (admin+)
DELETE /api/invites/:code          Delete invite (admin+)
POST   /api/invites/join           Join via invite code
```

## WebSocket Protocol

```
Client → { type: "join", token }
Server → { type: "joined", connId }
Client → { type: "voice-join", channelId }
Client → { type: "voice-leave" }
Client → { type: "chat", channelId, text }
Client → { type: "offer"|"answer"|"ice", to, ... }
Server → { type: "peer-joined"|"peer-left", connId, displayName }
Server → { type: "chat", ... }
Server → { type: "offer"|"answer"|"ice", from, ... }
```

## Key Scripts

```bash
pnpm --filter @workspace/api-server run dev     # Start API server
pnpm --filter @workspace/ctf-unknown run dev    # Start frontend
pnpm run build                                  # Build everything
pnpm run typecheck                              # Type-check all packages
```

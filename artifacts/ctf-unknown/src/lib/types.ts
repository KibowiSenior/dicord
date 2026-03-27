export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarUrl?: string;
  bio: string;
  createdAt: number;
}

export interface Server {
  id: string;
  name: string;
  iconColor: string;
  iconUrl?: string;
  ownerId: string;
  createdAt: number;
}

export interface Channel {
  id: string;
  serverId: string;
  name: string;
  type: "text" | "voice";
  topic: string;
  position: number;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  serverId: string;
  channelId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  text: string;
  ts: number;
}

export interface VoicePeer {
  connId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  muted: boolean;
  ping?: number;
}

export interface Invite {
  code: string;
  serverId: string;
  createdBy: string;
  createdByName: string;
  uses: number;
  maxUses?: number;
  expiresAt?: number;
  createdAt: number;
}

export interface InvitePreview {
  code: string;
  serverId: string;
  serverName: string;
  serverIconColor: string;
  memberCount: number;
  createdByName: string;
  uses: number;
  maxUses?: number;
  expiresAt?: number;
}

export interface Member {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  bio: string;
  role: "owner" | "admin" | "member";
  createdAt: number;
}

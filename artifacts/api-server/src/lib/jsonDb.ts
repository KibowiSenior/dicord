import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { randomBytes, pbkdf2Sync } from "crypto";
import path from "path";

export interface DbUser {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  passwordSalt: string;
  avatarColor: string;
  avatarUrl?: string;
  bio: string;
  createdAt: number;
}

export interface DbSession {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

export interface DbServer {
  id: string;
  name: string;
  iconColor: string;
  iconUrl?: string;
  ownerId: string;
  createdAt: number;
}

export interface DbMembership {
  userId: string;
  serverId: string;
  role: "owner" | "admin" | "member";
  joinedAt: number;
}

export interface DbChannel {
  id: string;
  serverId: string;
  name: string;
  type: "text" | "voice";
  topic: string;
  position: number;
  createdAt: number;
}

export interface DbMessage {
  id: string;
  serverId: string;
  channelId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  text: string;
  ts: number;
}

export interface DbInvite {
  code: string;
  serverId: string;
  createdBy: string;
  uses: number;
  maxUses?: number;
  expiresAt?: number;
  createdAt: number;
}

interface LegacyDbServer {
  name: string;
  ownerId: string | null;
}

interface DbData {
  users: DbUser[];
  sessions: DbSession[];
  servers: DbServer[];
  memberships: DbMembership[];
  channels: DbChannel[];
  messages: Record<string, DbMessage[]>;
  invites: DbInvite[];
}

const SERVER_ICON_COLORS = [
  "#5865F2", "#57F287", "#FEE75C", "#EB459E",
  "#ED4245", "#1ABC9C", "#E67E22", "#9B59B6",
];

function getDbPath(): string {
  if (process.env["DATABASE_PATH"]) return process.env["DATABASE_PATH"];
  return path.resolve(__dirname, "../../../database/data.json");
}

function migrateData(raw: Record<string, unknown>): DbData {
  const legacyServer = raw["server"] as LegacyDbServer | undefined;
  const rawServers = (raw["servers"] as DbServer[] | undefined) ?? [];
  const rawUsers = (raw["users"] as DbUser[] | undefined) ?? [];
  const rawSessions = (raw["sessions"] as DbSession[] | undefined) ?? [];
  const rawMemberships = (raw["memberships"] as DbMembership[] | undefined) ?? [];
  const rawInvites = (raw["invites"] as (DbInvite & { serverId?: string })[] | undefined) ?? [];

  let servers = rawServers;
  let memberships = rawMemberships;

  if (servers.length === 0 && legacyServer && rawUsers.length > 0) {
    const ownerId = legacyServer.ownerId ?? rawUsers[0]?.id ?? genId();
    const legacyServerId = "srv_legacy";
    servers = [{
      id: legacyServerId,
      name: legacyServer.name ?? "CTF UNKNOW",
      iconColor: "#5865F2",
      ownerId,
      createdAt: Date.now(),
    }];
    memberships = rawUsers.map((u) => ({
      userId: u.id,
      serverId: legacyServerId,
      role: (u.id === ownerId ? "owner" : "member") as "owner" | "admin" | "member",
      joinedAt: u.createdAt,
    }));
  }

  const legacyServerId = servers[0]?.id ?? "srv_legacy";

  const rawChannelsAny = (raw["channels"] as Array<DbChannel & { serverId?: string }> | undefined) ?? [];
  const channels: DbChannel[] = rawChannelsAny.map((c) => ({
    ...c,
    serverId: c.serverId ?? legacyServerId,
  }));

  if (channels.length === 0 && servers.length > 0) {
    const now = Date.now();
    const defaultChans: DbChannel[] = [
      { id: "ch_general", serverId: legacyServerId, name: "general", type: "text", topic: "General chat", position: 0, createdAt: now },
      { id: "ch_off-topic", serverId: legacyServerId, name: "off-topic", type: "text", topic: "Anything goes", position: 1, createdAt: now },
      { id: "ch_rules", serverId: legacyServerId, name: "rules", type: "text", topic: "Server rules", position: 2, createdAt: now },
      { id: "ch_voice_general", serverId: legacyServerId, name: "General", type: "voice", topic: "", position: 3, createdAt: now },
      { id: "ch_voice_team", serverId: legacyServerId, name: "Team", type: "voice", topic: "", position: 4, createdAt: now },
    ];
    channels.push(...defaultChans);
  }

  let messages: Record<string, DbMessage[]> = {};
  const rawMessages = raw["messages"];
  if (Array.isArray(rawMessages)) {
    for (const m of rawMessages as Array<DbMessage & { serverId?: string }>) {
      const sid = m.serverId ?? legacyServerId;
      if (!messages[m.channelId]) messages[m.channelId] = [];
      messages[m.channelId].push({ ...m, serverId: sid });
    }
  } else if (rawMessages && typeof rawMessages === "object") {
    const map = rawMessages as Record<string, DbMessage[]>;
    for (const [channelId, msgs] of Object.entries(map)) {
      messages[channelId] = (msgs as Array<DbMessage & { serverId?: string }>).map((m) => ({
        ...m,
        serverId: m.serverId ?? legacyServerId,
      }));
    }
  }

  const invites: DbInvite[] = rawInvites.map((i) => ({
    ...i,
    serverId: i.serverId ?? legacyServerId,
  }));

  return { users: rawUsers, sessions: rawSessions, servers, memberships, channels, messages, invites };
}

function readDb(): DbData {
  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  if (!existsSync(dbPath)) {
    const initial: DbData = { users: [], sessions: [], servers: [], memberships: [], channels: [], messages: {}, invites: [] };
    writeFileSync(dbPath, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
  try {
    const raw = JSON.parse(readFileSync(dbPath, "utf-8")) as Record<string, unknown>;
    return migrateData(raw);
  } catch {
    return { users: [], sessions: [], servers: [], memberships: [], channels: [], messages: {}, invites: [] };
  }
}

function writeDb(data: DbData): void {
  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf-8");
}

function genId(): string {
  return randomBytes(8).toString("hex");
}

function genServerId(): string {
  return "srv_" + randomBytes(6).toString("hex");
}

function genChannelId(): string {
  return "ch_" + randomBytes(6).toString("hex");
}

export function hashPassword(password: string, salt: string): string {
  return pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
}

export function generateSalt(): string {
  return randomBytes(32).toString("hex");
}

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

export const AVATAR_COLORS = [
  "#5865F2", "#57F287", "#FEE75C", "#EB459E",
  "#ED4245", "#1ABC9C", "#E67E22", "#9B59B6",
  "#3498DB", "#E91E63", "#00BCD4", "#FF5722",
];

export function randomAvatarColor(): string {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export function randomIconColor(): string {
  return SERVER_ICON_COLORS[Math.floor(Math.random() * SERVER_ICON_COLORS.length)];
}

export function findUserByUsername(username: string): DbUser | undefined {
  return readDb().users.find((u) => u.username === username.toLowerCase());
}

export function findUserById(id: string): DbUser | undefined {
  return readDb().users.find((u) => u.id === id);
}

export function getUserCount(): number {
  return readDb().users.length;
}

export function createUser(params: { username: string; displayName: string; password: string }): DbUser {
  const data = readDb();
  const salt = generateSalt();
  const hash = hashPassword(params.password, salt);
  const user: DbUser = {
    id: genId(),
    username: params.username.toLowerCase().trim(),
    displayName: params.displayName.trim(),
    passwordHash: hash,
    passwordSalt: salt,
    avatarColor: randomAvatarColor(),
    bio: "",
    createdAt: Date.now(),
  };
  data.users.push(user);
  writeDb(data);
  return user;
}

export function updateUser(id: string, patch: Partial<Pick<DbUser, "displayName" | "bio" | "avatarColor" | "avatarUrl">>): DbUser | null {
  const data = readDb();
  const idx = data.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  data.users[idx] = { ...data.users[idx], ...patch };
  writeDb(data);
  return data.users[idx];
}

export function createSession(userId: string): DbSession {
  const data = readDb();
  const session: DbSession = {
    token: generateToken(),
    userId,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL,
  };
  data.sessions.push(session);
  data.sessions = data.sessions.filter((s) => s.expiresAt > Date.now());
  writeDb(data);
  return session;
}

export function findSession(token: string): DbSession | undefined {
  const data = readDb();
  return data.sessions.find((s) => s.token === token && s.expiresAt > Date.now());
}

export function deleteSession(token: string): void {
  const data = readDb();
  data.sessions = data.sessions.filter((s) => s.token !== token);
  writeDb(data);
}

export function getUsers(): DbUser[] {
  return readDb().users;
}

export function createServer(params: { name: string; ownerId: string }): DbServer {
  const data = readDb();
  const server: DbServer = {
    id: genServerId(),
    name: params.name.trim().slice(0, 100),
    iconColor: randomIconColor(),
    ownerId: params.ownerId,
    createdAt: Date.now(),
  };
  data.servers.push(server);
  data.memberships.push({ userId: params.ownerId, serverId: server.id, role: "owner", joinedAt: Date.now() });
  const now = Date.now();
  const defaultChans: DbChannel[] = [
    { id: genChannelId(), serverId: server.id, name: "general", type: "text", topic: "General chat", position: 0, createdAt: now },
    { id: genChannelId(), serverId: server.id, name: "off-topic", type: "text", topic: "Anything goes", position: 1, createdAt: now },
    { id: genChannelId(), serverId: server.id, name: "General", type: "voice", topic: "", position: 2, createdAt: now },
  ];
  data.channels.push(...defaultChans);
  writeDb(data);
  return server;
}

export function findServerById(id: string): DbServer | undefined {
  return readDb().servers.find((s) => s.id === id);
}

export function updateServer(id: string, patch: Partial<Pick<DbServer, "name" | "iconColor" | "iconUrl">>): DbServer | null {
  const data = readDb();
  const idx = data.servers.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  data.servers[idx] = { ...data.servers[idx], ...patch };
  writeDb(data);
  return data.servers[idx];
}

export function deleteServer(id: string): void {
  const data = readDb();
  data.servers = data.servers.filter((s) => s.id !== id);
  data.memberships = data.memberships.filter((m) => m.serverId !== id);
  data.channels = data.channels.filter((c) => c.serverId !== id);
  data.invites = data.invites.filter((i) => i.serverId !== id);
  const serverChannelIds = Object.entries(data.messages)
    .filter(([channelId]) => {
      const ch = readDb().channels.find((c) => c.id === channelId);
      return ch?.serverId === id;
    })
    .map(([channelId]) => channelId);
  for (const cid of serverChannelIds) delete data.messages[cid];
  writeDb(data);
}

export function getUserServers(userId: string): DbServer[] {
  const data = readDb();
  const serverIds = data.memberships.filter((m) => m.userId === userId).map((m) => m.serverId);
  return data.servers.filter((s) => serverIds.includes(s.id));
}

export function getMembership(userId: string, serverId: string): DbMembership | undefined {
  return readDb().memberships.find((m) => m.userId === userId && m.serverId === serverId);
}

export function addMembership(userId: string, serverId: string, role: DbMembership["role"] = "member"): DbMembership {
  const data = readDb();
  const existing = data.memberships.find((m) => m.userId === userId && m.serverId === serverId);
  if (existing) return existing;
  const membership: DbMembership = { userId, serverId, role, joinedAt: Date.now() };
  data.memberships.push(membership);
  writeDb(data);
  return membership;
}

export function removeMembership(userId: string, serverId: string): void {
  const data = readDb();
  data.memberships = data.memberships.filter((m) => !(m.userId === userId && m.serverId === serverId));
  writeDb(data);
}

export function getServerMembers(serverId: string): Array<DbUser & { role: DbMembership["role"] }> {
  const data = readDb();
  const memberships = data.memberships.filter((m) => m.serverId === serverId);
  return memberships.map((m) => {
    const user = data.users.find((u) => u.id === m.userId);
    if (!user) return null;
    return { ...user, role: m.role };
  }).filter(Boolean) as Array<DbUser & { role: DbMembership["role"] }>;
}

export function updateMembership(userId: string, serverId: string, role: DbMembership["role"]): void {
  const data = readDb();
  const idx = data.memberships.findIndex((m) => m.userId === userId && m.serverId === serverId);
  if (idx !== -1) {
    data.memberships[idx].role = role;
    writeDb(data);
  }
}

export function getServerChannels(serverId: string): DbChannel[] {
  return readDb().channels.filter((c) => c.serverId === serverId).sort((a, b) => a.position - b.position);
}

export function findChannelById(id: string): DbChannel | undefined {
  return readDb().channels.find((c) => c.id === id);
}

export function createChannel(params: { serverId: string; name: string; type: "text" | "voice"; topic?: string }): DbChannel {
  const data = readDb();
  const serverChans = data.channels.filter((c) => c.serverId === params.serverId);
  const maxPos = serverChans.reduce((m, c) => Math.max(m, c.position), -1);
  const channel: DbChannel = {
    id: genChannelId(),
    serverId: params.serverId,
    name: params.name.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 32),
    type: params.type,
    topic: params.topic ?? "",
    position: maxPos + 1,
    createdAt: Date.now(),
  };
  data.channels.push(channel);
  writeDb(data);
  return channel;
}

export function deleteChannel(id: string): boolean {
  const data = readDb();
  const before = data.channels.length;
  data.channels = data.channels.filter((c) => c.id !== id);
  delete data.messages[id];
  writeDb(data);
  return data.channels.length < before;
}

export function getChannelMessages(channelId: string, limit = 50): DbMessage[] {
  const data = readDb();
  const msgs = data.messages[channelId] ?? [];
  return msgs.slice(-limit);
}

export function addMessage(msg: Omit<DbMessage, "id">): DbMessage {
  const data = readDb();
  const full: DbMessage = { id: genId(), ...msg };
  if (!data.messages[msg.channelId]) data.messages[msg.channelId] = [];
  data.messages[msg.channelId].push(full);
  if (data.messages[msg.channelId].length > 500) {
    data.messages[msg.channelId] = data.messages[msg.channelId].slice(-500);
  }
  writeDb(data);
  return full;
}

export function createInvite(params: { serverId: string; createdBy: string; maxUses?: number; expiresIn?: number }): DbInvite {
  const data = readDb();
  const invite: DbInvite = {
    code: randomBytes(4).toString("hex").toUpperCase(),
    serverId: params.serverId,
    createdBy: params.createdBy,
    uses: 0,
    maxUses: params.maxUses,
    expiresAt: params.expiresIn ? Date.now() + params.expiresIn : undefined,
    createdAt: Date.now(),
  };
  data.invites.push(invite);
  writeDb(data);
  return invite;
}

export function findInvite(code: string): DbInvite | undefined {
  return readDb().invites.find(
    (i) => i.code === code.toUpperCase() &&
    (!i.maxUses || i.uses < i.maxUses) &&
    (!i.expiresAt || i.expiresAt > Date.now())
  );
}

export function useInvite(code: string): void {
  const data = readDb();
  const idx = data.invites.findIndex((i) => i.code === code.toUpperCase());
  if (idx !== -1) data.invites[idx].uses++;
  writeDb(data);
}

export function getServerInvites(serverId: string): DbInvite[] {
  return readDb().invites.filter((i) => i.serverId === serverId);
}

export function getMutualServers(userId1: string, userId2: string): DbServer[] {
  const data = readDb();
  const ids1 = new Set(data.memberships.filter((m) => m.userId === userId1).map((m) => m.serverId));
  const ids2 = new Set(data.memberships.filter((m) => m.userId === userId2).map((m) => m.serverId));
  const mutual = [...ids1].filter((id) => ids2.has(id));
  return data.servers.filter((s) => mutual.includes(s.id));
}

export function deleteInvite(code: string): void {
  const data = readDb();
  data.invites = data.invites.filter((i) => i.code !== code.toUpperCase());
  writeDb(data);
}

import { WebSocket, WebSocketServer } from "ws";
import type { IncomingMessage } from "http";
import { logger } from "./logger";
import { addMessage, findSession, findUserById } from "./jsonDb";

interface ConnectedUser {
  connId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  ws: WebSocket;
  voiceChannelId: string | null;
  lastPing: number;
  ping: number;
  muted: boolean;
}

const connections = new Map<string, ConnectedUser>();

function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function getVoiceUsersInChannel(channelId: string) {
  return Array.from(connections.values())
    .filter((u) => u.voiceChannelId === channelId)
    .map((u) => ({
      connId: u.connId,
      userId: u.userId,
      displayName: u.displayName,
      avatarColor: u.avatarColor,
      muted: u.muted,
      ping: u.ping,
      joinedAt: u.lastPing,
    }));
}

function broadcastVoiceUsers(channelId: string) {
  const users = getVoiceUsersInChannel(channelId);
  const msg = JSON.stringify({ type: "voice-users", channelId, users });
  connections.forEach((u) => {
    if (u.ws.readyState === WebSocket.OPEN) {
      u.ws.send(msg);
    }
  });
}

export function getVoiceUsers() {
  return Array.from(connections.values())
    .filter((u) => u.voiceChannelId !== null)
    .map((u) => ({
      connId: u.connId,
      userId: u.userId,
      displayName: u.displayName,
      avatarColor: u.avatarColor,
      voiceChannelId: u.voiceChannelId,
      muted: u.muted,
      ping: u.ping,
    }));
}

export function setupVoiceRoom(wss: WebSocketServer) {
  setInterval(() => {
    const now = Date.now();
    connections.forEach((user) => {
      if (user.ws.readyState === WebSocket.OPEN) {
        user.lastPing = now;
        user.ws.send(JSON.stringify({ type: "ping", ts: now }));
      }
    });
  }, 5000);

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const connId = generateId();
    logger.info({ connId, ip: req.socket.remoteAddress }, "WebSocket connected");

    ws.on("message", async (raw) => {
      let msg: Record<string, unknown>;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      const type = msg.type as string;

      if (type === "join") {
        const token = String(msg.token || "");
        const session = findSession(token);
        if (!session) {
          ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
          ws.close();
          return;
        }
        const user = findUserById(session.userId);
        if (!user) {
          ws.send(JSON.stringify({ type: "error", message: "User not found" }));
          ws.close();
          return;
        }
        const conn: ConnectedUser = {
          connId,
          userId: user.id,
          displayName: user.displayName,
          avatarColor: user.avatarColor,
          ws,
          voiceChannelId: null,
          lastPing: Date.now(),
          ping: 0,
          muted: false,
        };
        connections.set(connId, conn);
        logger.info({ connId, userId: user.id, displayName: user.displayName }, "User authenticated via WS");
        ws.send(JSON.stringify({ type: "joined", connId, userId: user.id }));
        return;
      }

      const conn = connections.get(connId);
      if (!conn) return;

      if (type === "pong") {
        const ts = msg.ts as number;
        conn.ping = Math.max(0, Date.now() - ts);
        if (conn.voiceChannelId) broadcastVoiceUsers(conn.voiceChannelId);
        return;
      }

      if (type === "voice-join") {
        const channelId = String(msg.channelId || "");
        if (!channelId) return;

        const prevChannel = conn.voiceChannelId;
        if (prevChannel && prevChannel !== channelId) {
          conn.voiceChannelId = null;
          broadcastVoiceUsers(prevChannel);
          const peers = Array.from(connections.values()).filter(
            (u) => u.connId !== connId && u.voiceChannelId === prevChannel
          );
          peers.forEach((p) => {
            p.ws.send(JSON.stringify({ type: "voice-user-left", connId, channelId: prevChannel }));
          });
        }

        conn.voiceChannelId = channelId;
        conn.muted = false;

        const existingPeers = Array.from(connections.values()).filter(
          (u) => u.connId !== connId && u.voiceChannelId === channelId
        );

        ws.send(JSON.stringify({
          type: "voice-joined",
          channelId,
          connId,
          existingPeers: existingPeers.map((u) => ({
            connId: u.connId,
            userId: u.userId,
            displayName: u.displayName,
            avatarColor: u.avatarColor,
            muted: u.muted,
          })),
        }));

        existingPeers.forEach((p) => {
          p.ws.send(JSON.stringify({
            type: "voice-user-joined",
            channelId,
            peer: { connId, userId: conn.userId, displayName: conn.displayName, avatarColor: conn.avatarColor, muted: false },
          }));
        });

        broadcastVoiceUsers(channelId);
        logger.info({ connId, userId: conn.userId, channelId }, "User joined voice channel");
        return;
      }

      if (type === "voice-leave") {
        handleVoiceLeave(conn);
        return;
      }

      if (type === "mute-toggle") {
        conn.muted = !conn.muted;
        if (conn.voiceChannelId) broadcastVoiceUsers(conn.voiceChannelId);
        return;
      }

      if (type === "chat") {
        const channelId = String(msg.channelId || "");
        const serverId = String(msg.serverId || "");
        const text = String(msg.text || "").slice(0, 2000).trim();
        if (!channelId || !text || !serverId) return;

        const stored = addMessage({
          serverId,
          channelId,
          userId: conn.userId,
          displayName: conn.displayName,
          avatarColor: conn.avatarColor,
          text,
          ts: Date.now(),
        });

        const chatMsg = JSON.stringify({
          type: "chat",
          message: stored,
        });

        connections.forEach((u) => {
          if (u.connId !== connId && u.ws.readyState === WebSocket.OPEN) {
            u.ws.send(chatMsg);
          }
        });
        return;
      }

      if (type === "offer" || type === "answer" || type === "ice-candidate") {
        const toConnId = msg.to as string;
        const target = connections.get(toConnId);
        if (target?.ws.readyState === WebSocket.OPEN) {
          target.ws.send(JSON.stringify({ ...msg, from: connId }));
        }
        return;
      }
    });

    ws.on("close", () => {
      const conn = connections.get(connId);
      if (conn) {
        handleVoiceLeave(conn);
        connections.delete(connId);
        logger.info({ connId, userId: conn.userId }, "WebSocket disconnected");
      }
    });

    ws.on("error", (err) => {
      logger.error({ connId, err }, "WebSocket error");
      const conn = connections.get(connId);
      if (conn) { handleVoiceLeave(conn); connections.delete(connId); }
    });
  });
}

function handleVoiceLeave(conn: ConnectedUser) {
  const channelId = conn.voiceChannelId;
  if (!channelId) return;
  conn.voiceChannelId = null;

  const peers = Array.from(connections.values()).filter(
    (u) => u.connId !== conn.connId && u.voiceChannelId === channelId
  );
  peers.forEach((p) => {
    p.ws.send(JSON.stringify({ type: "voice-user-left", connId: conn.connId, channelId }));
  });
  broadcastVoiceUsers(channelId);
  logger.info({ connId: conn.connId, userId: conn.userId, channelId }, "User left voice channel");
}

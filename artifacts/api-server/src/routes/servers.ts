import { Router } from "express";
import {
  createServer,
  findServerById,
  updateServer,
  deleteServer,
  getUserServers,
  getMembership,
  getServerMembers,
  getServerChannels,
  createChannel,
  deleteChannel,
  findChannelById,
  getChannelMessages,
  getServerInvites,
  createInvite,
  deleteInvite,
  findInvite,
  useInvite,
  addMembership,
  findUserById,
  updateMembership,
  removeMembership,
} from "../lib/jsonDb";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

function isServerAdmin(userId: string, serverId: string): boolean {
  const m = getMembership(userId, serverId);
  return m?.role === "owner" || m?.role === "admin";
}

function isServerOwner(userId: string, serverId: string): boolean {
  const m = getMembership(userId, serverId);
  return m?.role === "owner";
}

router.get("/servers", requireAuth, (req, res) => {
  const servers = getUserServers(req.user!.id);
  res.json({ servers });
});

router.post("/servers", requireAuth, (req, res) => {
  const { name } = req.body as { name?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: "Server name is required" });
    return;
  }
  const server = createServer({ name, ownerId: req.user!.id });
  res.status(201).json({ server });
});

router.get("/servers/:serverId", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  const membership = getMembership(req.user!.id, serverId);
  if (!membership) {
    res.status(403).json({ error: "Not a member of this server" });
    return;
  }
  const server = findServerById(serverId);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  res.json({ server });
});

router.patch("/servers/:serverId", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!isServerOwner(req.user!.id, serverId)) {
    res.status(403).json({ error: "Only the server owner can update settings" });
    return;
  }
  const { name, iconColor, iconUrl } = req.body as { name?: string; iconColor?: string; iconUrl?: string };
  const patch: Partial<{ name: string; iconColor: string; iconUrl: string }> = {};
  if (name) patch.name = name.trim().slice(0, 100);
  if (iconColor && /^#[0-9a-fA-F]{6}$/.test(iconColor)) patch.iconColor = iconColor;
  if (iconUrl !== undefined) {
    if (iconUrl === "" || /^data:image\/(jpeg|png|gif|webp);base64,/.test(iconUrl)) {
      patch.iconUrl = iconUrl || undefined;
    }
  }
  const updated = updateServer(serverId, patch);
  if (!updated) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  res.json({ server: updated });
});

router.delete("/servers/:serverId", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!isServerOwner(req.user!.id, serverId)) {
    res.status(403).json({ error: "Only the server owner can delete this server" });
    return;
  }
  deleteServer(serverId);
  res.json({ ok: true });
});

router.post("/servers/:serverId/leave", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  const membership = getMembership(req.user!.id, serverId);
  if (!membership) {
    res.status(404).json({ error: "Not a member of this server" });
    return;
  }
  if (membership.role === "owner") {
    res.status(400).json({ error: "Server owner cannot leave. Delete the server instead." });
    return;
  }
  removeMembership(req.user!.id, serverId);
  res.json({ ok: true });
});

router.get("/servers/:serverId/members", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!getMembership(req.user!.id, serverId)) {
    res.status(403).json({ error: "Not a member of this server" });
    return;
  }
  const members = getServerMembers(serverId).map(({ passwordHash, passwordSalt, ...rest }) => {
    void passwordHash; void passwordSalt;
    return rest;
  });
  res.json({ members });
});

router.patch("/servers/:serverId/members/:userId", requireAuth, (req, res) => {
  const { serverId, userId } = req.params as { serverId: string; userId: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { role } = req.body as { role?: string };
  if (!role || !["admin", "member"].includes(role)) {
    res.status(400).json({ error: "role must be 'admin' or 'member'" });
    return;
  }
  if (!getMembership(userId, serverId)) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  const targetMembership = getMembership(userId, serverId);
  if (targetMembership?.role === "owner") {
    res.status(400).json({ error: "Cannot change owner role" });
    return;
  }
  updateMembership(userId, serverId, role as "admin" | "member");
  res.json({ ok: true });
});

router.get("/servers/:serverId/channels", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!getMembership(req.user!.id, serverId)) {
    res.status(403).json({ error: "Not a member of this server" });
    return;
  }
  const channels = getServerChannels(serverId);
  res.json({ channels });
});

router.post("/servers/:serverId/channels", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { name, type, topic } = req.body as Record<string, string>;
  if (!name || !type) {
    res.status(400).json({ error: "name and type are required" });
    return;
  }
  if (type !== "text" && type !== "voice") {
    res.status(400).json({ error: "type must be 'text' or 'voice'" });
    return;
  }
  const channel = createChannel({ serverId, name, type: type as "text" | "voice", topic });
  res.status(201).json({ channel });
});

router.delete("/servers/:serverId/channels/:channelId", requireAuth, (req, res) => {
  const { serverId, channelId } = req.params as { serverId: string; channelId: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const channel = findChannelById(channelId);
  if (!channel || channel.serverId !== serverId) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  deleteChannel(channelId);
  res.json({ ok: true });
});

router.get("/servers/:serverId/channels/:channelId/messages", requireAuth, (req, res) => {
  const { serverId, channelId } = req.params as { serverId: string; channelId: string };
  if (!getMembership(req.user!.id, serverId)) {
    res.status(403).json({ error: "Not a member of this server" });
    return;
  }
  const channel = findChannelById(channelId);
  if (!channel || channel.serverId !== serverId) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  const limit = Math.min(100, parseInt(String(req.query.limit ?? "50"), 10) || 50);
  const messages = getChannelMessages(channelId, limit);
  res.json({ messages });
});

router.get("/servers/:serverId/invites", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const invites = getServerInvites(serverId).map((inv) => {
    const creator = findUserById(inv.createdBy);
    return { ...inv, createdByName: creator?.displayName ?? "Unknown" };
  });
  res.json({ invites });
});

router.post("/servers/:serverId/invites", requireAuth, (req, res) => {
  const { serverId } = req.params as { serverId: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (!findServerById(serverId)) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  const { maxUses, expiresIn } = req.body as { maxUses?: number; expiresIn?: number };
  const invite = createInvite({
    serverId,
    createdBy: req.user!.id,
    maxUses: maxUses ? Number(maxUses) : undefined,
    expiresIn: expiresIn ? Number(expiresIn) : undefined,
  });
  res.status(201).json({ invite });
});

router.delete("/servers/:serverId/invites/:code", requireAuth, (req, res) => {
  const { serverId, code } = req.params as { serverId: string; code: string };
  if (!isServerAdmin(req.user!.id, serverId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  deleteInvite(code);
  res.json({ ok: true });
});

router.get("/invite/:code", (req, res) => {
  const { code } = req.params as { code: string };
  const invite = findInvite(code);
  if (!invite) {
    res.status(404).json({ error: "Invite not found or expired" });
    return;
  }
  const server = findServerById(invite.serverId);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  const creator = findUserById(invite.createdBy);
  const memberCount = getServerMembers(invite.serverId).length;
  res.json({
    invite: {
      code: invite.code,
      serverId: invite.serverId,
      serverName: server.name,
      serverIconColor: server.iconColor,
      memberCount,
      createdByName: creator?.displayName ?? "Unknown",
      uses: invite.uses,
      maxUses: invite.maxUses,
      expiresAt: invite.expiresAt,
    },
  });
});

router.post("/invite/:code/join", requireAuth, (req, res) => {
  const { code } = req.params as { code: string };
  const invite = findInvite(code);
  if (!invite) {
    res.status(404).json({ error: "Invite not found or expired" });
    return;
  }
  const server = findServerById(invite.serverId);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  const existing = getMembership(req.user!.id, invite.serverId);
  if (existing) {
    res.json({ server, alreadyMember: true });
    return;
  }
  addMembership(req.user!.id, invite.serverId, "member");
  useInvite(code);
  res.json({ server, alreadyMember: false });
});

export default router;

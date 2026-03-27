import { Router } from "express";
import {
  findUserByUsername,
  createUser,
  createSession,
  deleteSession,
  updateUser,
  hashPassword,
  getUserCount,
  findUserById,
  getMutualServers,
} from "../lib/jsonDb";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

function safeUser(u: ReturnType<typeof findUserByUsername>) {
  if (!u) return null;
  const { passwordHash, passwordSalt, ...rest } = u as typeof u & { passwordHash: string; passwordSalt: string };
  void passwordHash; void passwordSalt;
  return rest;
}

router.post("/auth/register", (req, res) => {
  const { username, displayName, password } = req.body as Record<string, string>;

  if (!username || !displayName || !password) {
    res.status(400).json({ error: "username, displayName, and password are required" });
    return;
  }
  if (username.length < 2 || username.length > 32) {
    res.status(400).json({ error: "Username must be 2-32 characters" });
    return;
  }
  if (!/^[a-z0-9_.-]+$/i.test(username)) {
    res.status(400).json({ error: "Username can only contain letters, numbers, dots, underscores, hyphens" });
    return;
  }
  if (displayName.length < 1 || displayName.length > 32) {
    res.status(400).json({ error: "Display name must be 1-32 characters" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const existing = findUserByUsername(username);
  if (existing) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const user = createUser({ username, displayName, password });
  const session = createSession(user.id);

  res.status(201).json({ token: session.token, user: safeUser(user) });
});

router.post("/auth/login", (req, res) => {
  const { username, password } = req.body as Record<string, string>;
  if (!username || !password) {
    res.status(400).json({ error: "username and password are required" });
    return;
  }

  const user = findUserByUsername(username);
  if (!user) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  const hash = hashPassword(password, (user as typeof user & { passwordSalt: string }).passwordSalt);
  if (hash !== (user as typeof user & { passwordHash: string }).passwordHash) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  const session = createSession(user.id);
  res.json({ token: session.token, user: safeUser(user) });
});

router.post("/auth/logout", requireAuth, (req, res) => {
  if (req.sessionToken) deleteSession(req.sessionToken);
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, (req, res) => {
  res.json({ user: safeUser(req.user!) });
});

router.get("/auth/usercount", (_req, res) => {
  res.json({ count: getUserCount() });
});

router.patch("/auth/profile", requireAuth, (req, res) => {
  const { displayName, bio, avatarColor, avatarUrl } = req.body as Record<string, string>;
  const patch: Parameters<typeof updateUser>[1] = {};

  if (displayName !== undefined) {
    if (displayName.length < 1 || displayName.length > 32) {
      res.status(400).json({ error: "Display name must be 1-32 characters" });
      return;
    }
    patch.displayName = displayName.trim();
  }
  if (bio !== undefined) patch.bio = String(bio).slice(0, 200);
  if (avatarColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(avatarColor)) {
      res.status(400).json({ error: "Invalid avatar color" });
      return;
    }
    patch.avatarColor = avatarColor;
  }
  if (avatarUrl !== undefined) {
    if (avatarUrl === "" || /^data:image\/(jpeg|png|gif|webp);base64,/.test(avatarUrl)) {
      patch.avatarUrl = avatarUrl || undefined;
    } else {
      res.status(400).json({ error: "Invalid avatar image" });
      return;
    }
  }

  const updated = updateUser(req.user!.id, patch);
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({ user: safeUser(updated) });
});

router.get("/users/:userId", requireAuth, (req, res) => {
  const target = findUserById(req.params.userId);
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const { passwordHash, passwordSalt, ...pub } = target as typeof target & { passwordHash: string; passwordSalt: string };
  void passwordHash; void passwordSalt;

  const mutualServers = getMutualServers(req.user!.id, target.id).map((s) => ({
    id: s.id,
    name: s.name,
    iconUrl: s.iconUrl,
    iconColor: s.iconColor,
  }));

  res.json({ user: pub, mutualServers });
});

export default router;

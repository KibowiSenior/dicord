import { Router } from "express";
import { getServerInfo, updateServerInfo, getUsers } from "../lib/jsonDb";
import { requireAuth, requireOwner } from "../middlewares/requireAuth";

const router = Router();

router.get("/server", requireAuth, (_req, res) => {
  res.json({ server: getServerInfo() });
});

router.patch("/server", requireOwner, (req, res) => {
  const { name } = req.body as { name?: string };
  if (name !== undefined) {
    if (!name.trim() || name.length > 100) {
      res.status(400).json({ error: "Invalid server name" });
      return;
    }
  }
  const updated = updateServerInfo({ name: name?.trim() });
  res.json({ server: updated });
});

router.get("/server/members", requireAuth, (_req, res) => {
  const users = getUsers().map(({ passwordHash, passwordSalt, ...rest }) => {
    void passwordHash; void passwordSalt;
    return rest;
  });
  res.json({ members: users });
});

export default router;

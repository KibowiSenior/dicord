import { Router } from "express";
import { createInvite, getInvites, findInvite, deleteInvite, findUserById } from "../lib/jsonDb";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";

const router = Router();

router.get("/invites", requireAdmin, (_req, res) => {
  const invites = getInvites().map((inv) => {
    const creator = findUserById(inv.createdBy);
    return { ...inv, createdByName: creator?.displayName ?? "Unknown" };
  });
  res.json({ invites });
});

router.post("/invites", requireAdmin, (req, res) => {
  const { maxUses, expiresIn } = req.body as { maxUses?: number; expiresIn?: number };
  const invite = createInvite({
    createdBy: req.user!.id,
    maxUses: maxUses ? Number(maxUses) : undefined,
    expiresIn: expiresIn ? Number(expiresIn) : undefined,
  });
  res.status(201).json({ invite });
});

router.get("/invites/:code", (req, res) => {
  const { code } = req.params as { code: string };
  const invite = findInvite(code);
  if (!invite) {
    res.status(404).json({ error: "Invite not found or expired" });
    return;
  }
  const creator = findUserById(invite.createdBy);
  res.json({ invite: { ...invite, createdByName: creator?.displayName ?? "Unknown" } });
});

router.delete("/invites/:code", requireAdmin, (req, res) => {
  const { code } = req.params as { code: string };
  deleteInvite(code);
  res.json({ ok: true });
});

export default router;

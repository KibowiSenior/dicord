import { Router } from "express";
import { getChannels, findChannelById, createChannel, deleteChannel, getChannelMessages } from "../lib/jsonDb";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";

const router = Router();

router.get("/channels", requireAuth, (_req, res) => {
  res.json({ channels: getChannels() });
});

router.post("/channels", requireAdmin, (req, res) => {
  const { name, type, topic } = req.body as Record<string, string>;
  if (!name || !type) {
    res.status(400).json({ error: "name and type are required" });
    return;
  }
  if (type !== "text" && type !== "voice") {
    res.status(400).json({ error: "type must be 'text' or 'voice'" });
    return;
  }
  const channel = createChannel({ name, type: type as "text" | "voice", topic });
  res.status(201).json({ channel });
});

router.delete("/channels/:id", requireAdmin, (req, res) => {
  const { id } = req.params as { id: string };
  const channel = findChannelById(id);
  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  deleteChannel(id);
  res.json({ ok: true });
});

router.get("/channels/:id/messages", requireAuth, (req, res) => {
  const { id } = req.params as { id: string };
  const limit = Math.min(100, parseInt(String(req.query.limit ?? "50"), 10) || 50);
  const channel = findChannelById(id);
  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }
  const messages = getChannelMessages(id, limit);
  res.json({ messages });
});

export default router;

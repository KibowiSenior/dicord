import { Router, type IRouter } from "express";
import { getVoiceUsers } from "../lib/voiceRoom";

const router: IRouter = Router();

router.get("/voice/users", (_req, res) => {
  const users = getVoiceUsers();
  res.json({ users });
});

export default router;

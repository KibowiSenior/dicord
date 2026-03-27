import { Request, Response, NextFunction } from "express";
import { findSession, findUserById, type DbUser } from "../lib/jsonDb";

declare global {
  namespace Express {
    interface Request {
      user?: DbUser;
      sessionToken?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = auth.slice(7);
  const session = findSession(token);
  if (!session) {
    res.status(401).json({ error: "Invalid or expired session" });
    return;
  }
  const user = findUserById(session.userId);
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { passwordExpiryInfo } from "./passwords";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    req.session.userId = undefined;
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { mustChangePassword } = passwordExpiryInfo(user.passwordChangedAt);
  const isChangePasswordRoute = req.path === "/auth/change-password";
  const isLogoutRoute = req.path === "/auth/logout";
  const isMeRoute = req.path === "/auth/me";

  if (mustChangePassword && !isChangePasswordRoute && !isLogoutRoute && !isMeRoute) {
    res.status(403).json({
      error: "Password expired. You must change your password before continuing.",
      code: "PASSWORD_EXPIRED",
    });
    return;
  }

  req.user = user;
  next();
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: typeof usersTable.$inferSelect;
    }
  }
}

export function serializeAuthUser(user: typeof usersTable.$inferSelect) {
  const { mustChangePassword, daysUntilPasswordExpires } = passwordExpiryInfo(
    user.passwordChangedAt,
  );
  return {
    id: user.id,
    username: user.username,
    themeColor: user.themeColor,
    passwordChangedAt: user.passwordChangedAt.toISOString(),
    mustChangePassword,
    daysUntilPasswordExpires,
  };
}

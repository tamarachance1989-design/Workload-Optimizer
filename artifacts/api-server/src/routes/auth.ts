import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  RegisterBody,
  RegisterResponse,
  LoginBody,
  LoginResponse,
  GetCurrentUserResponse,
  ChangePasswordBody,
  ChangePasswordResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
} from "@workspace/api-zod";
import { hashPassword, verifyPassword } from "../lib/passwords";
import { requireAuth, serializeAuthUser } from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/register", async (req: Request, res: Response) => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const { username, password } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const [created] = await db
    .insert(usersTable)
    .values({ username, passwordHash: hash, passwordSalt: salt })
    .returning();

  req.session.userId = created.id;
  res.status(201).json(RegisterResponse.parse(serializeAuthUser(created)));
});

router.post("/auth/login", async (req: Request, res: Response) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const { username, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  req.session.userId = user.id;
  res.json(LoginResponse.parse(serializeAuthUser(user)));
});

router.post("/auth/logout", (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.status(204).end();
  });
});

router.get("/auth/me", requireAuth, async (req: Request, res: Response) => {
  res.json(GetCurrentUserResponse.parse(serializeAuthUser(req.user!)));
});

router.post("/auth/change-password", requireAuth, async (req: Request, res: Response) => {
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const { currentPassword, newPassword } = parsed.data;
  const user = req.user!;

  if (!verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
    res.status(400).json({ error: "Current password is incorrect" });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  const [updated] = await db
    .update(usersTable)
    .set({ passwordHash: hash, passwordSalt: salt, passwordChangedAt: new Date() })
    .where(eq(usersTable.id, user.id))
    .returning();

  res.json(ChangePasswordResponse.parse(serializeAuthUser(updated)));
});

router.patch("/auth/settings", requireAuth, async (req: Request, res: Response) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, req.user!.id))
    .returning();

  res.json(UpdateSettingsResponse.parse(serializeAuthUser(updated)));
});

export default router;

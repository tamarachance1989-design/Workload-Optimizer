import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, transactionsTable } from "@workspace/db";
import {
  CreateTransactionBody,
  CreateTransactionResponse,
  UpdateTransactionBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function serializeTransaction(tx: typeof transactionsTable.$inferSelect) {
  return CreateTransactionResponse.parse({
    ...tx,
    createdAt: tx.createdAt.toISOString(),
  });
}

router.get("/transactions", requireAuth, async (req: Request, res: Response) => {
  const { type, category } = req.query;

  const conditions = [eq(transactionsTable.userId, req.user!.id)];
  if (typeof type === "string") {
    conditions.push(eq(transactionsTable.type, type));
  }
  if (typeof category === "string") {
    conditions.push(eq(transactionsTable.category, category));
  }

  const rows = await db
    .select()
    .from(transactionsTable)
    .where(and(...conditions))
    .orderBy(desc(transactionsTable.date), desc(transactionsTable.id));

  res.json(rows.map(serializeTransaction));
});

router.post("/transactions", requireAuth, async (req: Request, res: Response) => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const [created] = await db
    .insert(transactionsTable)
    .values({ ...parsed.data, userId: req.user!.id })
    .returning();
  res.status(201).json(serializeTransaction(created));
});

router.get("/transactions/:id", requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [tx] = await db
    .select()
    .from(transactionsTable)
    .where(and(eq(transactionsTable.id, id), eq(transactionsTable.userId, req.user!.id)));
  if (!tx) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serializeTransaction(tx));
});

router.patch("/transactions/:id", requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = UpdateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid fields" });
    return;
  }

  const [existing] = await db
    .select()
    .from(transactionsTable)
    .where(and(eq(transactionsTable.id, id), eq(transactionsTable.userId, req.user!.id)));
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [updated] = await db
    .update(transactionsTable)
    .set(parsed.data)
    .where(eq(transactionsTable.id, id))
    .returning();

  res.json(serializeTransaction(updated));
});

router.delete("/transactions/:id", requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [tx] = await db
    .select()
    .from(transactionsTable)
    .where(and(eq(transactionsTable.id, id), eq(transactionsTable.userId, req.user!.id)));
  if (!tx) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await db.delete(transactionsTable).where(eq(transactionsTable.id, id));
  res.status(204).end();
});

export default router;

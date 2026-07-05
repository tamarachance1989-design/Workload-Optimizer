import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, transactionsTable, documentsTable } from "@workspace/db";
import {
  GetFinancialSummaryResponse,
  GetCategoryBreakdownResponseItem,
  GetMonthlyTrendResponseItem,
  GetBillsDueResponseItem,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/insights/summary", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.user!.id));

  const totalIncome = rows
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = rows
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const [{ count: documentsProcessed }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documentsTable)
    .where(
      and(eq(documentsTable.userId, req.user!.id), sql`${documentsTable.status} = 'completed'`),
    );

  res.json(
    GetFinancialSummaryResponse.parse({
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      transactionCount: rows.length,
      documentsProcessed,
    }),
  );
});

router.get("/insights/bills-due", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.userId, req.user!.id),
        eq(transactionsTable.type, "expense"),
        eq(transactionsTable.paid, false),
      ),
    );

  const today = new Date().toISOString().slice(0, 10);
  const soonThreshold = new Date();
  soonThreshold.setDate(soonThreshold.getDate() + 7);
  const soon = soonThreshold.toISOString().slice(0, 10);

  const bills = rows
    .filter((t) => t.dueDate != null)
    .map((t) => {
      const dueDate = t.dueDate as string;
      const status: "upcoming" | "due-soon" | "overdue" =
        dueDate < today ? "overdue" : dueDate <= soon ? "due-soon" : "upcoming";
      return {
        id: t.id,
        vendor: t.vendor,
        amount: t.amount,
        category: t.category,
        dueDate,
        status,
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  res.json(bills.map((b) => GetBillsDueResponseItem.parse(b)));
});

router.get("/insights/category-breakdown", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.user!.id));

  const byCategory = new Map<string, { transactionCount: number; totalAmount: number }>();
  for (const t of rows) {
    const existing = byCategory.get(t.category) ?? { transactionCount: 0, totalAmount: 0 };
    existing.transactionCount += 1;
    existing.totalAmount += t.amount;
    byCategory.set(t.category, existing);
  }

  const result = Array.from(byCategory.entries())
    .map(([category, data]) => ({ category, ...data }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  res.json(result.map((r) => GetCategoryBreakdownResponseItem.parse(r)));
});

router.get("/insights/monthly-trend", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.user!.id));

  const now = new Date();
  const months: { key: string; month: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({ key, month: key });
  }

  const byMonth = new Map<string, { income: number; expenses: number }>();
  for (const { key } of months) {
    byMonth.set(key, { income: 0, expenses: 0 });
  }

  for (const t of rows) {
    const key = t.date.slice(0, 7);
    const bucket = byMonth.get(key);
    if (!bucket) continue;
    if (t.type === "income") bucket.income += t.amount;
    else bucket.expenses += t.amount;
  }

  const result = months.map(({ key, month }) => ({
    month,
    ...(byMonth.get(key) ?? { income: 0, expenses: 0 }),
  }));

  res.json(result.map((r) => GetMonthlyTrendResponseItem.parse(r)));
});

export default router;

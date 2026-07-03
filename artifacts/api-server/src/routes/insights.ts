import { Router, type IRouter, type Request, type Response } from "express";
import { sql } from "drizzle-orm";
import { db, transactionsTable, documentsTable } from "@workspace/db";
import {
  GetFinancialSummaryResponse,
  GetCategoryBreakdownResponseItem,
  GetMonthlyTrendResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/insights/summary", async (_req: Request, res: Response) => {
  const rows = await db.select().from(transactionsTable);

  const totalIncome = rows
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = rows
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const [{ count: documentsProcessed }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documentsTable)
    .where(sql`${documentsTable.status} = 'completed'`);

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

router.get("/insights/category-breakdown", async (_req: Request, res: Response) => {
  const rows = await db.select().from(transactionsTable);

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

router.get("/insights/monthly-trend", async (_req: Request, res: Response) => {
  const rows = await db.select().from(transactionsTable);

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

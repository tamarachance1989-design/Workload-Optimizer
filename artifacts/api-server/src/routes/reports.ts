import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { db, transactionsTable } from "@workspace/db";
import { GetIncomeStatementResponse, GetBalanceSheetResponse } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/reports/income-statement", requireAuth, async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;

  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.user!.id));

  const filtered = rows.filter((t) => {
    if (typeof startDate === "string" && t.date < startDate) return false;
    if (typeof endDate === "string" && t.date > endDate) return false;
    return true;
  });

  const periodStart =
    typeof startDate === "string"
      ? startDate
      : filtered.reduce((min, t) => (t.date < min ? t.date : min), filtered[0]?.date ?? "");
  const periodEnd =
    typeof endDate === "string"
      ? endDate
      : filtered.reduce((max, t) => (t.date > max ? t.date : max), filtered[0]?.date ?? "");

  function groupByCategory(type: "income" | "expense") {
    const byCategory = new Map<string, number>();
    for (const t of filtered) {
      if (t.type !== type) continue;
      byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.amount);
    }
    return Array.from(byCategory.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }

  const income = groupByCategory("income");
  const expenses = groupByCategory("expense");
  const totalIncome = income.reduce((sum, i) => sum + i.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  res.json(
    GetIncomeStatementResponse.parse({
      periodStart,
      periodEnd,
      income,
      totalIncome,
      expenses,
      totalExpenses,
      netIncome: totalIncome - totalExpenses,
    }),
  );
});

router.get("/reports/balance-sheet", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.userId, req.user!.id));

  const totalIncome = rows
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const paidExpenses = rows
    .filter((t) => t.type === "expense" && t.paid)
    .reduce((sum, t) => sum + t.amount, 0);
  const outstandingBills = rows
    .filter((t) => t.type === "expense" && !t.paid)
    .reduce((sum, t) => sum + t.amount, 0);

  const cashOnHand = totalIncome - paidExpenses;
  const totalAssets = cashOnHand;
  const totalLiabilities = outstandingBills;
  const equity = totalAssets - totalLiabilities;

  res.json(
    GetBalanceSheetResponse.parse({
      asOfDate: new Date().toISOString().slice(0, 10),
      cashOnHand,
      totalAssets,
      outstandingBills,
      totalLiabilities,
      equity,
    }),
  );
});

export default router;

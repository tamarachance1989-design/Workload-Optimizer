import { Router, type IRouter } from "express";
import { ne } from "drizzle-orm";
import { db, tasksTable, dayCapacityTable } from "@workspace/db";
import type { Task, DayCapacity } from "@workspace/db";
import {
  GetWorkloadSummaryResponse,
  GetWorkloadScheduleResponse,
  GetPriorityBreakdownResponse,
  GetCategoryBreakdownResponse,
  GetRecommendationsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function startOfWeekIso(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((day + 6) % 7));
  monday.setUTCHours(0, 0, 0, 0);
  return monday.toISOString().slice(0, 10);
}

router.get("/insights/summary", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable);

  const openTasks = tasks.filter((t) => t.status !== "done");
  const today = todayIso();
  const weekStart = startOfWeekIso();

  const overdueCount = openTasks.filter((t) => t.dueDate && t.dueDate < today).length;
  const completedThisWeek = tasks.filter(
    (t) => t.status === "done" && t.dueDate && t.dueDate >= weekStart,
  ).length;
  const completionRate = tasks.length === 0
    ? 0
    : Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100);

  const summary = {
    totalOpenTasks: openTasks.length,
    totalOpenHours: Number(openTasks.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)),
    overdueCount,
    completedThisWeek,
    completionRate,
  };

  res.json(GetWorkloadSummaryResponse.parse(summary));
});

router.get("/insights/schedule", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).where(ne(tasksTable.status, "done"));
  const capacityRows = await db.select().from(dayCapacityTable);

  const capacityByWeekday = new Map<number, number>();
  for (const row of capacityRows) {
    capacityByWeekday.set(row.weekday, row.hours);
  }

  const tasksByDate = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const list = tasksByDate.get(task.dueDate) ?? [];
    list.push(task);
    tasksByDate.set(task.dueDate, list);
  }

  const schedule = [];
  const now = new Date();
  for (let i = 0; i < 14; i++) {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() + i);
    const iso = date.toISOString().slice(0, 10);
    const weekday = date.getUTCDay();
    const dayTasks = tasksByDate.get(iso) ?? [];
    const scheduledHours = Number(dayTasks.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1));
    const capacityHours = capacityByWeekday.get(weekday) ?? 0;

    schedule.push({
      date: iso,
      weekday,
      scheduledHours,
      capacityHours,
      taskCount: dayTasks.length,
      isOverloaded: capacityHours > 0 && scheduledHours > capacityHours,
    });
  }

  res.json(GetWorkloadScheduleResponse.parse(schedule));
});

router.get("/insights/priority-breakdown", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).where(ne(tasksTable.status, "done"));

  const priorities = ["urgent", "high", "medium", "low"] as const;
  const breakdown = priorities.map((priority) => {
    const matching = tasks.filter((t) => t.priority === priority);
    return {
      priority,
      taskCount: matching.length,
      totalHours: Number(matching.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)),
    };
  });

  res.json(GetPriorityBreakdownResponse.parse(breakdown));
});

router.get("/insights/category-breakdown", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).where(ne(tasksTable.status, "done"));

  const categoryMap = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = categoryMap.get(task.category) ?? [];
    list.push(task);
    categoryMap.set(task.category, list);
  }

  const breakdown = Array.from(categoryMap.entries()).map(([category, matching]) => ({
    category,
    taskCount: matching.length,
    totalHours: Number(matching.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)),
  }));

  res.json(GetCategoryBreakdownResponse.parse(breakdown));
});

router.get("/insights/recommendations", async (_req, res): Promise<void> => {
  const tasks = await db.select().from(tasksTable).where(ne(tasksTable.status, "done"));
  const capacityRows = await db.select().from(dayCapacityTable);

  const capacityByWeekday = new Map<number, number>();
  for (const row of capacityRows) {
    capacityByWeekday.set(row.weekday, row.hours);
  }

  const tasksByDate = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const list = tasksByDate.get(task.dueDate) ?? [];
    list.push(task);
    tasksByDate.set(task.dueDate, list);
  }

  const recommendations: { id: string; message: string; severity: "info" | "warning" | "critical" }[] = [];

  const today = todayIso();
  const overdue = tasks.filter((t) => t.dueDate && t.dueDate < today);
  if (overdue.length > 0) {
    recommendations.push({
      id: "overdue",
      message: `You have ${overdue.length} overdue task${overdue.length === 1 ? "" : "s"}. Reschedule or reprioritize them before adding new work.`,
      severity: "critical",
    });
  }

  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() + i);
    const iso = date.toISOString().slice(0, 10);
    const weekday = date.getUTCDay();
    const dayTasks = tasksByDate.get(iso) ?? [];
    const scheduledHours = dayTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
    const capacityHours = capacityByWeekday.get(weekday) ?? 0;

    if (capacityHours > 0 && scheduledHours > capacityHours) {
      const overBy = Number((scheduledHours - capacityHours).toFixed(1));
      recommendations.push({
        id: `overloaded-${iso}`,
        message: `${iso} is overloaded by ${overBy}h. Consider moving lower-priority tasks to a lighter day.`,
        severity: overBy > capacityHours * 0.5 ? "critical" : "warning",
      });
    }
  }

  const urgentUnscheduled = tasks.filter((t) => t.priority === "urgent" && !t.dueDate);
  if (urgentUnscheduled.length > 0) {
    recommendations.push({
      id: "urgent-unscheduled",
      message: `${urgentUnscheduled.length} urgent task${urgentUnscheduled.length === 1 ? "" : "s"} have no due date. Schedule them to avoid surprises.`,
      severity: "warning",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "all-clear",
      message: "Your schedule is well balanced. No action needed right now.",
      severity: "info",
    });
  }

  res.json(GetRecommendationsResponse.parse(recommendations));
});

export default router;

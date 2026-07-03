import { pgTable, serial, text, integer, real, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const taskStatusValues = ["todo", "in_progress", "done"] as const;
export const taskPriorityValues = ["low", "medium", "high", "urgent"] as const;

export const tasksTable = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: taskStatusValues }).notNull().default("todo"),
  priority: text("priority", { enum: taskPriorityValues }).notNull().default("medium"),
  estimatedHours: real("estimated_hours").notNull(),
  category: text("category").notNull(),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasksTable).omit({
  id: true,
  createdAt: true,
});
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasksTable.$inferSelect;

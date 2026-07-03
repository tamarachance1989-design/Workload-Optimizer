import { pgTable, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dayCapacityTable = pgTable("day_capacity", {
  weekday: integer("weekday").primaryKey(),
  hours: real("hours").notNull(),
});

export const insertDayCapacitySchema = createInsertSchema(dayCapacityTable);
export type InsertDayCapacity = z.infer<typeof insertDayCapacitySchema>;
export type DayCapacity = typeof dayCapacityTable.$inferSelect;

import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, dayCapacityTable } from "@workspace/db";
import { UpdateCapacityBody, ListCapacityResponse, UpdateCapacityResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/capacity", async (_req, res): Promise<void> => {
  const rows = await db.select().from(dayCapacityTable).orderBy(dayCapacityTable.weekday);
  res.json(ListCapacityResponse.parse(rows));
});

router.patch("/capacity", async (req, res): Promise<void> => {
  const parsed = UpdateCapacityBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db
    .insert(dayCapacityTable)
    .values({ weekday: parsed.data.weekday, hours: parsed.data.hours })
    .onConflictDoUpdate({
      target: dayCapacityTable.weekday,
      set: { hours: parsed.data.hours },
    })
    .returning();

  res.json(UpdateCapacityResponse.parse(row));
});

export default router;

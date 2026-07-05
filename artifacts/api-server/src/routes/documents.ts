import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { db, documentsTable, transactionsTable } from "@workspace/db";
import { CreateDocumentBody, CreateDocumentResponse } from "@workspace/api-zod";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { extractReceiptData } from "../lib/receiptExtraction";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

function serializeDocument(doc: typeof documentsTable.$inferSelect) {
  return CreateDocumentResponse.parse({
    ...doc,
    createdAt: doc.createdAt.toISOString(),
  });
}

router.get("/documents", requireAuth, async (req: Request, res: Response) => {
  const rows = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.userId, req.user!.id))
    .orderBy(documentsTable.createdAt);
  res.json(rows.map(serializeDocument).reverse());
});

router.post("/documents", requireAuth, async (req: Request, res: Response) => {
  const parsed = CreateDocumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  const { fileName, objectPath, contentType } = parsed.data;
  const userId = req.user!.id;

  const [created] = await db
    .insert(documentsTable)
    .values({ userId, fileName, objectPath, contentType, status: "processing" })
    .returning();

  res.status(201).json(serializeDocument(created));

  void (async () => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      const [buffer] = await objectFile.download();
      const extracted = await extractReceiptData(buffer, contentType);

      const [updated] = await db
        .update(documentsTable)
        .set({
          status: "completed",
          extractedVendor: extracted.vendor,
          extractedAmount: extracted.amount,
          extractedDate: extracted.date,
          extractedCategory: extracted.category,
        })
        .where(eq(documentsTable.id, created.id))
        .returning();

      if (updated && extracted.vendor && extracted.amount != null && extracted.date) {
        await db.insert(transactionsTable).values({
          userId,
          documentId: updated.id,
          type: "expense",
          vendor: extracted.vendor,
          amount: extracted.amount,
          category: extracted.category ?? "Uncategorized",
          date: extracted.date,
          description: `Auto-extracted from ${fileName}`,
        });
      }
    } catch (error) {
      req.log.error({ err: error }, "Error extracting document data");
      await db
        .update(documentsTable)
        .set({
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Extraction failed",
        })
        .where(eq(documentsTable.id, created.id));
    }
  })();
});

router.get("/documents/:id", requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(and(eq(documentsTable.id, id), eq(documentsTable.userId, req.user!.id)));
  if (!doc) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(serializeDocument(doc));
});

router.delete("/documents/:id", requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(and(eq(documentsTable.id, id), eq(documentsTable.userId, req.user!.id)));
  if (!doc) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await db.delete(documentsTable).where(eq(documentsTable.id, id));
  res.status(204).end();
});

export default router;

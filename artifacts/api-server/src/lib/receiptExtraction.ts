import { openai } from "./openaiClient";

export interface ExtractedReceiptData {
  vendor: string | null;
  amount: number | null;
  date: string | null;
  category: string | null;
}

const CATEGORIES = [
  "Meals & Entertainment",
  "Travel",
  "Office Supplies",
  "Software & Subscriptions",
  "Utilities",
  "Rent",
  "Marketing",
  "Professional Services",
  "Equipment",
  "Other",
];

export async function extractReceiptData(
  buffer: Buffer,
  contentType: string,
): Promise<ExtractedReceiptData> {
  const base64 = buffer.toString("base64");
  const dataUrl = `data:${contentType};base64,${base64}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are an expert accounting assistant that extracts structured data from receipt " +
          "and invoice images. Always respond with strict JSON only, no markdown, no commentary.",
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              "Extract the following fields from this receipt/invoice image: vendor (merchant/company name), " +
              `amount (total amount paid, as a number, no currency symbols), date (in YYYY-MM-DD format), ` +
              `and category (choose the single best match from this exact list: ${CATEGORIES.join(", ")}). ` +
              'Respond with JSON only in the form: {"vendor": string|null, "amount": number|null, "date": string|null, "category": string|null}. ' +
              "If a field cannot be determined, use null.",
          },
          {
            type: "image_url",
            image_url: { url: dataUrl },
          },
        ],
      },
    ],
    response_format: { type: "json_object" },
    max_tokens: 500,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from extraction model");
  }

  const parsed = JSON.parse(content) as Partial<ExtractedReceiptData>;

  return {
    vendor: typeof parsed.vendor === "string" ? parsed.vendor : null,
    amount: typeof parsed.amount === "number" ? parsed.amount : null,
    date: typeof parsed.date === "string" ? parsed.date : null,
    category: typeof parsed.category === "string" ? parsed.category : null,
  };
}

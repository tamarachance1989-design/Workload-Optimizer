import { useGetBillsDue } from "@workspace/api-client-react";
import { AlertTriangle, Clock } from "lucide-react";
import { Link } from "wouter";

function currency(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export function BillsDueBanner() {
  const { data: bills } = useGetBillsDue();

  const overdue = bills?.filter((b) => b.status === "overdue") ?? [];
  const dueSoon = bills?.filter((b) => b.status === "due-soon") ?? [];

  if (overdue.length === 0 && dueSoon.length === 0) return null;

  return (
    <div className="space-y-2">
      {overdue.length > 0 && (
        <Link
          href="/transactions"
          className="flex items-center gap-3 rounded-lg border border-[hsl(0,70%,80%)] bg-[hsl(0,70%,96%)] px-4 py-3 text-sm hover:bg-[hsl(0,70%,93%)] transition-colors"
        >
          <AlertTriangle className="h-4 w-4 text-[hsl(0,70%,45%)] flex-shrink-0" />
          <span className="text-[hsl(0,70%,35%)]">
            <span className="font-semibold">
              {overdue.length} overdue bill{overdue.length > 1 ? "s" : ""}
            </span>{" "}
            totaling {currency(overdue.reduce((s, b) => s + b.amount, 0))} — pay these as soon as
            possible.
          </span>
        </Link>
      )}
      {dueSoon.length > 0 && (
        <Link
          href="/transactions"
          className="flex items-center gap-3 rounded-lg border border-[hsl(40,80%,80%)] bg-[hsl(40,80%,96%)] px-4 py-3 text-sm hover:bg-[hsl(40,80%,93%)] transition-colors"
        >
          <Clock className="h-4 w-4 text-[hsl(35,80%,45%)] flex-shrink-0" />
          <span className="text-[hsl(35,80%,32%)]">
            <span className="font-semibold">
              {dueSoon.length} bill{dueSoon.length > 1 ? "s" : ""} due soon
            </span>{" "}
            totaling {currency(dueSoon.reduce((s, b) => s + b.amount, 0))} — due within 7 days.
          </span>
        </Link>
      )}
    </div>
  );
}

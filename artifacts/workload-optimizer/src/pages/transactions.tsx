import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useListTransactions,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import type { Transaction, TransactionInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight } from "lucide-react";

const emptyForm: TransactionInput = {
  type: "expense",
  vendor: "",
  amount: 0,
  category: "",
  date: new Date().toISOString().slice(0, 10),
  description: "",
  dueDate: "",
  paid: true,
};

function currency(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export default function Transactions() {
  const queryClient = useQueryClient();
  const { data: transactions, isLoading } = useListTransactions();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<TransactionInput>(emptyForm);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (t: Transaction) => {
    setEditing(t);
    setForm({
      type: t.type,
      vendor: t.vendor,
      amount: t.amount,
      category: t.category,
      date: t.date,
      description: t.description ?? "",
      dueDate: t.dueDate ?? "",
      paid: t.paid,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    const data: TransactionInput = { ...form, dueDate: form.dueDate || undefined };
    if (editing) {
      await updateTransaction.mutateAsync({ id: editing.id, data });
    } else {
      await createTransaction.mutateAsync({ data });
    }
    await invalidate();
    setDialogOpen(false);
  };

  const handleDelete = async (id: number) => {
    await deleteTransaction.mutateAsync({ id });
    await invalidate();
  };

  const handleTogglePaid = async (t: Transaction) => {
    await updateTransaction.mutateAsync({ id: t.id, data: { paid: !t.paid } });
    await invalidate();
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
            <p className="text-muted-foreground mt-1">
              All income and expenses, from scanned receipts or added manually.
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ledger</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-8 text-center text-muted-foreground">Loading...</div>
            ) : !transactions || transactions.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                No transactions yet. Add one manually or scan a receipt.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.vendor}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{t.category}</Badge>
                      </TableCell>
                      <TableCell>{t.date}</TableCell>
                      <TableCell>
                        {t.type === "income" ? (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <ArrowUpRight className="h-3.5 w-3.5" /> Income
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-destructive">
                            <ArrowDownRight className="h-3.5 w-3.5" /> Expense
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {t.type === "expense" ? (
                          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                            <Checkbox
                              checked={t.paid}
                              onCheckedChange={() => handleTogglePaid(t)}
                            />
                            {t.paid ? (
                              <span className="text-muted-foreground">Paid</span>
                            ) : (
                              <span className="text-[hsl(0,70%,45%)]">
                                Unpaid{t.dueDate ? ` · due ${t.dueDate}` : ""}
                              </span>
                            )}
                          </label>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {currency(t.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(t)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(t.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v as TransactionInput["type"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Vendor</Label>
              <Input
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="e.g. Whole Foods"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Groceries"
                />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            {form.type === "expense" && (
              <div className="grid grid-cols-2 gap-4 items-end">
                <div className="space-y-2">
                  <Label>Due date (optional)</Label>
                  <Input
                    type="date"
                    value={form.dueDate ?? ""}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 pb-2">
                  <Checkbox
                    checked={form.paid ?? true}
                    onCheckedChange={(checked) => setForm({ ...form, paid: Boolean(checked) })}
                  />
                  <span className="text-sm">Paid</span>
                </label>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!form.vendor || !form.category || form.amount <= 0}
            >
              {editing ? "Save Changes" : "Add Transaction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

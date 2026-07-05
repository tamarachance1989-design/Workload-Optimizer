import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGetIncomeStatement, useGetBalanceSheet } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown, Scale } from "lucide-react";

function currency(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export default function Reports() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: incomeStatement, isLoading: incomeLoading } = useGetIncomeStatement({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });
  const { data: balanceSheet, isLoading: balanceLoading } = useGetBalanceSheet();

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground mt-1">
            Your income statement and balance sheet, generated from your transactions.
          </p>
        </div>

        <Tabs defaultValue="income-statement">
          <TabsList>
            <TabsTrigger value="income-statement">Income Statement</TabsTrigger>
            <TabsTrigger value="balance-sheet">Balance Sheet</TabsTrigger>
          </TabsList>

          <TabsContent value="income-statement" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Filter period</CardTitle>
                <CardDescription>Leave blank to include all transactions.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {incomeLoading ? (
              <div className="h-40 flex items-center justify-center text-muted-foreground">
                Loading...
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>
                    Income Statement
                    {incomeStatement?.periodStart && incomeStatement?.periodEnd && (
                      <span className="text-sm font-normal text-muted-foreground ml-2">
                        {incomeStatement.periodStart} – {incomeStatement.periodEnd}
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-[hsl(152,60%,36%)]" />
                      <h3 className="font-semibold text-[hsl(152,60%,26%)]">Income</h3>
                    </div>
                    <div className="space-y-1 rounded-lg border border-[hsl(152,40%,80%)] bg-[hsl(152,40%,97%)] p-3">
                      {incomeStatement?.income.length ? (
                        incomeStatement.income.map((item) => (
                          <div key={item.category} className="flex justify-between text-sm">
                            <span>{item.category}</span>
                            <span className="font-medium text-[hsl(152,60%,26%)]">
                              {currency(item.amount)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-muted-foreground">No income recorded.</div>
                      )}
                      <div className="flex justify-between pt-2 mt-2 border-t border-[hsl(152,40%,80%)] font-semibold">
                        <span>Total Income</span>
                        <span className="text-[hsl(152,60%,26%)]">
                          {currency(incomeStatement?.totalIncome ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingDown className="h-4 w-4 text-[hsl(0,70%,55%)]" />
                      <h3 className="font-semibold text-[hsl(0,70%,45%)]">Expenses</h3>
                    </div>
                    <div className="space-y-1 rounded-lg border border-[hsl(0,50%,88%)] bg-[hsl(0,50%,98%)] p-3">
                      {incomeStatement?.expenses.length ? (
                        incomeStatement.expenses.map((item) => (
                          <div key={item.category} className="flex justify-between text-sm">
                            <span>{item.category}</span>
                            <span className="font-medium text-[hsl(0,70%,45%)]">
                              {currency(item.amount)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-muted-foreground">No expenses recorded.</div>
                      )}
                      <div className="flex justify-between pt-2 mt-2 border-t border-[hsl(0,50%,88%)] font-semibold">
                        <span>Total Expenses</span>
                        <span className="text-[hsl(0,70%,45%)]">
                          {currency(incomeStatement?.totalExpenses ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`flex justify-between items-center rounded-lg p-4 font-bold text-lg ${
                      (incomeStatement?.netIncome ?? 0) >= 0
                        ? "bg-[hsl(152,45%,92%)] text-[hsl(152,60%,22%)]"
                        : "bg-[hsl(0,50%,94%)] text-[hsl(0,70%,40%)]"
                    }`}
                  >
                    <span>Net Income</span>
                    <span>{currency(incomeStatement?.netIncome ?? 0)}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="balance-sheet" className="space-y-4 mt-4">
            {balanceLoading ? (
              <div className="h-40 flex items-center justify-center text-muted-foreground">
                Loading...
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="h-5 w-5 text-primary" />
                    Balance Sheet
                    {balanceSheet?.asOfDate && (
                      <span className="text-sm font-normal text-muted-foreground ml-2">
                        as of {balanceSheet.asOfDate}
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription>
                    A simplified view based on cash received and outstanding bills.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-[hsl(152,60%,26%)] mb-2">Assets</h3>
                    <div className="rounded-lg border border-[hsl(152,40%,80%)] bg-[hsl(152,40%,97%)] p-3 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Cash on hand</span>
                        <span className="font-medium">
                          {currency(balanceSheet?.cashOnHand ?? 0)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 mt-2 border-t border-[hsl(152,40%,80%)] font-semibold">
                        <span>Total Assets</span>
                        <span className="text-[hsl(152,60%,26%)]">
                          {currency(balanceSheet?.totalAssets ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[hsl(0,70%,45%)] mb-2">Liabilities</h3>
                    <div className="rounded-lg border border-[hsl(0,50%,88%)] bg-[hsl(0,50%,98%)] p-3 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Outstanding bills</span>
                        <span className="font-medium">
                          {currency(balanceSheet?.outstandingBills ?? 0)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 mt-2 border-t border-[hsl(0,50%,88%)] font-semibold">
                        <span>Total Liabilities</span>
                        <span className="text-[hsl(0,70%,45%)]">
                          {currency(balanceSheet?.totalLiabilities ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center rounded-lg p-4 font-bold text-lg bg-[hsl(160,40%,92%)] text-[hsl(160,60%,20%)]">
                    <span>Equity</span>
                    <span>{currency(balanceSheet?.equity ?? 0)}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

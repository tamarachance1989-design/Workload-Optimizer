import { Link, useLocation } from "wouter";
import { ScanLine, Receipt, LayoutDashboard, FileBarChart, Settings as SettingsIcon } from "lucide-react";
import { ReactNode } from "react";
import { BillsDueBanner } from "@/components/bills-due-banner";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navigation = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Scan", href: "/scan", icon: ScanLine },
    { name: "Transactions", href: "/transactions", icon: Receipt },
    { name: "Reports", href: "/reports", icon: FileBarChart },
    { name: "Settings", href: "/settings", icon: SettingsIcon },
  ];

  return (
    <div className="flex min-h-screen w-full bg-background">
      <div className="hidden border-r bg-sidebar md:block w-64 flex-shrink-0">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b border-sidebar-border px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-bold text-sidebar-foreground">
              <div className="h-6 w-6 rounded-md bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground">
                <Receipt className="h-4 w-4" />
              </div>
              <span className="text-lg">LedgerLens</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-2">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4 gap-1">
              {navigation.map((item) => {
                const isActive = location === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Mobile header could go here */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-6xl space-y-4">
            <BillsDueBanner />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

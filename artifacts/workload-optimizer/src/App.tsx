import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Overview from "@/pages/overview";
import Scan from "@/pages/scan";
import Transactions from "@/pages/transactions";
import Reports from "@/pages/reports";
import Settings from "@/pages/settings";
import Login from "@/pages/login";
import ChangePassword from "@/pages/change-password";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ThemeApplier } from "@/lib/theme";

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (user.mustChangePassword) {
    return <Redirect to="/change-password" />;
  }

  return <>{children}</>;
}

function Router() {
  const { user } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {user && !user.mustChangePassword ? <Redirect to="/" /> : <Login />}
      </Route>
      <Route path="/change-password" component={ChangePassword} />
      <Route path="/">
        <AuthGate>
          <Overview />
        </AuthGate>
      </Route>
      <Route path="/scan">
        <AuthGate>
          <Scan />
        </AuthGate>
      </Route>
      <Route path="/transactions">
        <AuthGate>
          <Transactions />
        </AuthGate>
      </Route>
      <Route path="/reports">
        <AuthGate>
          <Reports />
        </AuthGate>
      </Route>
      <Route path="/settings">
        <AuthGate>
          <Settings />
        </AuthGate>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeApplier />
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;

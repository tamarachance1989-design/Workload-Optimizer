import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { useUpdateSettings, useLogout } from "@workspace/api-client-react";
import { useAuth, useInvalidateAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { Check, LogOut, KeyRound } from "lucide-react";

const THEME_COLORS: { value: string; label: string; hue: number }[] = [
  { value: "green", label: "Deep Green", hue: 160 },
  { value: "teal", label: "Teal", hue: 185 },
  { value: "emerald", label: "Emerald", hue: 150 },
  { value: "forest", label: "Forest", hue: 130 },
  { value: "sage", label: "Sage", hue: 110 },
];

export default function Settings() {
  const { user, refetch } = useAuth();
  const [, navigate] = useLocation();
  const updateSettings = useUpdateSettings();
  const logout = useLogout();
  const invalidateAuth = useInvalidateAuth();
  const { toast } = useToast();

  async function handleSelectColor(themeColor: string) {
    try {
      await updateSettings.mutateAsync({ data: { themeColor } });
      invalidateAuth();
      refetch();
      toast({ title: "Theme updated" });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not update theme",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    }
  }

  async function handleLogout() {
    await logout.mutateAsync();
    invalidateAuth();
    navigate("/login");
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and app preferences.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Theme color</CardTitle>
            <CardDescription>Choose the accent color used throughout the app.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {THEME_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => handleSelectColor(c.value)}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div
                    className="h-12 w-12 rounded-full border-2 flex items-center justify-center transition-transform group-hover:scale-105"
                    style={{
                      backgroundColor: `hsl(${c.hue}, 55%, 32%)`,
                      borderColor:
                        user?.themeColor === c.value ? `hsl(${c.hue}, 55%, 32%)` : "transparent",
                    }}
                  >
                    {user?.themeColor === c.value && (
                      <Check className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{c.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Signed in as {user?.username}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Password last changed{" "}
              {user?.passwordChangedAt
                ? new Date(user.passwordChangedAt).toLocaleDateString()
                : "—"}
              {typeof user?.daysUntilPasswordExpires === "number" && (
                <> · expires in {Math.max(user.daysUntilPasswordExpires, 0)} days</>
              )}
            </div>
            <Separator />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate("/change-password")}>
                <KeyRound className="h-4 w-4 mr-2" />
                Change password
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

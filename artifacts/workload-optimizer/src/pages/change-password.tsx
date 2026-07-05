import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { KeyRound } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useChangePassword, useLogout } from "@workspace/api-client-react";
import { useAuth, useInvalidateAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";

export default function ChangePassword() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const invalidateAuth = useInvalidateAuth();
  const { toast } = useToast();

  const changePassword = useChangePassword();
  const logout = useLogout();

  const expired = user?.mustChangePassword ?? false;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Passwords do not match" });
      return;
    }
    try {
      await changePassword.mutateAsync({ data: { currentPassword, newPassword } });
      invalidateAuth();
      toast({ title: "Password updated" });
      navigate("/");
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not change password",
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
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center space-y-2">
          <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
            <KeyRound className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">Change Password</CardTitle>
          <CardDescription>
            {expired
              ? "Your password is over 90 days old. Please set a new one to continue."
              : "Update your account password."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {expired && (
            <Alert variant="destructive">
              <AlertTitle>Password expired</AlertTitle>
              <AlertDescription>
                For security, passwords must be changed every 90 days.
              </AlertDescription>
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={changePassword.isPending}>
              {changePassword.isPending ? "Updating..." : "Update password"}
            </Button>
          </form>
          <Button variant="ghost" className="w-full" onClick={handleLogout}>
            Sign out instead
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useViewportBackground } from "@/hooks/use-viewport-background";
import { Loader2, ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import "./change-password.css";

export default function ChangePasswordPage() {
  useViewportBackground("#fff");
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverscroll = root.style.overscrollBehavior;
    const previousBodyOverscroll = body.style.overscrollBehavior;
    const previousBodyPosition = body.style.position;
    const previousBodyTop = body.style.top;
    const previousBodyWidth = body.style.width;

    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";

    return () => {
      root.style.overflow = previousRootOverflow;
      root.style.overscrollBehavior = previousRootOverscroll;
      body.style.overflow = previousBodyOverflow;
      body.style.overscrollBehavior = previousBodyOverscroll;
      body.style.position = previousBodyPosition;
      body.style.top = previousBodyTop;
      body.style.width = previousBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, []);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await apiRequest("POST", "/api/change-password", data);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Could not change the password.");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Password changed successfully." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      navigate("/account");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ title: "Required fields", description: "Please complete all fields.", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Password is too short", description: "At least 6 characters are required.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Error", description: "The new passwords do not match.", variant: "destructive" });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  return (
    <main className="change-password-screen">
      <div className="change-password-shell">
        <header className="change-password-header">
          <button
            type="button"
            onClick={() => navigate("/account")}
            className="change-password-back"
            aria-label="Back to account"
            data-testid="button-back"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Back</span>
          </button>
          <h1>Change password</h1>
        </header>

        <section className="change-password-content" aria-label="Password change form">
          <form
            className="change-password-form"
            onSubmit={(event) => {
              event.preventDefault();
              handleSubmit();
            }}
          >
            <div className="change-password-field">
              <label htmlFor="current-password">Current password</label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                aria-label="Current password"
                data-testid="input-current-password"
              />
            </div>

            <div className="change-password-field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                maxLength={128}
                aria-label="New password"
                data-testid="input-new-password"
              />
            </div>

            <div className="change-password-field">
              <label htmlFor="confirm-new-password">Confirm password</label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                maxLength={128}
                aria-label="Confirm new password"
                data-testid="input-confirm-password"
              />
            </div>

            <button
              type="submit"
              disabled={changePasswordMutation.isPending}
              className="change-password-submit"
              data-testid="button-change-password-submit"
            >
              {changePasswordMutation.isPending ? (
                <span className="change-password-loading">
                  <Loader2 aria-hidden="true" />
                  Updating…
                </span>
              ) : (
                "Confirm"
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

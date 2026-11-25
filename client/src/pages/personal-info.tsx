import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import "./personal-info.css";

export default function PersonalInfoPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState(user?.email ?? "");

  useEffect(() => {
    setEmail(user?.email ?? "");
  }, [user?.id, user?.email]);

  const saveEmailMutation = useMutation({
    mutationFn: async (value: string) => {
      const response = await apiRequest("PATCH", "/api/profile/email", { email: value });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Impossible d’enregistrer l’adresse e-mail.");
      }
      return response.json();
    },
    onSuccess: async () => {
      await refreshUser();
      toast({ title: "Informations enregistrées" });
    },
    onError: (error: Error) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  if (!user) return null;

  return (
    <main className="personal-info-page">
      <div className="personal-info-shell">
        <header className="personal-info-header">
          <button
            type="button"
            className="personal-info-back"
            onClick={() => navigate("/account")}
            aria-label="Retour au compte"
            data-testid="button-back-personal-info"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Centre de compte</h1>
        </header>

        <section className="personal-info-content" aria-label="Informations personnelles">
          <img className="personal-info-logo" src="/bcb-farm-logo.png" alt="BCB Farm" />

          <form
            className="personal-info-form"
            onSubmit={(event) => {
              event.preventDefault();
              saveEmailMutation.mutate(email.trim());
            }}
          >
            <div className="personal-info-row">
              <span className="personal-info-label">Nickname</span>
              <span className="personal-info-phone">{user.phone}</span>
            </div>

            <div className="personal-info-row personal-info-email-row">
              <label className="personal-info-label" htmlFor="personal-info-email">Email</label>
              <input
                id="personal-info-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-label="Email, facultatif"
                data-testid="input-personal-info-email"
              />
            </div>

            <button
              type="submit"
              className="personal-info-save"
              disabled={saveEmailMutation.isPending}
              data-testid="button-save-personal-info"
            >
              {saveEmailMutation.isPending ? (
                <span className="personal-info-saving">
                  <Loader2 aria-hidden="true" />
                  …
                </span>
              ) : (
                "Save"
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

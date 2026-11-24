import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ChevronRight,
  Loader2,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ADMIN_PATH } from "@/lib/admin-path";
import GiftCodeModal from "@/components/gift-code-modal";
import "./account.css";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type AccountAction = {
  label: string;
  icon: string;
  onSelect: () => void;
  badge?: string;
};

interface TeamStats {
  totalCommission?: string | number | null;
}

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [showPinModal, setShowPinModal] = useState(false);
  const [showGiftCodeModal, setShowGiftCodeModal] = useState(
    () => new URLSearchParams(window.location.search).get("giftCode") === "open",
  );
  const [adminPin, setAdminPin] = useState("");
  const {
    data: teamStats,
    isLoading: commissionsLoading,
    isError: commissionsError,
  } = useQuery<TeamStats>({
    queryKey: ["/api/team/stats"],
    enabled: Boolean(user),
  });

  const verifyPinMutation = useMutation({
    mutationFn: async (pin: string) => {
      const response = await apiRequest("POST", "/api/admin/verify-pin", { pin });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Code PIN incorrect");
      }
      return response.json();
    },
    onSuccess: () => {
      setShowPinModal(false);
      setAdminPin("");
      navigate(ADMIN_PATH);
    },
    onError: (error: Error) => toast({ title: error.message, variant: "destructive" }),
  });

  if (!user) return null;

  const formatFcfa = (value: string | number | null | undefined) => {
    const amount = Number(value || 0);
    return `${new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0)} FCFA`;
  };

  const showComingSoon = (feature: string) => {
    toast({ title: "Bientôt disponible", description: `${feature} sera bientôt disponible.` });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch {
      toast({
        title: "Déconnexion impossible",
        description: "Veuillez réessayer dans un instant.",
        variant: "destructive",
      });
    }
  };

  const handleAdminClick = () => {
    if (user.isAdminPasswordRequired === false) {
      navigate(ADMIN_PATH);
      return;
    }
    setShowPinModal(true);
  };

  const handleRolePanelClick = () => {
    if (user.isBanker) {
      navigate("/banker");
      return;
    }
    handleAdminClick();
  };

  const handleInstall = async () => {
    const installPrompt = (window as Window & {
      _installPrompt?: BeforeInstallPromptEvent | null;
    })._installPrompt;
    if (!installPrompt) {
      toast({
        title: "Installation indisponible",
        description: "Ouvrez ce site dans un navigateur compatible pour l’installer.",
      });
      return;
    }
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      toast({
        title: "Installation non disponible",
        description: "Vous pourrez réessayer depuis le menu de votre navigateur.",
      });
    } finally {
      (window as Window & { _installPrompt?: BeforeInstallPromptEvent | null })._installPrompt = null;
    }
  };

  const handleGiftCodeModalChange = (open: boolean) => {
    setShowGiftCodeModal(open);
    if (!open && new URLSearchParams(window.location.search).get("giftCode") === "open") {
      navigate("/account", { replace: true });
    }
  };

  const accountActions: AccountAction[] = [
    { label: "Informations", icon: "/account-icons/contact.png", badge: "i", onSelect: () => showComingSoon("Les informations du compte") },
    { label: "Informations personnelles", icon: "/account-icons/about.png", onSelect: () => showComingSoon("Les informations personnelles") },
    { label: "Relevé du solde", icon: "/account-icons/statement.png", onSelect: () => navigate("/history") },
    { label: "Chasse au trésor", icon: "/account-icons/gift.png", onSelect: () => setShowGiftCodeModal(true) },
    { label: "Historique des dépôts", icon: "/account-icons/deposit.png", onSelect: () => navigate("/deposit-history") },
    { label: "Historique des retraits", icon: "/account-icons/withdraw.png", onSelect: () => navigate("/withdrawal-history") },
    { label: "Mon équipe", icon: "/account-icons/team.png", onSelect: () => navigate("/team") },
    { label: "Banque", icon: "/account-icons/bank-card.png", onSelect: () => navigate("/wallet") },
    { label: "Mes commandes", icon: "/account-icons/statement.png", onSelect: () => navigate("/orders") },
    { label: "Changer le mot de passe", icon: "/account-icons/password.png", onSelect: () => navigate("/change-password") },
    { label: "Profil de l’entreprise", icon: "/account-icons/about.png", onSelect: () => navigate("/about") },
  ];

  const memberCode = user.referralCode || "—";
  const commissionValue = teamStats?.totalCommission;
  const commissionAmount = commissionValue === null || commissionValue === undefined || commissionValue === ""
    ? "—"
    : formatFcfa(commissionValue);

  return (
    <main className="account-page">
      <div className="account-shell">
        <header className="account-identity">
          <div className="account-identity-copy">
            <h1>Mon compte</h1>
            <p className="account-phone">{user.phone}</p>
            <p className="account-member-id"><span>ID :</span> {memberCode}</p>
          </div>
          <button
            type="button"
            className={`account-logo${user.isAdmin || user.isBanker ? " is-admin-access" : ""}`}
            onClick={user.isAdmin || user.isBanker ? handleRolePanelClick : undefined}
            aria-label={user.isBanker ? "Accéder à l’espace banquier" : user.isAdmin ? "Accéder à l’administration" : "BCB Farm"}
            tabIndex={user.isAdmin || user.isBanker ? 0 : -1}
          >
            <img src="/bcb-farm-logo.png" alt="" />
          </button>
        </header>

        <section className="account-balance-overview" aria-label="Résumé du compte">
          <div className="account-balance-main">
            <span>Solde du compte</span>
            <strong>{formatFcfa(user.balance)}</strong>
          </div>
          <div className="account-balance-stats">
            <div className="account-balance-stat">
              <span>Revenus de la ferme</span>
              <strong>{formatFcfa(user.totalEarnings)}</strong>
            </div>
            <div className="account-balance-stat">
              <span>Revenus des commissions</span>
              <strong aria-label={commissionsLoading ? "Chargement des commissions" : commissionsError ? "Commissions indisponibles" : undefined}>
                {commissionsLoading || commissionsError ? "—" : commissionAmount}
              </strong>
            </div>
          </div>
        </section>

        <section className="account-transactions" aria-labelledby="account-transactions-title">
          <h2 id="account-transactions-title">Dépôt et retrait</h2>
          <div className="account-transaction-actions">
            <button type="button" onClick={() => navigate("/deposit")} aria-label="Effectuer un dépôt">
              <span className="account-transaction-icon"><img src="/account-icons/deposit.png" alt="" /></span>
              <span>Recharger</span>
            </button>
            <button type="button" onClick={() => navigate("/withdrawal")} aria-label="Effectuer un retrait">
              <span className="account-transaction-icon"><img src="/account-icons/withdraw.png" alt="" /></span>
              <span>Retirer</span>
            </button>
          </div>
        </section>

        <a className="account-promo" href="/orders" aria-label="Découvrir nos élevages et nos offres">
          <img src="/bcb-farm-home/banner-poultry.jpg" alt="Élevage de volailles BCB Farm" />
          <span className="account-promo-shade" aria-hidden="true" />
          <span className="account-promo-copy">
            <strong>Au cœur de nos élevages</strong>
            <span>Découvrez les offres BCB Farm</span>
          </span>
          <span className="account-promo-cta">Découvrir <ChevronRight aria-hidden="true" /></span>
        </a>

        <section className="account-management" aria-label="Gestion du compte">
          {accountActions.map(({ label, icon, onSelect, badge }, index) => (
            <button
              className="account-management-item"
              key={label}
              type="button"
              onClick={onSelect}
              data-testid={`account-action-${index}`}
            >
              <span className={`account-management-icon tone-${index % 5}`} aria-hidden="true">
                <img src={icon} alt="" />
              </span>
              <span className="account-management-label">{label}</span>
              {badge && <span className="account-info-badge" aria-hidden="true">{badge}</span>}
              <ChevronRight className="account-management-chevron" aria-hidden="true" />
            </button>
          ))}
        </section>

        <section className="account-more" aria-label="Autres options">
          <button type="button" onClick={() => void handleInstall()}>
            <img src="/account-icons/download.png" alt="" aria-hidden="true" /><span>Télécharger l’application</span><ChevronRight aria-hidden="true" />
          </button>
          <button type="button" onClick={() => void handleLogout()}>
            <LogOut aria-hidden="true" /><span>Se déconnecter</span><ChevronRight aria-hidden="true" />
          </button>
        </section>
      </div>

      <Dialog open={showPinModal} onOpenChange={setShowPinModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">Code d’accès administrateur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-center text-sm text-muted-foreground">
              Saisissez votre code PIN pour accéder à l’administration.
            </p>
            <Input
              type="password"
              value={adminPin}
              onChange={(event) => setAdminPin(event.target.value)}
              placeholder="Code PIN"
              aria-label="Code PIN administrateur"
              className="text-center text-2xl tracking-widest"
              maxLength={8}
              data-testid="input-admin-pin"
            />
            <Button
              onClick={() => {
                if (adminPin.length < 4) {
                  toast({ title: "Le code PIN doit contenir au moins 4 caractères", variant: "destructive" });
                  return;
                }
                verifyPinMutation.mutate(adminPin);
              }}
              disabled={verifyPinMutation.isPending || adminPin.length < 4}
              className="w-full bg-[#17845B] hover:bg-[#126746]"
              data-testid="button-verify-pin"
            >
              {verifyPinMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <GiftCodeModal open={showGiftCodeModal} onOpenChange={handleGiftCodeModalChange} />
    </main>
  );
}

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ChevronRight,
  Loader2,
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
  greenIcon?: boolean;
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
        throw new Error(data.message || "Incorrect PIN");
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
    return `${new Intl.NumberFormat("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0)} PHP`;
  };

  const showComingSoon = (feature: string) => {
    toast({ title: "Coming soon", description: `${feature} will be available soon.` });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch {
      toast({
        title: "Could not log out",
        description: "Please try again in a moment.",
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
        title: "Installation unavailable",
        description: "Open this site in a compatible browser to install it.",
      });
      return;
    }
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      toast({
        title: "Installation unavailable",
        description: "You can try again from your browser menu.",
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
    { label: "Announcements", icon: "/account-icons/announcement.png", onSelect: () => navigate("/announcements") },
    { label: "Personal information", icon: "/account-icons/wallet.png", onSelect: () => navigate("/personal-info") },
    { label: "Balance history", icon: "/account-icons/record.png", onSelect: () => navigate("/history") },
    { label: "Deposit history", icon: "/account-icons/cards.png", onSelect: () => navigate("/deposit-history") },
    { label: "Withdrawal history", icon: "/account-icons/income.png", onSelect: () => navigate("/withdrawal-history") },
    { label: "My team", icon: "/account-icons/team-new.png", onSelect: () => navigate("/my-team") },
    { label: "Withdrawal account", icon: "/account-icons/bank-new.png", onSelect: () => navigate("/wallet") },
    { label: "My orders", icon: "/account-icons/cards.png", onSelect: () => navigate("/orders") },
    { label: "Change password", icon: "/account-icons/record.png", onSelect: () => navigate("/change-password") },
    { label: "Company profile", icon: "/account-icons/bank-new.png", onSelect: () => navigate("/about") },
    { label: "Customer support", icon: "/account-icons/service-online.png", onSelect: () => navigate("/service"), greenIcon: true },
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
            <h1>My account</h1>
            <p className="account-phone">{user.phone}</p>
            <p className="account-member-id"><span>ID :</span> {memberCode}</p>
          </div>
          <button
            type="button"
            className={`account-logo${user.isAdmin || user.isBanker ? " is-admin-access" : ""}`}
            onClick={user.isAdmin || user.isBanker ? handleRolePanelClick : undefined}
            aria-label={user.isBanker ? "Open banker workspace" : user.isAdmin ? "Open administration" : "BCB Farm"}
            tabIndex={user.isAdmin || user.isBanker ? 0 : -1}
          >
            <img src="/bcb-farm-logo.png" alt="" />
          </button>
        </header>

        <section className="account-balance-overview" aria-label="Account summary">
          <div className="account-balance-stat account-balance-main">
            <span>Account balance</span>
            <strong>{formatFcfa(user.balance)}</strong>
          </div>
          <div className="account-balance-stat">
            <span>Product earnings</span>
            <strong>{formatFcfa(user.totalEarnings)}</strong>
          </div>
          <div className="account-balance-stat">
            <span>Referral commissions</span>
            <strong aria-label={commissionsLoading ? "Loading commissions" : commissionsError ? "Commissions unavailable" : undefined}>
              {commissionsLoading || commissionsError ? "—" : commissionAmount}
            </strong>
          </div>
        </section>

        <section className="account-transactions" aria-labelledby="account-transactions-title">
          <h2 id="account-transactions-title">Deposits and withdrawals</h2>
          <div className="account-transaction-actions">
            <button type="button" onClick={() => navigate("/deposit")} aria-label="Make a deposit">
              <span className="account-transaction-icon"><img src="/account-icons/deposit-action.png" alt="" /></span>
              <span>Deposit</span>
            </button>
            <button type="button" onClick={() => navigate("/withdrawal")} aria-label="Make a withdrawal">
              <span className="account-transaction-icon is-withdrawal"><img src="/account-icons/withdraw-action.png" alt="" /></span>
              <span>Withdraw</span>
            </button>
          </div>
        </section>

        <a className="account-promo" href="/orders" aria-label="View BCB Farm offers">
          <img src="/bcb-farm-home/banner-poultry.jpg" alt="BCB Farm poultry farming" />
        </a>

        <section className="account-management" aria-label="Account management">
          {accountActions.map(({ label, icon, onSelect, badge, greenIcon }, index) => (
            <button
              className="account-management-item"
              key={label}
              type="button"
              onClick={onSelect}
              data-testid={`account-action-${index}`}
            >
              <span className={`account-management-icon${greenIcon ? " is-service" : ""}`} aria-hidden="true">
                <img src={icon} alt="" />
              </span>
              <span className="account-management-label">{label}</span>
              {badge && <span className="account-info-badge" aria-hidden="true">{badge}</span>}
              <ChevronRight className="account-management-chevron" aria-hidden="true" />
            </button>
          ))}
        </section>

        <section className="account-more" aria-label="More options">
          <button type="button" onClick={() => void handleInstall()}>
            <img src="/account-icons/robot.png" alt="" aria-hidden="true" /><span>Install the app</span><ChevronRight aria-hidden="true" />
          </button>
          <button type="button" onClick={() => void handleLogout()}>
            <img src="/account-icons/logout.png" alt="" aria-hidden="true" /><span>Log out</span><ChevronRight aria-hidden="true" />
          </button>
        </section>
      </div>

      <Dialog open={showPinModal} onOpenChange={setShowPinModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center">Administrator access code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-center text-sm text-muted-foreground">
              Enter your PIN to open administration.
            </p>
            <Input
              type="password"
              value={adminPin}
              onChange={(event) => setAdminPin(event.target.value)}
              placeholder="PIN"
              aria-label="Administrator PIN"
              className="text-center text-2xl tracking-widest"
              maxLength={8}
              data-testid="input-admin-pin"
            />
            <Button
              onClick={() => {
                if (adminPin.length < 4) {
                  toast({ title: "The PIN must contain at least 4 characters.", variant: "destructive" });
                  return;
                }
                verifyPinMutation.mutate(adminPin);
              }}
              disabled={verifyPinMutation.isPending || adminPin.length < 4}
              className="w-full bg-[#17845B] hover:bg-[#126746]"
              data-testid="button-verify-pin"
            >
              {verifyPinMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <GiftCodeModal open={showGiftCodeModal} onOpenChange={handleGiftCodeModalChange} />
    </main>
  );
}

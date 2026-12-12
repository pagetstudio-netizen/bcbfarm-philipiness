import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { buildReferralLink } from "@/lib/referral-link";
import "./team.css";

interface TeamStats {
  level1Count?: number;
  level2Count?: number;
  level3Count?: number;
  totalCommission?: number;
}

type TeamStatsKey = keyof TeamStats;

const finiteValue = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const formatCount = (value: number | null) =>
  value === null ? "—" : Math.round(value).toLocaleString("en-PH");

const formatMoney = (value: number | null) =>
  value === null
    ? "—"
    : `${new Intl.NumberFormat("en-PH", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value)} PHP`;

export default function TeamPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const referralCode = user?.referralCode?.trim() || "";

  const invitationLink = useMemo(() => {
    if (!referralCode || typeof window === "undefined") return "";
    return buildReferralLink(window.location.origin, referralCode);
  }, [referralCode]);

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useQuery<TeamStats>({
    queryKey: ["/api/team/stats"],
  });

  const {
    data: settings,
    isError: settingsError,
  } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings"],
  });

  if (!user) return null;

  const countKeys: TeamStatsKey[] = ["level1Count", "level2Count", "level3Count"];
  const levelCounts = countKeys.map((key) => finiteValue(stats?.[key]));
  const teamCount =
    levelCounts.every((count) => count !== null)
      ? levelCounts.reduce<number>((total, count) => total + (count ?? 0), 0)
      : null;
  const totalCommission = finiteValue(stats?.totalCommission);

  const copyInvitationLink = async () => {
    if (!invitationLink) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(invitationLink);
      } else {
        throw new Error("Clipboard unavailable");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
      toast({
        title: "Link copied",
        description: "Your invitation link was copied. You can now share it.",
      });
    } catch {
      try {
        const field = document.createElement("textarea");
        field.value = invitationLink;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        let succeeded = false;
        try {
          field.select();
          succeeded = document.execCommand("copy");
        } finally {
          field.remove();
        }
        if (!succeeded) throw new Error("Copie impossible");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
        toast({
          title: "Link copied",
          description: "Your invitation link was copied. You can now share it.",
        });
      } catch {
        toast({
          title: "Copie impossible",
          description: "Could not copy the link automatically. Select it and copy it manually.",
          variant: "destructive",
        });
      }
    }
  };

  const depositCommissionRate = settings
    ? finiteValue(settings.depositCommissionLevel1 ?? "5")
    : null;
  const formattedDepositCommissionRate =
    depositCommissionRate === null
      ? null
      : new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2 })
          .format(depositCommissionRate);

  return (
    <main className="team-page">
      <div className="team-page-shell">
        <section className="team-summary" aria-labelledby="team-title">
          <div className="team-summary-inset">
            <h1 className="team-visually-hidden" id="team-title">My team</h1>
            <div className="team-stat">
              {statsLoading ? (
                <span className="team-stat-value team-skeleton" aria-label="Loading" />
              ) : (
                <strong className="team-stat-value" data-testid="team-member-count">
                  {formatCount(teamCount)}
                </strong>
              )}
              <span className="team-stat-label">Team size</span>
            </div>
            <span className="team-stat-divider" aria-hidden="true" />
            <div className="team-stat">
              {statsLoading ? (
                <span className="team-stat-value team-skeleton" aria-label="Loading" />
              ) : (
                <strong className="team-stat-value" data-testid="team-total-commission">
                  {formatMoney(totalCommission)}
                </strong>
              )}
              <span className="team-stat-label">Revenu total</span>
            </div>
          </div>
        </section>

        {statsError && (
          <div className="team-data-error" role="alert">
            <p>Your team information is not available right now.</p>
            <button type="button" onClick={() => void refetchStats()}>
              Try again
            </button>
          </div>
        )}

        {settingsError && (
          <p className="team-settings-note" role="status">
            The deposit commission rate is not available right now.
          </p>
        )}

        <section className="team-referral" aria-labelledby="team-referral-title">
          <div className="team-referral-copy">
            <h2 id="team-referral-title">Code d&apos;invitation de compte</h2>
            <strong className="team-referral-code">
              {referralCode || "Code unavailable"}
            </strong>
          </div>
          <button
            className="team-copy-button"
            type="button"
            onClick={() => void copyInvitationLink()}
            disabled={!invitationLink}
            aria-label={copied ? "Link copied" : "Copy invitation link"}
          >
            <span>{copied ? "Link copied" : "Copy link"}</span>
          </button>
        </section>

        <section className="team-guide" aria-labelledby="team-guide-title">
          <h2 id="team-guide-title">
            Earn rewards by inviting friends to BCB Farm:
          </h2>
          <ol>
            <li>
              Copy your referral link and share it with friends who may want to join.
            </li>
            <li>
              Your referral rewards follow the current program rules shown in the app.
            </li>
            <li>
              A referral qualifies for commission only after their first paid stable-product purchase.
            </li>
            <li>
              {formattedDepositCommissionRate === null
                ? "Current reward rates are set by the administrator."
                : `The configured deposit commission rate is ${formattedDepositCommissionRate}%.`}
            </li>
            <li>
              Paid stable-product purchases may also qualify for a wheel turn under the program rules.
            </li>
            <li>
              Check the rewards and product pages for the current terms and eligibility.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}

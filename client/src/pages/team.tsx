import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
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
  value === null ? "—" : Math.round(value).toLocaleString("fr-FR");

const formatMoney = (value: number | null) =>
  value === null
    ? "—"
    : `${new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(value)} FCFA`;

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
        throw new Error("Clipboard indisponible");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
      toast({
        title: "Lien copié",
        description: "Votre lien d’invitation est prêt à être partagé.",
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
          title: "Lien copié",
          description: "Votre lien d’invitation est prêt à être partagé.",
        });
      } catch {
        toast({
          title: "Copie impossible",
          description: "Sélectionnez le lien affiché pour le copier manuellement.",
          variant: "destructive",
        });
      }
    }
  };

  const rates = [1, 2, 3].map((level) => {
    const rate = finiteValue(settings?.[`level${level}Commission`]);
    return rate === null
      ? `N${level} : taux configuré`
      : `N${level} : ${new Intl.NumberFormat("fr-FR", {
          maximumFractionDigits: 2,
        }).format(rate)} %`;
  });

  return (
    <main className="team-page">
      <div className="team-page-shell">
        <section className="team-summary" aria-labelledby="team-title">
          <div className="team-summary-inset">
            <h1 className="team-visually-hidden" id="team-title">Mon équipe</h1>
            <div className="team-stat">
              {statsLoading ? (
                <span className="team-stat-value team-skeleton" aria-label="Chargement" />
              ) : (
                <strong className="team-stat-value" data-testid="team-member-count">
                  {formatCount(teamCount)}
                </strong>
              )}
              <span className="team-stat-label">Taille de l&apos;équipe</span>
            </div>
            <span className="team-stat-divider" aria-hidden="true" />
            <div className="team-stat">
              {statsLoading ? (
                <span className="team-stat-value team-skeleton" aria-label="Chargement" />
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
            <p>Les résultats de votre équipe ne sont pas disponibles pour le moment.</p>
            <button type="button" onClick={() => void refetchStats()}>
              Réessayer
            </button>
          </div>
        )}

        {settingsError && (
          <p className="team-settings-note" role="status">
            Les taux par niveau ne peuvent pas être affichés actuellement.
          </p>
        )}

        <section className="team-referral" aria-labelledby="team-referral-title">
          <div className="team-referral-copy">
            <h2 id="team-referral-title">Code d&apos;invitation de compte</h2>
            <strong className="team-referral-code">
              {referralCode || "Code indisponible"}
            </strong>
          </div>
          <button
            className="team-copy-button"
            type="button"
            onClick={() => void copyInvitationLink()}
            disabled={!invitationLink}
            aria-label={copied ? "Lien copié" : "Copier le lien d’invitation"}
          >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            <span>{copied ? "Lien copié" : "Copier le lien"}</span>
          </button>
        </section>

        <section className="team-guide" aria-labelledby="team-guide-title">
          <h2 id="team-guide-title">
            Faites la promotion de votre ferme pour un revenu supplémentaire :
          </h2>
          <ol>
            <li>
              Copiez votre lien d&apos;invitation et partagez-le avec vos proches. Ils
              pourront l&apos;utiliser lors de la création de leur compte.
            </li>
            <li>
              Un achat payé d&apos;un produit stable, hors produit attribué par un
              administrateur, donne un tour à l&apos;acheteur. Son parrain en reçoit un
              uniquement lors de son premier achat payé d&apos;un produit stable. Les
              produits gratuits et les produits d&apos;activité ne donnent pas de tour;
              un administrateur peut aussi en attribuer.
            </li>
            <li>
              La commission est versée uniquement sur le premier achat payé d&apos;un
              produit stable par votre filleul. Le taux appliqué dépend du niveau et
              des paramètres en vigueur.
            </li>
            <li>
              Les taux affichés pour les niveaux de votre équipe sont configurables :
              {` ${rates.join(" · ")}.`}
            </li>
            <li>
              Les achats suivants ne génèrent pas de commission de parrainage. Aucun
              revenu journalier récurrent n&apos;est promis par ce programme.
            </li>
            <li>
              Consultez les résultats réels de votre équipe dans le résumé ci-dessus.
              Les commissions dépendent des achats éligibles et des taux configurés.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}

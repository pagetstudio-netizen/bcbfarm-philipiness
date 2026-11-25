import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import "./my-team.css";

interface TeamStats {
  level1Count?: number | string | null;
  level2Count?: number | string | null;
  level3Count?: number | string | null;
  totalCommission?: number | string | null;
  level1Commission?: number | string | null;
  level2Commission?: number | string | null;
  level3Commission?: number | string | null;
}

type LevelCardProps = {
  level: 1 | 2 | 3;
  count: number | null;
  commission: number | null;
};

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
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value)}`;

function LevelCard({ level, count, commission }: LevelCardProps) {
  const levelTitle =
    level === 1 ? "Revenus des utilisateurs" : "Revenus de l’équipe";

  return (
    <section
      className={`account-team-level account-team-level-${level}`}
      aria-labelledby={`account-team-level-title-${level}`}
      data-testid={`team-level-${level}`}
    >
      <header className="account-team-level-header">
        <h2 id={`account-team-level-title-${level}`}>{levelTitle}</h2>
        <span>Niveau {level}</span>
      </header>

      <div className="account-team-level-stats">
        <div className="account-team-level-stat">
          <strong data-testid={`team-level-${level}-members`}>
            {formatCount(count)}
          </strong>
          <span>Membres</span>
        </div>
        <span className="account-team-level-divider" aria-hidden="true" />
        <div className="account-team-level-stat">
          <strong data-testid={`team-level-${level}-commission`}>
            {formatMoney(commission)}
          </strong>
          <span>Revenu de commission</span>
        </div>
      </div>

      <footer className="account-team-level-footer">
        <Link
          href={`/team-details?level=${level}&from=account`}
          className="account-team-more"
          aria-label={`Détails de vos filleuls, niveau ${level}`}
          data-testid={`team-level-${level}-more`}
        >
          Détails de vos filleuls
        </Link>
      </footer>
    </section>
  );
}

export default function MyTeamPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const {
    data: stats,
    isLoading,
    isError,
    refetch,
  } = useQuery<TeamStats>({
    queryKey: ["/api/team/stats"],
    enabled: Boolean(user),
  });

  if (!user) return null;

  const counts = [
    finiteValue(stats?.level1Count),
    finiteValue(stats?.level2Count),
    finiteValue(stats?.level3Count),
  ];
  const teamCount = counts.every((count) => count !== null)
    ? counts.reduce<number>((total, count) => total + (count ?? 0), 0)
    : null;
  const totalCommission = finiteValue(stats?.totalCommission);
  const levels: LevelCardProps[] = [
    {
      level: 1,
      count: counts[0],
      commission: finiteValue(stats?.level1Commission),
    },
    {
      level: 2,
      count: counts[1],
      commission: finiteValue(stats?.level2Commission),
    },
    {
      level: 3,
      count: counts[2],
      commission: finiteValue(stats?.level3Commission),
    },
  ];

  return (
    <main className="account-team-page">
      <header className="account-team-header">
        <button
          type="button"
          className="account-team-back"
          onClick={() => navigate("/account")}
          aria-label="Retour au compte"
          data-testid="button-back-account-team"
        >
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </button>
        <h1>Mon équipe</h1>
      </header>

      <div className="account-team-content">
        <section className="account-team-summary" aria-label="Résumé de l’équipe">
          <div className="account-team-summary-stat">
            <strong data-testid="team-member-count">
              {isLoading ? "—" : formatCount(teamCount)}
            </strong>
            <span>Taille de l&apos;équipe</span>
          </div>
          <span className="account-team-summary-divider" aria-hidden="true" />
          <div className="account-team-summary-stat">
            <strong data-testid="team-total-commission">
              {isLoading ? "—" : formatMoney(totalCommission)}
            </strong>
            <span>Revenu total</span>
          </div>
          <ChevronDown className="account-team-summary-down" aria-hidden="true" />
        </section>

        {isError && (
          <div className="account-team-error" role="alert">
            <span>Les statistiques de votre équipe ne sont pas disponibles.</span>
            <button type="button" onClick={() => void refetch()}>
              Réessayer
            </button>
          </div>
        )}

        <div className="account-team-level-list">
          {levels.map((level) => (
            <LevelCard key={level.level} {...level} />
          ))}
        </div>
      </div>
    </main>
  );
}

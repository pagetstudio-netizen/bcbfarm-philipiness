import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import "./_group.css";
import "./Current.css";

interface TeamStats {
  level1Count: number;
  level2Count: number;
  level3Count: number;
  totalCommission: number;
}

const previewUser = { referralCode: "0JD8T2" };
const previewStats: TeamStats = {
  level1Count: 0,
  level2Count: 0,
  level3Count: 0,
  totalCommission: 0,
};
const previewSettings: Record<string, string> = {};

const formatCount = (value: number) => Math.round(value).toLocaleString("fr-FR");
const formatMoney = (value: number) =>
  `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)} FCFA`;

function buildReferralLink(origin: string, referralCode: string) {
  return `${origin.replace(/\/$/, "")}/#/pages/index/scotgold?invite=${encodeURIComponent(referralCode)}`;
}

const navigation = [
  { label: "Accueil", icon: "nav-home.png" },
  { label: "Commande", icon: "nav-orders.png" },
  { label: "Jeu", icon: "nav-game.png", isGame: true },
  { label: "Partage", icon: "nav-share-active.png", active: true },
  { label: "Compte", icon: "nav-account.png" },
];

export function Current() {
  const [copied, setCopied] = useState(false);
  const referralCode = previewUser.referralCode;
  const invitationLink = useMemo(
    () => buildReferralLink(window.location.origin, referralCode),
    [referralCode],
  );

  const copyInvitationLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(invitationLink);
      } else {
        const field = document.createElement("textarea");
        field.value = invitationLink;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copiedSuccessfully = document.execCommand("copy");
        field.remove();
        if (!copiedSuccessfully) throw new Error("Copie impossible");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const teamCount =
    previewStats.level1Count + previewStats.level2Count + previewStats.level3Count;
  const rates = [1, 2, 3].map((level) => {
    const rate = Number(previewSettings[`level${level}Commission`]);
    return Number.isFinite(rate)
      ? `N${level} : ${new Intl.NumberFormat("fr-FR", {
          maximumFractionDigits: 2,
        }).format(rate)} %`
      : `N${level} : taux configuré`;
  });

  return (
    <>
      <main className="team-page">
        <div className="team-page-shell">
          <section className="team-summary" aria-label="Résumé de l’équipe">
            <div className="team-summary-inset">
              <div className="team-stat">
                <strong className="team-stat-value">{formatCount(teamCount)}</strong>
                <span className="team-stat-label">Taille de l&apos;équipe</span>
              </div>
              <span className="team-stat-divider" aria-hidden="true" />
              <div className="team-stat">
                <strong className="team-stat-value">
                  {formatMoney(previewStats.totalCommission)}
                </strong>
                <span className="team-stat-label">Revenu total</span>
              </div>
            </div>
          </section>

          <section className="team-referral" aria-labelledby="team-referral-title">
            <div className="team-referral-copy">
              <h2 id="team-referral-title">Code d&apos;invitation de compte</h2>
              <strong className="team-referral-code">{referralCode}</strong>
            </div>
            <button
              className="team-copy-button"
              type="button"
              onClick={() => void copyInvitationLink()}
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
      <nav className="bcb-share-preview-nav" aria-label="Navigation principale">
        <div className="bcb-share-preview-nav-inner">
          {navigation.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={item.isGame ? "is-game" : ""}
            >
              <img
                src={`/__mockup/images/bcb-farm-share/navigation/${item.icon}`}
                alt=""
                className={item.isGame ? "is-game" : ""}
              />
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

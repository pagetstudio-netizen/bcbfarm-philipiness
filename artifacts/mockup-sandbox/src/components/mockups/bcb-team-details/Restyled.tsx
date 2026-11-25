import { ChevronLeft, Menu } from "lucide-react";
import "./_group.css";
import "./Restyled.css";

const members = [
  { id: 1, phone: "******1295", directReferralCount: 0, totalInvested: "230,00" },
  { id: 2, phone: "******1123", directReferralCount: 0, totalInvested: "230,00" },
  { id: 3, phone: "******2208", directReferralCount: 0, totalInvested: "230,00" },
  { id: 4, phone: "******2794", directReferralCount: 0, totalInvested: "230,00" },
  { id: 5, phone: "******2890", directReferralCount: 0, totalInvested: "230,00" },
];

const navigation = [
  { label: "Accueil", image: "nav-home.png" },
  { label: "Commande", image: "nav-orders.png" },
  { label: "Jeu", image: "nav-game.png" },
  { label: "Partage", image: "nav-share-active.png", active: true },
  { label: "Compte", image: "nav-account.png" },
];

export function Restyled() {
  return (
    <div className="team-details-preview">
      <main className="team-details-page">
        <header className="team-details-header">
          <button type="button" className="team-details-back" aria-label="Retour à la page Partager">
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Détails de l’équipe LV1</h1>
        </header>

        <section className="team-details-cards" aria-label="Recharges du jour">
          <article className="team-details-stat-card">
            <Menu className="team-details-card-menu" aria-hidden="true" />
            <span className="team-details-stat-label">Recharge du jour</span>
            <strong className="team-details-stat-value">0,00 <small>FCFA</small></strong>
            <time className="team-details-stat-date">25-11-2026</time>
          </article>
          <article className="team-details-stat-card">
            <Menu className="team-details-card-menu" aria-hidden="true" />
            <span className="team-details-stat-label">Nombre de recharges</span>
            <strong className="team-details-stat-value">0</strong>
            <time className="team-details-stat-date">25-11-2026</time>
          </article>
        </section>

        <section className="team-details-members" aria-label="Filleuls du niveau 1">
          <div className="team-details-member-list">
            {members.map((member) => (
              <article className="team-details-member" key={member.id}>
                <div className="team-details-member-top">
                  <strong className="team-details-member-phone">{member.phone}</strong>
                  <span className="team-details-member-caption">Montant investi</span>
                </div>
                <div className="team-details-member-bottom">
                  <span className="team-details-member-size">
                    Taille de l’équipe : {member.directReferralCount}
                  </span>
                  <strong className="team-details-member-amount">{member.totalInvested} FCFA</strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <nav className="team-details-preview-nav" aria-label="Navigation principale">
        {navigation.map((item) => (
          <div className="team-details-preview-nav-item" key={item.label} aria-current={item.active ? "page" : undefined}>
            <img src={`/__mockup/images/bcb-farm-icons/${item.image}`} alt="" aria-hidden="true" />
            <span>{item.label}</span>
          </div>
        ))}
      </nav>
    </div>
  );
}

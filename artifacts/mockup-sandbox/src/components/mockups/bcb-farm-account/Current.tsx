import { useState } from "react";
import { ChevronRight, LogOut, X } from "lucide-react";
import "./_group.css";
import "./Current.css";

type AccountAction = {
  label: string;
  icon: string;
};

const accountActions: AccountAction[] = [
  { label: "Informations", icon: "contact.png" },
  { label: "Informations personnelles", icon: "about.png" },
  { label: "Relevé du solde", icon: "statement.png" },
  { label: "Chasse au trésor", icon: "gift.png" },
  { label: "Historique des dépôts", icon: "deposit.png" },
  { label: "Historique des retraits", icon: "withdraw.png" },
  { label: "Mon équipe", icon: "team.png" },
  { label: "Banque", icon: "bank-card.png" },
  { label: "Mes commandes", icon: "statement.png" },
  { label: "Changer le mot de passe", icon: "password.png" },
  { label: "Profil de l’entreprise", icon: "about.png" },
];

const accountIcon = (name: string) => `/__mockup/images/bcb-farm-account/icons/${name}`;

export default function BcbFarmAccountCurrent() {
  const [notice, setNotice] = useState("");
  const [giftDialogOpen, setGiftDialogOpen] = useState(false);

  const handleAction = (label: string) => {
    if (label === "Chasse au trésor") {
      setGiftDialogOpen(true);
      return;
    }
    setNotice(`Aperçu : ${label}`);
    window.setTimeout(() => setNotice(""), 2200);
  };

  return (
    <main className="account-page account-preview">
      <div className="account-shell">
        <header className="account-identity">
          <div className="account-identity-copy">
            <h1>Mon compte</h1>
            <p className="account-phone">Téléphone masqué</p>
            <p className="account-member-id"><span>ID :</span> —</p>
          </div>
          <div className="account-logo" aria-label="BCB Farm">
            <img src="/__mockup/images/bcb-farm-account/bcb-farm-logo.png" alt="BCB Farm" />
          </div>
        </header>

        <section className="account-balance-overview" aria-label="Résumé du compte">
          <div className="account-balance-main">
            <span>Solde du compte</span>
            <strong>0 FCFA</strong>
          </div>
          <div className="account-balance-stats">
            <div className="account-balance-stat">
              <span>Revenus de la ferme</span>
              <strong>0 FCFA</strong>
            </div>
            <div className="account-balance-stat">
              <span>Revenus des commissions</span>
              <strong>0 FCFA</strong>
            </div>
          </div>
        </section>

        <section className="account-transactions" aria-labelledby="account-transactions-title">
          <h2 id="account-transactions-title">Dépôt et retrait</h2>
          <div className="account-transaction-actions">
            <button type="button" onClick={() => handleAction("Recharger")}>
              <span className="account-transaction-icon">
                <img src={accountIcon("deposit-action.png")} alt="" />
              </span>
              <span>Recharger</span>
            </button>
            <button type="button" onClick={() => handleAction("Retirer")}>
              <span className="account-transaction-icon">
                <img src={accountIcon("withdraw-action.png")} alt="" />
              </span>
              <span>Retirer</span>
            </button>
          </div>
        </section>

        <button
          className="account-promo"
          type="button"
          onClick={() => handleAction("Les offres BCB Farm")}
          aria-label="Découvrir les offres BCB Farm"
        >
          <img
            src="/__mockup/images/bcb-farm-account/banner-poultry.jpg"
            alt="Élevage de volailles BCB Farm"
          />
        </button>

        <section className="account-management" aria-label="Gestion du compte">
          {accountActions.map(({ label, icon }, index) => (
            <button
              className="account-management-item"
              key={label}
              type="button"
              onClick={() => handleAction(label)}
            >
              <span className={`account-management-icon tone-${index % 5}`} aria-hidden="true">
                <img src={accountIcon(icon)} alt="" />
              </span>
              <span className="account-management-label">{label}</span>
              {index === 0 && <span className="account-info-badge" aria-hidden="true">i</span>}
              <ChevronRight className="account-management-chevron" aria-hidden="true" />
            </button>
          ))}
        </section>

        <section className="account-more" aria-label="Autres options">
          <button type="button" onClick={() => handleAction("Télécharger l’application")}>
            <img src={accountIcon("download.png")} alt="" aria-hidden="true" />
            <span>Télécharger l’application</span>
            <ChevronRight aria-hidden="true" />
          </button>
          <button type="button" onClick={() => handleAction("Se déconnecter")}>
            <LogOut aria-hidden="true" />
            <span>Se déconnecter</span>
            <ChevronRight aria-hidden="true" />
          </button>
        </section>
      </div>

      {notice && <div className="account-preview-notice" role="status">{notice}</div>}

      {giftDialogOpen && (
        <div className="account-preview-backdrop" onClick={() => setGiftDialogOpen(false)}>
          <section
            className="account-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-preview-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="account-preview-dialog-close"
              type="button"
              onClick={() => setGiftDialogOpen(false)}
              aria-label="Fermer"
            >
              <X aria-hidden="true" />
            </button>
            <h2 id="account-preview-dialog-title">Veuillez saisir la clé secrète</h2>
            <input aria-label="Clé secrète" />
            <div className="account-preview-dialog-actions">
              <button type="button" onClick={() => setGiftDialogOpen(false)}>Annuler</button>
              <button type="button" onClick={() => setGiftDialogOpen(false)}>D’accord</button>
            </div>
          </section>
        </div>
      )}

      <nav className="account-preview-nav" aria-label="Navigation principale">
        {[
          ["nav-home.png", "Accueil"],
          ["nav-orders.png", "Commande"],
          ["nav-game.png", "Jeu"],
          ["nav-share.png", "Partage"],
          ["nav-account-active.png", "Compte"],
        ].map(([icon, label]) => (
          <button type="button" key={label} aria-label={label}>
            <img src={`/__mockup/images/bcb-farm-account/navigation/${icon}`} alt="" />
          </button>
        ))}
      </nav>
    </main>
  );
}

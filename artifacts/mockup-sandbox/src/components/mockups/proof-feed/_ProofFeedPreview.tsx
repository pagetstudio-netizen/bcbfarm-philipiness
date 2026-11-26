import { Bird, CircleDot, ChevronLeft, Home, Share2, UserRound } from "lucide-react";

type ProofFeedPreviewProps = {
  variant: "current" | "updated";
};

export function ProofFeedPreview({ variant }: ProofFeedPreviewProps) {
  const updated = variant === "updated";

  return (
    <main className={`proof-preview proof-preview--${variant}`}>
      <header className="proof-preview-header">
        <div className="proof-preview-back">
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </div>
        <h1>Preuve</h1>
        <span />
      </header>

      <section className="proof-preview-content" aria-label="Captures et commentaires publiés">
        <article className="proof-preview-card">
          {updated && (
            <div className="proof-preview-meta">
              <img src="/__mockup/images/bcb-farm-logo.png" alt="" aria-hidden="true" />
              <span className="proof-preview-phone">+228***1234</span>
              <time className="proof-preview-date" dateTime="2026-11-26">2026-11-26</time>
            </div>
          )}

          {updated && <p className="proof-preview-comment">Meilleurs plateforme</p>}

          <div
            className={`proof-preview-capture proof-preview-capture--${variant}`}
            role="img"
            aria-label="Aperçu d’une capture de paiement"
          >
            <div className="proof-preview-receipt">
              <span>Message de paiement</span>
              <strong>Confirmation reçue</strong>
              <span className="proof-preview-receipt-line" />
              <span className="proof-preview-receipt-line" />
            </div>
          </div>

          {!updated && <p className="proof-preview-comment">Meilleurs plateforme</p>}
        </article>
      </section>

      <nav className="proof-preview-bottom-nav" aria-label="Navigation principale">
        <div className="proof-preview-nav-item proof-preview-nav-item--active"><Home /><span>Accueil</span></div>
        <div className="proof-preview-nav-item"><Bird /><span>Produits</span></div>
        <div className="proof-preview-wheel" aria-label="Jeu"><CircleDot /></div>
        <div className="proof-preview-nav-item"><Share2 /><span>Partage</span></div>
        <div className="proof-preview-nav-item"><UserRound /><span>Compte</span></div>
      </nav>
    </main>
  );
}

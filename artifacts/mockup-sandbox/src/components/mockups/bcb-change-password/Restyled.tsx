import { ChevronLeft } from "lucide-react";
import "./_group.css";
import "./Restyled.css";

export function Restyled() {
  return (
    <main className="change-password-screen">
      <div className="change-password-shell">
        <header className="change-password-header">
          <button
            type="button"
            className="change-password-back"
            aria-label="Retour au compte"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Changer le mot de passe</h1>
        </header>

        <section className="change-password-content" aria-label="Modification du mot de passe">
          <form className="change-password-form">
            <div className="change-password-field">
              <label htmlFor="current-password-preview">Ancien mot de passe</label>
              <input
                id="current-password-preview"
                type="password"
                autoComplete="current-password"
                aria-label="Mot de passe actuel"
                readOnly
              />
            </div>
            <div className="change-password-field">
              <label htmlFor="new-password-preview">Nouveau mot de passe</label>
              <input
                id="new-password-preview"
                type="password"
                autoComplete="new-password"
                aria-label="Nouveau mot de passe"
                readOnly
              />
            </div>
            <div className="change-password-field">
              <label htmlFor="confirm-password-preview">Re-mot de passe</label>
              <input
                id="confirm-password-preview"
                type="password"
                autoComplete="new-password"
                aria-label="Confirmer le nouveau mot de passe"
                readOnly
              />
            </div>
            <button type="button" className="change-password-submit">Confirmer</button>
          </form>
        </section>
      </div>
    </main>
  );
}

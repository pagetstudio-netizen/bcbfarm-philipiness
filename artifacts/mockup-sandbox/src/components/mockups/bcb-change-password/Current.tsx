import { ChevronLeft } from "lucide-react";
import "./_group.css";
import "./Current.css";

export function Current() {
  return (
    <main className="change-password-screen">
      <div className="change-password-shell">
        <button
          type="button"
          className="change-password-back"
          aria-label="Retour au compte"
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <img
          className="change-password-logo"
          src="/__mockup/images/bcb-change-password/bcb-farm-logo.png"
          alt="BCB Farm"
        />

        <section className="change-password-content" aria-label="Modification du mot de passe">
          <h1 className="change-password-sr-only">Changer le mot de passe</h1>
          <form className="change-password-form">
            <div className="change-password-field">
              <div className="change-password-field-heading">
                <img src="/__mockup/images/bcb-change-password/password.png" alt="" aria-hidden="true" />
                <label htmlFor="current-password-preview">Mot de passe actuel</label>
              </div>
              <input
                id="current-password-preview"
                type="password"
                autoComplete="current-password"
                placeholder="Saisir le mot de passe actuel"
                aria-label="Mot de passe actuel"
                readOnly
              />
            </div>
            <div className="change-password-field">
              <div className="change-password-field-heading">
                <img src="/__mockup/images/bcb-change-password/password.png" alt="" aria-hidden="true" />
                <label htmlFor="new-password-preview">Nouveau mot de passe</label>
              </div>
              <input
                id="new-password-preview"
                type="password"
                autoComplete="new-password"
                placeholder="Saisir le nouveau mot de passe"
                aria-label="Nouveau mot de passe"
                readOnly
              />
            </div>
            <div className="change-password-field">
              <div className="change-password-field-heading">
                <img src="/__mockup/images/bcb-change-password/password.png" alt="" aria-hidden="true" />
                <label htmlFor="confirm-password-preview">Confirmer le mot de passe</label>
              </div>
              <input
                id="confirm-password-preview"
                type="password"
                autoComplete="new-password"
                placeholder="Saisir à nouveau le mot de passe"
                aria-label="Confirmer le nouveau mot de passe"
                readOnly
              />
            </div>
            <button type="button" className="change-password-submit">Modifier</button>
          </form>
        </section>
      </div>
    </main>
  );
}

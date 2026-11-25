import { ChevronLeft, ChevronRight } from "lucide-react";
import "./_group.css";

export function CurrentWallet() {
  return (
    <main className="bcb-wallet-form">
      <div className="wallet-form-shell">
        <header className="wallet-form-header">
          <button type="button" className="wallet-form-back" aria-label="Retour">
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Compte de retrait</h1>
        </header>

        <form className="wallet-form-content">
          <div className="wallet-form-fields">
            <div className="wallet-form-field">
              <label htmlFor="wallet-account-name">Votre nom</label>
              <input
                id="wallet-account-name"
                autoComplete="name"
                placeholder="Saisir le nom du titulaire"
              />
            </div>

            <div className="wallet-form-field wallet-operator-field">
              <label id="wallet-operator-label">Nom banque</label>
              <button
                type="button"
                className="wallet-form-select"
                aria-label="Sélectionner un opérateur"
                aria-haspopup="listbox"
                aria-expanded="false"
              >
                <span>Choisir un opérateur</span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>

            <div className="wallet-form-field">
              <label htmlFor="wallet-account-number">Numéro de compte</label>
              <input
                id="wallet-account-number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="Saisir le numéro du compte"
              />
            </div>
          </div>

          <button type="button" className="wallet-form-submit">
            Confirmer
          </button>
        </form>
      </div>
    </main>
  );
}

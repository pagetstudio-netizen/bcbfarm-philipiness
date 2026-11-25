import { ChevronLeft } from "lucide-react";
import "./_group.css";
import { BottomNavigation } from "./BottomNavigation";

const withdrawalSettings = {
  minWithdrawal: 1500,
  withdrawalFee: 18,
  withdrawalStartHour: 9,
  withdrawalEndHour: 17,
  maxWithdrawalsPerDay: 1,
};

const savedWallet = {
  accountName: "Jean-Marc N’Djamena",
  accountNumber: "+235 66 12 34 56",
};

function formatWithdrawalAmount(value: number) {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function CurrentWithdrawal() {
  const balance = 20;
  const displayCurrency = "FCFA";

  return (
    <main className="bcb-withdrawal">
      <div className="withdraw-screen">
        <header className="withdraw-header">
          <a href="#account" className="withdraw-back" aria-label="Retour">
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </a>
          <h1 className="withdraw-page-title">Retrait</h1>
        </header>

        <section className="withdraw-balance-card" aria-label="Solde actuel">
          <span className="withdraw-balance-label">Solde actuel</span>
          <strong className="withdraw-balance-value">
            F {balance}
          </strong>
        </section>

        <section className="amount-panel" aria-label="Faire un retrait">
          <div className="withdraw-amount-heading">
            <span>Montant du retrait</span>
            <span>Actifs totaux</span>
          </div>

          <label className="amount-field">
            <span className="amount-currency">F</span>
            <input
              type="number"
              inputMode="numeric"
              min={withdrawalSettings.minWithdrawal}
              placeholder="Montant du retrait"
              aria-label="Montant de retrait"
            />
          </label>

          <button
            type="button"
            className="withdraw-account-button"
            aria-label={`Modifier le compte de retrait ${savedWallet.accountName}, ${savedWallet.accountNumber}`}
          >
            <span className="withdraw-account-entry">
              <span className="withdraw-account-entry-label">Nom du compte :</span>
              <span className="withdraw-account-entry-value">{savedWallet.accountName}</span>
            </span>
            <span className="withdraw-account-entry">
              <span className="withdraw-account-entry-label">Numéro :</span>
              <span className="withdraw-account-entry-value">{savedWallet.accountNumber}</span>
            </span>
          </button>

          <div className="amount-details" aria-live="polite">
            <span>Taxe de retrait : 0,00 {displayCurrency}</span>
            <span>Montant reçu : 0,00 {displayCurrency}</span>
          </div>

          <button type="button" className="submit">
            Retraits
          </button>

          <section className="instructions" aria-label="Instructions de retrait">
            <ol className="instructions-list">
              <li>
                Montant minimum de retrait :{" "}
                <strong>
                  {withdrawalSettings.minWithdrawal.toLocaleString("fr-FR")} {displayCurrency}
                </strong>
                .
              </li>
              <li>
                Frais de retrait : <strong>{withdrawalSettings.withdrawalFee} %</strong>.
              </li>
              <li>
                Les retraits sont disponibles de{" "}
                <strong>
                  {String(withdrawalSettings.withdrawalStartHour).padStart(2, "0")}h00 à{" "}
                  {String(withdrawalSettings.withdrawalEndHour).padStart(2, "0")}h00
                </strong>{" "}
                selon l’heure du Tchad.
              </li>
              <li>
                Vous pouvez effectuer jusqu’à{" "}
                <strong>{withdrawalSettings.maxWithdrawalsPerDay} demande(s) par jour</strong>.
              </li>
              <li>
                Vous devez disposer d’au moins un produit à gains quotidiens actif pour effectuer un
                retrait.
              </li>
            </ol>
          </section>
        </section>
      </div>
      <BottomNavigation />
    </main>
  );
}

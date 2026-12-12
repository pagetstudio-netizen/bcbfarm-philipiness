import { useEffect, type CSSProperties } from "react";
import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import "./checkin-game-visual.css";

interface CheckinGameVisualProps {
  labels: number[];
  wheelRotationDegrees: number;
  isSpinning: boolean;
  isClaiming: boolean;
  availableSpins: number;
  resultAmount: number | null;
  isLossResult: boolean;
  resultMessage: string | null;
  isNoSpinsModalOpen: boolean;
  errorMessage: string | null;
  onDismissNoSpins: () => void;
  onDismissResult: () => void;
  onPlay: () => void;
}

function formatPrize(amount: number) {
  return new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 })
    .format(amount)
    .replace(/[\u202f\u00a0]/g, "\u00a0");
}

const WHEEL_COLORS = ["#2458a3", "#80a6e9"];

export default function CheckinGameVisual({
  labels,
  wheelRotationDegrees,
  isSpinning,
  isClaiming,
  availableSpins,
  resultAmount,
  isLossResult,
  resultMessage,
  isNoSpinsModalOpen,
  errorMessage,
  onDismissNoSpins,
  onDismissResult,
  onPlay,
}: CheckinGameVisualProps) {
  const sliceAngle = labels.length ? 360 / labels.length : 360;
  const wheelBackground = labels.length
    ? `conic-gradient(from 0deg, ${labels
        .map((_, index) => {
          const start = index * sliceAngle;
          const end = (index + 1) * sliceAngle;
        return `${WHEEL_COLORS[index % WHEEL_COLORS.length]} ${start}deg ${end}deg`;
        })
        .join(", ")})`
    : "conic-gradient(#2458a3, #80a6e9, #2458a3)";
  const wheelStyle = {
    "--wheel-rotation": `${wheelRotationDegrees}deg`,
    "--wheel-background": wheelBackground,
  } as CSSProperties;

  const hasFreeSpins = availableSpins > 0;
  const actionDisabled = isSpinning || isClaiming;
  const actionDescription = !hasFreeSpins
    ? "Afficher les informations pour obtenir un tour de roue gratuit"
    : isClaiming
      ? "Confirmation du gain en cours"
      : isSpinning
        ? "La roue tourne"
        : `Play the prize wheel, ${availableSpins} free spin(s) available`;
  const statusMessage = isClaiming
    ? "Le serveur confirme le tirage…"
    : isSpinning
      ? "La roue tourne…"
      : hasFreeSpins
        ? `${availableSpins} free spin${availableSpins === 1 ? "" : "s"} available`
        : null;
  const dialogKind =
    resultAmount !== null || isLossResult
      ? "result"
      : isNoSpinsModalOpen
        ? "no-spins"
        : null;
  const dismissDialog = dialogKind === "result" ? onDismissResult : onDismissNoSpins;

  useEffect(() => {
    if (!dialogKind) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => {
      document.getElementById("fortune-wheel-dialog-close")?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismissDialog();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dialogKind, dismissDialog]);

  return (
    <main className="fortune-redesign">
      <div className="fortune-redesign__shell">
        <header className="fortune-redesign__intro">
          <Link
            href="/"
            className="fortune-redesign__back"
            aria-label="Back to home"
            data-testid="button-back"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </Link>
        </header>

        <section
          className={`fortune-redesign__stage${isSpinning ? " is-spinning" : ""}${isClaiming ? " is-claiming" : ""}`}
          aria-label="Jeu de la roue de la fortune"
        >
          <div className="fortune-redesign__wheel-side">
            <div className="fortune-redesign__wheel-frame">
              <div
                className={`fortune-redesign__wheel${!isSpinning && !isClaiming ? " is-idle" : ""}`}
                style={wheelStyle}
                role="group"
                aria-label={`Prize wheel with ${labels.map((amount) => `${formatPrize(amount)} PHP`).join(", ")}`}
              >
                <img
                  className="fortune-redesign__coin-art fortune-redesign__coin-art--one"
                  src="/fortune-wheel/coin-stack-1.png"
                  alt=""
                  aria-hidden="true"
                />
                <img
                  className="fortune-redesign__coin-art fortune-redesign__coin-art--two"
                  src="/fortune-wheel/coin-stack-2.png"
                  alt=""
                  aria-hidden="true"
                />
                <img
                  className="fortune-redesign__coin-art fortune-redesign__coin-art--three"
                  src="/fortune-wheel/coin-stack-2.png"
                  alt=""
                  aria-hidden="true"
                />
                <img
                  className="fortune-redesign__coin-art fortune-redesign__coin-art--four"
                  src="/fortune-wheel/coin-stack-1.png"
                  alt=""
                  aria-hidden="true"
                />
                {labels.map((amount, index) => {
                  const centerAngle = sliceAngle * (index + 0.5);
                  return (
                    <span
                      className="fortune-redesign__label"
                      key={`${amount}-${index}`}
                      style={
                        {
                          "--label-angle": `${centerAngle}deg`,
                          "--label-counter-angle": `${-centerAngle}deg`,
                        } as CSSProperties
                      }
                    >
                      <span className="fortune-redesign__label-content">
                        <span>{formatPrize(amount)}</span>
                        <small>PHP</small>
                      </span>
                    </span>
                  );
                })}
              </div>
              <img
                className="fortune-redesign__rim"
                src="/fortune-wheel/metal-rim.png"
                alt=""
                aria-hidden="true"
              />
              <button
                className={`fortune-redesign__go${!hasFreeSpins ? " is-unavailable" : ""}`}
                type="button"
                onClick={onPlay}
                disabled={actionDisabled}
                aria-label={actionDescription}
                aria-busy={isSpinning || isClaiming}
                aria-haspopup="dialog"
              >
                <img src="/fortune-wheel/go-button.png" alt="" aria-hidden="true" />
              </button>
            </div>
            <div className="fortune-redesign__status-wrap" aria-live="polite" role="status">
              {statusMessage ? (
                <p className="fortune-redesign__status">{statusMessage}</p>
              ) : (
                <div className="fortune-redesign__status-copy">
                  <p>Each paid stable-product purchase gives you one wheel spin.</p>
                  <p>You also get a spin when a referred user makes their first paid stable-product purchase.</p>
                </div>
              )}
              {isLossResult ? (
                <p className="fortune-redesign__result">
                  Aucun gain sur ce tour.
                </p>
              ) : resultAmount !== null ? (
                <p className="fortune-redesign__result">
                  Confirmed prize: <strong>{formatPrize(resultAmount)} PHP</strong>
                </p>
              ) : null}
            </div>
          </div>

          {errorMessage && (
            <p className="fortune-redesign__error" role="alert">
              {errorMessage}
            </p>
          )}
        </section>
      </div>
      {dialogKind && (
        <div className="fortune-wheel-modal-backdrop">
          <section
            className="fortune-wheel-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fortune-wheel-dialog-title"
            aria-describedby="fortune-wheel-dialog-description"
          >
            <div className="fortune-wheel-modal__content">
              <h2 id="fortune-wheel-dialog-title">
                {dialogKind === "result"
                  ? isLossResult
                    ? "No prize this time"
                    : "Success"
                  : "No spins available"}
              </h2>
              {dialogKind === "result" ? (
                <>
                  <p id="fortune-wheel-dialog-description" className="fortune-wheel-modal__message">
                    {resultMessage ||
                      (isLossResult
                        ? "Sorry, you did not win a prize this time."
                        : `You won PHP ${formatPrize(resultAmount ?? 0)}!`)}
                  </p>
                  <p className="fortune-wheel-modal__detail">
                    {isLossResult
                      ? "The wheel stopped between prize amounts. Nothing was credited."
                      : "Your prize was credited to your balance."}
                  </p>
                </>
              ) : (
                <>
                  <p id="fortune-wheel-dialog-description" className="fortune-wheel-modal__message">
                    Vous n'avez pas de tour gratuit disponible pour le moment.
                  </p>
                  <p className="fortune-wheel-modal__detail">
                    Each paid stable-product purchase gives you one wheel spin.
                  </p>
                  <p className="fortune-wheel-modal__detail">
                    You also get a spin when a referred user makes their first paid stable-product purchase.
                  </p>
                </>
              )}
            </div>
            <div className="fortune-wheel-modal__footer">
              <button
                id="fortune-wheel-dialog-close"
                type="button"
                onClick={dismissDialog}
                autoFocus
              >
                D’ACCORD
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

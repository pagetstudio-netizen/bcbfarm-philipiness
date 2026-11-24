import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import "./checkin-game-panel.css";

interface CheckinGamePanelProps {
  labels: number[];
  accountBalance: number;
  currencyLabel: string;
  invitationLink: string;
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

const DEMO_ACTIVITY = [
  { id: 1, phone: "+228****214583", amount: 100 },
  { id: 2, phone: "+228****630742", amount: 200 },
  { id: 3, phone: "+228****481926", amount: 300 },
  { id: 4, phone: "+228****597314", amount: 100 },
  { id: 5, phone: "+228****162805", amount: null },
  { id: 6, phone: "+228****735491", amount: 200 },
];

const WHEEL_COLORS = ["#f6d45c", "#fffdf5"];

function formatAmount(value: number) {
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatPrize(amount: number) {
  return formatAmount(amount).replace(/[\u202f\u00a0]/g, "\u00a0");
}

export default function CheckinGamePanel({
  labels,
  accountBalance,
  currencyLabel,
  invitationLink,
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
}: CheckinGamePanelProps) {
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isInvitationOpen, setIsInvitationOpen] = useState(false);
  const [isInvitationCopied, setIsInvitationCopied] = useState(false);
  const [invitationCopyError, setInvitationCopyError] = useState(false);
  const sliceAngle = labels.length ? 360 / labels.length : 360;
  const wheelBackground = labels.length
    ? `conic-gradient(from 0deg, ${labels
        .map((_, index) => {
          const start = index * sliceAngle;
          const end = (index + 1) * sliceAngle;
          return `${WHEEL_COLORS[index % WHEEL_COLORS.length]} ${start}deg ${end}deg`;
        })
        .join(", ")})`
    : "conic-gradient(#f6d45c, #fffdf5, #f6d45c)";
  const wheelStyle = {
    "--wheel-rotation": `${wheelRotationDegrees}deg`,
    "--wheel-background": wheelBackground,
  } as CSSProperties;

  const hasFreeSpins = availableSpins > 0;
  const actionDisabled = isSpinning || isClaiming;
  const actionDescription = isClaiming
    ? "Confirmation du tirage en cours"
    : isSpinning
      ? "La roue tourne"
      : hasFreeSpins
        ? `Jouer à la roue, ${availableSpins} tour${availableSpins === 1 ? "" : "s"} disponible${availableSpins === 1 ? "" : "s"}`
        : "Aucun tour disponible, consulter les règles du jeu";
  const statusMessage = isClaiming
    ? "Confirmation du tirage…"
    : isSpinning
      ? "La roue tourne…"
      : hasFreeSpins
        ? `${availableSpins} tour${availableSpins === 1 ? "" : "s"} gratuit${availableSpins === 1 ? "" : "s"} disponible${availableSpins === 1 ? "" : "s"}`
        : "Aucun tour gratuit disponible pour le moment.";

  const dialogKind =
    resultAmount !== null || isLossResult
      ? "result"
      : isNoSpinsModalOpen
        ? "no-spins"
        : null;
  const dismissDialog = () => {
    if (dialogKind === "result") {
      onDismissResult();
    } else {
      onDismissNoSpins();
    }
  };

  const copyInvitationLink = async () => {
    if (!invitationLink) {
      setInvitationCopyError(true);
      return;
    }

    setInvitationCopyError(false);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard indisponible");
      await navigator.clipboard.writeText(invitationLink);
    } catch {
      try {
        const field = document.createElement("textarea");
        field.value = invitationLink;
        field.setAttribute("readonly", "");
        field.setAttribute("aria-hidden", "true");
        field.style.position = "fixed";
        field.style.left = "-9999px";
        field.style.opacity = "0";
        document.body.appendChild(field);
        let copied = false;
        try {
          field.select();
          copied = document.execCommand("copy");
        } finally {
          field.remove();
        }
        if (!copied) throw new Error("Copie impossible");
      } catch {
        setInvitationCopyError(true);
        return;
      }
    }

    setIsInvitationCopied(true);
  };

  useEffect(() => {
    if (!dialogKind) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismissDialog();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dialogKind]);

  return (
    <main className="wheel-game-page">
      <div className="wheel-game-screen">
        <section className="wheel-game-stage" aria-label="Jeu de la roue de la fortune">
          <div className={`wheel-game-frame${isSpinning ? " is-spinning" : ""}`}>
            <div
              className={`wheel-game-wheel${!isSpinning && !isClaiming ? " is-idle" : ""}`}
              style={wheelStyle}
              role="group"
              aria-label={`Roue avec les montants ${labels.map((amount) => `${formatPrize(amount)} ${currencyLabel}`).join(", ")}`}
            >
              <img
                className="wheel-game-art wheel-game-art-sheep"
                src="/fortune-wheel/reference-sheep-cutout.png"
                alt=""
                aria-hidden="true"
              />
              <img
                className="wheel-game-art wheel-game-art-note wheel-game-art-note-one"
                src="/fortune-wheel/reference-banknote-cutout.png"
                alt=""
                aria-hidden="true"
              />
              <img
                className="wheel-game-art wheel-game-art-note wheel-game-art-note-two"
                src="/fortune-wheel/reference-banknote-cutout.png"
                alt=""
                aria-hidden="true"
              />
              <img
                className="wheel-game-art wheel-game-art-note wheel-game-art-note-three"
                src="/fortune-wheel/reference-banknote-cutout.png"
                alt=""
                aria-hidden="true"
              />
              <img
                className="wheel-game-art wheel-game-art-note wheel-game-art-note-four"
                src="/fortune-wheel/reference-banknote-cutout.png"
                alt=""
                aria-hidden="true"
              />
              {labels.map((amount, index) => {
                const centerAngle = sliceAngle * (index + 0.5);
                return (
                  <span
                    className="wheel-game-label"
                    key={`${amount}-${index}`}
                    style={
                      {
                        "--label-angle": `${centerAngle}deg`,
                        "--label-counter-angle": `${-centerAngle}deg`,
                      } as CSSProperties
                    }
                  >
                    <span className="wheel-game-label-content">
                      <span>{formatPrize(amount)}</span>
                      <small>{currencyLabel}</small>
                    </span>
                  </span>
                );
              })}
            </div>

            <button
              className="wheel-game-go"
              type="button"
              onClick={onPlay}
              disabled={actionDisabled}
              aria-label={actionDescription}
              aria-busy={actionDisabled}
            >
              <img
                className="wheel-game-go-art"
                src="/fortune-wheel/user-go-icon.png"
                alt=""
                aria-hidden="true"
              />
            </button>
          </div>

          <p className="wheel-game-status" aria-live="polite" role="status">
            {statusMessage}
          </p>

          {errorMessage && <p className="wheel-game-error" role="alert">{errorMessage}</p>}

          <button
            className="wheel-game-rules"
            type="button"
            onClick={() => setIsRulesOpen(true)}
            aria-haspopup="dialog"
          >
            <span>Règles du jeu</span>
            <span className="wheel-game-help" aria-hidden="true">?</span>
          </button>

          <section className="wheel-game-account" aria-label="Votre solde et vos tours gratuits">
            <div className="wheel-game-account-item">
              <span>Solde</span>
              <strong>{formatAmount(accountBalance)} <small>{currencyLabel}</small></strong>
            </div>
            <div className="wheel-game-account-item wheel-game-spins">
              <span>Tours gratuits</span>
              <strong>{availableSpins}</strong>
            </div>
            <button
              className="wheel-game-plus"
              type="button"
              onClick={() => {
                setIsInvitationCopied(false);
                setInvitationCopyError(false);
                setIsInvitationOpen(true);
              }}
              aria-label="Copier le lien d’invitation"
              aria-haspopup="dialog"
            >
              +
            </button>
          </section>

          <section className="wheel-game-history" aria-labelledby="wheel-game-history-title">
            <header>
              <h2 id="wheel-game-history-title">Tirages récents</h2>
              <span>Simulation</span>
            </header>
            <div className="wheel-game-history-window">
              <div className="wheel-game-history-track">
                {DEMO_ACTIVITY.map((entry) => (
                  <div className="wheel-game-history-row" key={`first-${entry.id}`}>
                    <span>{entry.phone}</span>
                    <strong>{entry.amount === null ? "+ Merci" : `+ ${formatAmount(entry.amount)} ${currencyLabel}`}</strong>
                  </div>
                ))}
                {DEMO_ACTIVITY.map((entry) => (
                  <div
                    className="wheel-game-history-row"
                    key={`repeat-${entry.id}`}
                    aria-hidden="true"
                  >
                    <span>{entry.phone}</span>
                    <strong>{entry.amount === null ? "+ Merci" : `+ ${formatAmount(entry.amount)} ${currencyLabel}`}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </section>
      </div>

      {dialogKind && (
        <div className="wheel-game-modal-backdrop">
          <section
            className="wheel-game-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wheel-game-modal-title"
            aria-describedby="wheel-game-modal-description"
          >
            <div className="wheel-game-modal-content">
              <h2 id="wheel-game-modal-title">
                {dialogKind === "result"
                  ? isLossResult ? "Aucun gain cette fois" : "Tirage terminé"
                  : dialogKind === "no-spins"
                    ? "Aucun tour disponible"
                    : "Règles du jeu"}
              </h2>
              {dialogKind === "result" ? (
                <>
                  <p id="wheel-game-modal-description" className="wheel-game-modal-message">
                    {resultMessage ||
                      (isLossResult
                        ? "Désolé, vous n’avez rien gagné cette fois-ci."
                        : `Vous avez gagné ${formatPrize(resultAmount ?? 0)} ${currencyLabel}.`)}
                  </p>
                  <p className="wheel-game-modal-detail">
                    {isLossResult
                      ? "Aucun montant n’a été crédité."
                      : "Votre gain a été crédité sur votre solde."}
                  </p>
                </>
              ) : (
                <>
                  <p id="wheel-game-modal-description" className="wheel-game-modal-message">
                    Chaque investissement réussi vous donne droit à une participation au tirage au sort.
                  </p>
                  <p className="wheel-game-modal-detail">
                    Si vous invitez un utilisateur à s’inscrire, vous gagnez un tour de roue chanceux.
                  </p>
                  {dialogKind === "no-spins" && (
                    <p className="wheel-game-modal-detail">
                      Vous n’avez pas de tour gratuit disponible pour le moment.
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="wheel-game-modal-footer">
              <button type="button" onClick={dismissDialog} autoFocus>
                D’ACCORD
              </button>
            </div>
          </section>
        </div>
      )}

      <Dialog
        open={isRulesOpen}
        onOpenChange={setIsRulesOpen}
      >
        <DialogContent className="wheel-game-rules-dialog">
          <DialogTitle className="sr-only">Règles du jeu</DialogTitle>
          <DialogDescription className="wheel-game-rules-copy">
            Chaque investissement réussi vous donne droit à une participation au tirage au sort. Si vous parvenez à inviter un utilisateur à s’inscrire, vous gagnez un tour de roue chanceux.
          </DialogDescription>
          <div className="wheel-game-rules-footer">
            <button type="button" onClick={() => setIsRulesOpen(false)} autoFocus>
              OK
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isInvitationOpen}
        onOpenChange={(open) => {
          setIsInvitationOpen(open);
          if (!open) {
            setIsInvitationCopied(false);
            setInvitationCopyError(false);
          }
        }}
      >
        <DialogContent className="wheel-game-invitation-dialog">
          <DialogTitle className="sr-only">Inviter un ami</DialogTitle>
          <DialogDescription className="wheel-game-invitation-copy">
            Invitez un ami à s’inscrire pour lui faire découvrir BCB Farm et obtenir des tours selon les règles du jeu.
          </DialogDescription>
          <button
            className="wheel-game-invitation-copy-button"
            type="button"
            onClick={() => void copyInvitationLink()}
            disabled={!invitationLink}
          >
            {isInvitationCopied ? "Lien copié" : "Copier le lien d’invitation"}
          </button>
          {isInvitationCopied && (
            <p className="wheel-game-invitation-status" role="status">
              Votre lien est prêt à être partagé.
            </p>
          )}
          {invitationCopyError && (
            <p className="wheel-game-invitation-status is-error" role="alert">
              La copie a échoué. Réessayez depuis la page Partage.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

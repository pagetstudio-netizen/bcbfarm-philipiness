import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { FORTUNE_WHEEL_DRAW_PRIZES } from "@shared/fortune-wheel";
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
  { id: 1, phone: "+228****214583", amount: FORTUNE_WHEEL_DRAW_PRIZES[0] },
  { id: 2, phone: "+228****630742", amount: FORTUNE_WHEEL_DRAW_PRIZES[1] },
  { id: 3, phone: "+228****481926", amount: FORTUNE_WHEEL_DRAW_PRIZES[2] },
  { id: 4, phone: "+228****597314", amount: FORTUNE_WHEEL_DRAW_PRIZES[0] },
  { id: 5, phone: "+228****162805", amount: null },
  { id: 6, phone: "+228****735491", amount: FORTUNE_WHEEL_DRAW_PRIZES[1] },
];

const WHEEL_COLORS = ["#f6d45c", "#fffdf5"];

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-PH", {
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
  const { toast } = useToast();
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isInvitationOpen, setIsInvitationOpen] = useState(false);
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
        ? `Play the wheel, ${availableSpins} spin${availableSpins === 1 ? "" : "s"} available`
        : "No spins available. See the game rules.";
  const statusMessage = isClaiming
    ? "Confirmation du tirage…"
    : isSpinning
      ? "La roue tourne…"
      : hasFreeSpins
        ? `${availableSpins} free spin${availableSpins === 1 ? "" : "s"} available`
        : "No free spins are available right now.";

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
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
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
        if (!copied) throw new Error("Could not copy.");
      } catch {
        setInvitationCopyError(true);
        return;
      }
    }

    setIsInvitationOpen(false);
    setInvitationCopyError(false);
    toast({ title: "Link copied" });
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
              aria-label={`Prize wheel with ${labels.map((amount) => `${formatPrize(amount)} ${currencyLabel}`).join(", ")}`}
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
            <span>Game rules</span>
            <span className="wheel-game-help" aria-hidden="true">?</span>
          </button>

          <section className="wheel-game-account" aria-label="Your balance and free spins">
            <div className="wheel-game-account-item">
              <span>Balance</span>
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
                setInvitationCopyError(false);
                setIsInvitationOpen(true);
              }}
              aria-label="Copier le lien d’invitation"
              aria-haspopup="dialog"
            >
              +
            </button>
          </section>

          <section className="wheel-game-history" aria-label="Scrolling examples">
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
                  ? isLossResult ? "No prize this time" : "Spin complete"
                  : dialogKind === "no-spins"
                    ? "No spins available"
                    : "Game rules"}
              </h2>
              {dialogKind === "result" ? (
                <>
                  <p id="wheel-game-modal-description" className="wheel-game-modal-message">
                    {resultMessage ||
                      (isLossResult
                        ? "Sorry, you did not win a prize this time."
                        : `You won ${formatPrize(resultAmount ?? 0)} ${currencyLabel}.`)}
                  </p>
                  <p className="wheel-game-modal-detail">
                    {isLossResult
                      ? "No amount was credited."
                      : "Your prize was credited to your balance."}
                  </p>
                </>
              ) : (
                <>
                  <p id="wheel-game-modal-description" className="wheel-game-modal-message">
                    Each paid stable-product purchase gives you one wheel spin.
                  </p>
                  <p className="wheel-game-modal-detail">
                    You also get a spin when a referred user makes their first paid stable-product purchase.
                  </p>
                  {dialogKind === "no-spins" && (
                    <p className="wheel-game-modal-detail">
                      You do not have a free spin available right now.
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
          <DialogTitle className="sr-only">Game rules</DialogTitle>
          <DialogDescription className="wheel-game-rules-copy">
            Each paid stable-product purchase gives you one wheel spin. You also get a spin when a referred user makes their first paid stable-product purchase.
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
          if (!open) setInvitationCopyError(false);
        }}
      >
        <DialogContent className="wheel-game-invitation-dialog">
          <DialogTitle className="sr-only">Inviter un ami</DialogTitle>
          <DialogDescription className="wheel-game-invitation-copy">
            Invite a friend to join BCB Farm. Spin rewards follow the game rules.
          </DialogDescription>
          <button
            className="wheel-game-invitation-copy-button"
            type="button"
            onClick={() => void copyInvitationLink()}
            disabled={!invitationLink}
          >
            Copier le lien d’invitation
          </button>
          {invitationCopyError && (
            <p className="wheel-game-invitation-status is-error" role="alert">
              Copy failed. Try again from the Share page.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

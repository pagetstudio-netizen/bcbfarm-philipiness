import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  DEFAULT_HOME_POPUP_BUTTON_LABEL,
  LEGACY_DEFAULT_HOME_POPUP_BUTTON_LABEL,
} from "@shared/home-popup-content";
import "./home-welcome-popup.css";

interface HomePopupSettings {
  groupLink?: string;
  popupButtonLabel?: string;
  popupMessage?: string;
  popupImage?: string;
  level1Commission?: string;
  signupBonus?: string;
  dailyCheckinBonus?: string;
  maxWithdrawalsPerDay?: string;
  withdrawalStartHour?: string;
  withdrawalEndHour?: string;
  disableSundayWithdrawals?: string;
}

function safeTelegramUrl(value?: string) {
  if (!value?.trim()) return undefined;

  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function formatFcfa(value?: string) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${Math.round(amount).toLocaleString("fr-FR")} FCFA`
    : "— FCFA";
}

function formatPercent(value?: string) {
  const rate = Number(value ?? "25");
  return Number.isFinite(rate)
    ? `${rate.toLocaleString("fr-FR")} %`
    : "— %";
}

function withdrawalNotice(settings?: HomePopupSettings) {
  const limit = Number(settings?.maxWithdrawalsPerDay ?? "1");
  const startHour = settings?.withdrawalStartHour || "9";
  const endHour = settings?.withdrawalEndHour || "17";
  const limitText = Number.isFinite(limit) && limit > 0
    ? `dans la limite de ${limit} retrait${limit > 1 ? "s" : ""} par jour`
    : "sans limite quotidienne";

  const sundayText = settings?.disableSundayWithdrawals === "true"
    ? " Les banques ne traitent pas les retraits le dimanche."
    : "";
  return `Les retraits sont disponibles de ${startHour} h à ${endHour} h, heure du Tchad, ${limitText}.${sundayText}`;
}

export default function HomeWelcomePopup() {
  const [open, setOpen] = useState(false);
  const { user, isLoading: authLoading } = useAuth();
  const [location] = useLocation();
  const lastUserId = useRef<string | null>(null);
  const pendingSessionPopup = useRef(false);
  const { data: settings, isLoading } = useQuery<HomePopupSettings>({
    queryKey: ["/api/settings/home-popup"],
    enabled: open,
    staleTime: 0,
    refetchOnMount: "always",
  });

  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id == null ? null : String(user.id);
    if (currentUserId === null) {
      pendingSessionPopup.current = false;
    } else if (lastUserId.current === null) {
      pendingSessionPopup.current = true;
    }
    lastUserId.current = currentUserId;

    const isAuthOrRobotPayPage =
      location === "/login" || location === "/register" || location === "/robotpay";
    if (pendingSessionPopup.current && !isAuthOrRobotPayPage) {
      pendingSessionPopup.current = false;
      setOpen(true);
    }
  }, [authLoading, location, user?.id]);

  useEffect(() => {
    const showPopup = () => setOpen(true);
    window.addEventListener("home-tab-clicked", showPopup);
    return () => window.removeEventListener("home-tab-clicked", showPopup);
  }, []);

  const groupUrl = safeTelegramUrl(settings?.groupLink);
  const canJoinGroup = Boolean(groupUrl);
  const configuredJoinLabel = settings?.popupButtonLabel?.trim();
  const joinLabel = configuredJoinLabel &&
    configuredJoinLabel !== LEGACY_DEFAULT_HOME_POPUP_BUTTON_LABEL &&
    !/telegram/i.test(configuredJoinLabel)
    ? configuredJoinLabel
    : DEFAULT_HOME_POPUP_BUTTON_LABEL;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="home-welcome-overlay">
          <img
            className="home-welcome-illustration"
            src="/bcb-farm-logo.png"
            alt=""
            aria-hidden="true"
          />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          className="home-welcome-dialog"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div className="home-welcome-stage" aria-busy={isLoading}>
            <div className="home-welcome-card" aria-hidden="true" />
            <DialogPrimitive.Title className="home-welcome-title">
              Notification
            </DialogPrimitive.Title>

            <div className="home-welcome-body">
              <DialogPrimitive.Description className="sr-only">
                Présentation de BCB Farm, des bonus et des informations de retrait.
              </DialogPrimitive.Description>

              <div className="home-welcome-details" aria-live="polite">
                {settings?.popupImage?.trim() && (
                  <img
                    className="home-welcome-custom-image"
                    src={settings.popupImage}
                    alt="Image du popup"
                  />
                )}
                {settings?.popupMessage?.trim() ? (
                  <p className="home-welcome-custom-message">{settings.popupMessage}</p>
                ) : (
                  <>
                    <p className="home-welcome-country">TCHAD</p>
                    <p className="home-welcome-summary">
                      Fondée en 2016, BCB Farm est un leader de l’élevage moderne de volailles, grâce à
                      une technologie d’élevage avancée et une chaîne de vente complète.
                    </p>
                    <div className="home-welcome-points">
                      <p>1. Bonus d’inscription : {formatFcfa(settings?.signupBonus ?? "500")}</p>
                      <p>2. Bonus de connexion quotidien : {formatFcfa(settings?.dailyCheckinBonus)}</p>
                      <p>
                        3. Invitez d’autres personnes à investir et recevez une commission de{" "}
                        {formatPercent(settings?.level1Commission)} sur leur premier achat éligible.
                      </p>
                      <p>4. {withdrawalNotice(settings)}</p>
                      <p>5. BCB Farm est disponible au Tchad.</p>
                      <p>6. Rejoins WhatsApp.</p>
                      <p>
                        <strong>Devenez agent gagnant :</strong> chaque mardi, vous recevrez une
                        commission de 5 % sur les dépôts de vos filleuls. Les commissions sont versées
                        automatiquement tous les mardis.
                      </p>
                      <p>
                        <strong>Bonus de recharge du lundi au vendredi :</strong> en rechargeant votre
                        compte du lundi au vendredi, vous recevrez un bonus de 5 %.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="home-welcome-actions">
              {canJoinGroup ? (
                <a
                  className="home-welcome-telegram"
                  href={groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={joinLabel}
                >
                  <span className="home-welcome-telegram-icon" aria-hidden="true">
                    <img src="/whatsapp.svg" alt="" />
                  </span>
                  <span className="home-welcome-telegram-label">{joinLabel}</span>
                  <span className="home-welcome-tap-hand" aria-hidden="true">👈</span>
                </a>
              ) : (
                <button
                  className="home-welcome-telegram is-unavailable"
                  type="button"
                  disabled
                  aria-label="Join group, lien non configuré"
                >
                  <span className="home-welcome-telegram-icon" aria-hidden="true">
                    <img src="/whatsapp.svg" alt="" />
                  </span>
                  <span className="home-welcome-telegram-label">{joinLabel}</span>
                  <span className="home-welcome-tap-hand" aria-hidden="true">👈</span>
                </button>
              )}

              <DialogPrimitive.Close asChild>
                <button className="home-welcome-acknowledge" type="button">
                  D’ACCORD
                </button>
              </DialogPrimitive.Close>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
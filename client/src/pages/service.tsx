import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import "./service-screenshot.css";

interface LinksSettings {
  supportEnabled?: string | boolean;
  supportLink?: string;
  supportLabel?: string;
  channelLink?: string;
  channelType?: string;
  channelEnabled?: string | boolean;
}

function isEnabled(value?: string | boolean) {
  return value === undefined || value === true || value === "true";
}

function getExternalLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function getWhatsAppLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isWhatsAppHost =
      hostname === "wa.me" ||
      hostname === "whatsapp.com" ||
      hostname.endsWith(".whatsapp.com");
    return url.protocol === "https:" && isWhatsAppHost ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function getTelegramLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isTelegramHost =
      hostname === "t.me" ||
      hostname.endsWith(".t.me") ||
      hostname === "telegram.me" ||
      hostname.endsWith(".telegram.me");
    return url.protocol === "https:" && isTelegramHost ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function ServiceCard({
  kind,
  title,
  action,
  href,
  testId,
  icon,
}: {
  kind: "support" | "community";
  title: string;
  action: string;
  href?: string;
  testId: string;
  icon: string;
}) {
  return (
    <article className={`service-card service-card--${kind}`}>
      <div className="service-card-heading">
        <div className={`service-card-icon service-card-icon--${kind}`} aria-hidden="true">
          <img src={icon} alt="" />
        </div>
        <h2>{title}</h2>
      </div>

      {href ? (
        <a
          className="service-card-action"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={testId}
        >
          <span>{action}</span>
        </a>
      ) : (
        <button
          className="service-card-action is-disabled"
          type="button"
          disabled
          aria-label={`${title}: link is not configured`}
          data-testid={testId}
        >
          <span>Link is not configured</span>
        </button>
      )}
    </article>
  );
}

export default function ServicePage() {
  const [, navigate] = useLocation();
  const { data: settings } = useQuery<LinksSettings>({
    queryKey: ["/api/settings/links"],
  });
  const isWhatsAppChannel = settings?.channelType === "whatsapp";
  const channelTitle = isWhatsAppChannel ? "WhatsApp channel" : "Telegram channel";
  const channelHref = isWhatsAppChannel
    ? getWhatsAppLink(settings?.channelLink)
    : getTelegramLink(settings?.channelLink);
  const channelIcon = isWhatsAppChannel ? "/floating-whatsapp.png" : "/telegram.svg";

  return (
    <main className="service-client-page">
      <div className="service-client-screen">
        <header className="service-client-topbar">
          <button
            className="service-client-back"
            type="button"
            aria-label="Back to account"
            onClick={() => navigate("/account")}
          >
            <ChevronLeft aria-hidden="true" />
            <span>Back</span>
          </button>
          <h1>Customer support</h1>
        </header>

        <section className="service-client-brand" aria-label="BCB Farm customer support">
          <img src="/floating-whatsapp.png" alt="" />
          <div>
            <strong>{settings?.supportLabel || "Customer support"}</strong>
            <span>Contact our support team</span>
          </div>
        </section>

        <section className="service-client-contacts" aria-label="Support and community links">
          {isEnabled(settings?.supportEnabled) && (
            <ServiceCard
              kind="support"
              title={settings?.supportLabel || "Customer support"}
              action="Contact support"
              href={getExternalLink(settings?.supportLink)}
              testId="button-support-link"
              icon="/service-online.png"
            />
          )}
          {isEnabled(settings?.channelEnabled) && (
            <ServiceCard
              kind="community"
              title={channelTitle}
              action="Join channel"
              href={channelHref}
              testId="button-channel-link"
              icon={channelIcon}
            />
          )}
        </section>
      </div>
    </main>
  );
}
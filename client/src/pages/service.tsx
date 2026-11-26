import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import { openTawkChat } from "@/lib/tawk-chat";
import "./service-screenshot.css";

interface LinksSettings {
  supportEnabled?: string | boolean;
  channelLink?: string;
  channelEnabled?: string | boolean;
}

function isEnabled(value?: string | boolean) {
  return value === undefined || value === true || value === "true";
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

function ServiceCard({
  kind,
  title,
  action,
  href,
  onAction,
  testId,
  icon,
}: {
  kind: "support" | "community";
  title: string;
  action: string;
  href?: string;
  onAction?: () => void;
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
      ) : onAction ? (
        <button
          className="service-card-action"
          type="button"
          onClick={onAction}
          data-testid={testId}
        >
          <span>{action}</span>
        </button>
      ) : (
        <button
          className="service-card-action is-disabled"
          type="button"
          disabled
          aria-label={`${title} : lien WhatsApp non configuré`}
          data-testid={testId}
        >
          <span>Lien WhatsApp non configuré</span>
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

  return (
    <main className="service-client-page">
      <div className="service-client-screen">
        <header className="service-client-topbar">
          <button
            className="service-client-back"
            type="button"
            aria-label="Retour au compte"
            onClick={() => navigate("/account")}
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Foire aux questions</h1>
        </header>

        <section className="service-client-brand" aria-label="Centre d’assistance BCB Farm">
          <img src="/floating-whatsapp.png" alt="" />
          <div>
            <strong>Assistante WhatsApp</strong>
            <span>Horaires : 8 h–20 h</span>
          </div>
        </section>

        <section className="service-client-contacts" aria-label="Assistante et chaîne WhatsApp">
          {isEnabled(settings?.supportEnabled) && (
            <ServiceCard
              kind="support"
              title="Assistante WhatsApp"
              action="Écrire à l’assistante"
              onAction={openTawkChat}
              testId="button-support-link"
              icon="/service-online.png"
            />
          )}
          {isEnabled(settings?.channelEnabled) && (
            <ServiceCard
              kind="community"
              title="Chaîne WhatsApp"
              action="Rejoindre la chaîne"
              href={getWhatsAppLink(settings?.channelLink)}
              testId="button-channel-link"
              icon="/floating-whatsapp.png"
            />
          )}
        </section>
      </div>
    </main>
  );
}
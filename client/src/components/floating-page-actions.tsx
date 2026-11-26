import { useLocation } from "wouter";
import { openTawkChat } from "@/lib/tawk-chat";
import "./floating-page-actions.css";

export default function FloatingPageActions({ showGift = true }: { showGift?: boolean }) {
  const [, navigate] = useLocation();

  return (
    <aside
      className="floating-page-actions"
      aria-label="Raccourcis rapides"
    >
      <button
        className="floating-page-action floating-page-action--whatsapp"
        type="button"
        aria-label="Ouvrir le service client"
        title="Service client"
        onClick={openTawkChat}
      >
        <img src="/floating-whatsapp.png" alt="" aria-hidden="true" />
      </button>
      {showGift && (
        <button
          className="floating-page-action floating-page-action--gift"
          type="button"
          aria-label="Ouvrir le jeu"
          title="Jeu"
          onClick={() => navigate("/checkin")}
        >
          <img src="/floating-gift.png" alt="" aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}

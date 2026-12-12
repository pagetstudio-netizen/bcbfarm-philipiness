import { useLocation } from "wouter";
import "./floating-page-actions.css";

export default function FloatingPageActions({ showGift = true }: { showGift?: boolean }) {
  const [, navigate] = useLocation();

  return (
    <aside
      className="floating-page-actions"
      aria-label="Quick links"
    >
      <button
        className="floating-page-action floating-page-action--whatsapp"
        type="button"
        aria-label="Open customer support"
        title="Customer support"
        onClick={() => navigate("/service")}
      >
        <img src="/floating-whatsapp.png" alt="" aria-hidden="true" />
      </button>
      {showGift && (
        <button
          className="floating-page-action floating-page-action--gift"
          type="button"
            aria-label="Open game"
            title="Game"
          onClick={() => navigate("/checkin")}
        >
          <img src="/floating-gift.png" alt="" aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}

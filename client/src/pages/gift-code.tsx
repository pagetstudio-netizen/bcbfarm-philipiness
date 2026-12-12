import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import GiftCodeModal from "@/components/gift-code-modal";
import { useToast } from "@/hooks/use-toast";
import treasureChest from "@assets/treasure-chest.png";
import "./gift-code.css";

export default function GiftCodePage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!isOpening) return;
    const timer = window.setTimeout(() => {
      setIsOpening(false);
      if (successMessage) {
        toast({ title: "Coffre ouvert !", description: successMessage });
        setSuccessMessage("");
      }
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [isOpening, successMessage, toast]);

  const handleClaimSuccess = (message?: string) => {
    setSuccessMessage(message || "Your gift code was claimed successfully.");
    setIsOpening(true);
  };

  return (
    <main className={`treasure-page${isOpening ? " is-opening" : ""}`}>
      <header className="treasure-header">
        <button
          className="treasure-back"
          type="button"
          onClick={() => navigate("/account")}
          aria-label="Back to account"
        >
          <ChevronLeft aria-hidden="true" />
          <span>Dos</span>
        </button>
        <h1>Treasure</h1>
      </header>

      <section className="treasure-stage" aria-label="Open the treasure">
        <div className="treasure-lights" aria-hidden="true" />
        <p className="treasure-intro">Find a treasure chest</p>
        <button
          className="treasure-trigger"
          type="button"
          onClick={() => setIsModalOpen(true)}
          aria-label="Open the treasure"
          data-testid="button-open-treasure"
        >
          <img className="treasure-chest" src={treasureChest} alt="" />
          <span className="treasure-trigger-label">Open the treasure</span>
        </button>
      </section>

      <GiftCodeModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        variant="treasure"
          onClaimSuccess={handleClaimSuccess}
      />
    </main>
  );
}

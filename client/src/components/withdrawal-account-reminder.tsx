import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import dialogIcon from "@assets/dialog_icon_1795691641208.png";
import bindCardIllustration from "@assets/bind_card_1795691641326.png";
import "./withdrawal-account-reminder.css";

interface WithdrawalAccountReminderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssociate: () => void;
}

export default function WithdrawalAccountReminder({
  open,
  onOpenChange,
  onAssociate,
}: WithdrawalAccountReminderProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="withdrawal-account-reminder-dialog"
        overlayClassName="withdrawal-account-reminder-overlay"
        aria-describedby="withdrawal-account-reminder-description"
      >
        <DialogTitle className="withdrawal-account-reminder-title">
          <img src={dialogIcon} alt="" />
          <span>Petit rappel amical</span>
        </DialogTitle>

        <img
          className="withdrawal-account-reminder-illustration"
          src={bindCardIllustration}
          alt=""
        />

        <p
          id="withdrawal-account-reminder-description"
          className="withdrawal-account-reminder-description"
        >
          Vous n'avez pas encore associé votre compte de retrait. Veuillez l'associer d'abord.
        </p>

        <div className="withdrawal-account-reminder-actions">
          <button
            type="button"
            className="withdrawal-account-reminder-cancel"
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </button>
          <button
            type="button"
            className="withdrawal-account-reminder-associate"
            onClick={onAssociate}
          >
            Associer un compte
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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
          <img src="/account-icons/bank-card.png" alt="" />
          <span>A friendly reminder</span>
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
          You have not added a withdrawal account yet. Please add one first.
        </p>

        <div className="withdrawal-account-reminder-actions">
          <button
            type="button"
            className="withdrawal-account-reminder-cancel"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="withdrawal-account-reminder-associate"
            onClick={onAssociate}
          >
            Add account
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

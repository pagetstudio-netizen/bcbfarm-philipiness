import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery } from "@tanstack/react-query";

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export default function RulesModal({ open, onClose }: RulesModalProps) {
  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings"],
  });

  const signupBonus = settings?.signupBonus || "20";
  const dailyCheckinBonus = settings?.dailyCheckinBonus;
  const minDeposit = settings?.minDeposit || "4000";
  const minWithdrawal = settings?.minWithdrawal || "30";
  const withdrawalFees = settings?.withdrawalFees || "0";
  const withdrawalStartHour = settings?.withdrawalStartHour || "9";
  const withdrawalEndHour = settings?.withdrawalEndHour || "17";
  const maxWithdrawalsPerDay = settings?.maxWithdrawalsPerDay || "1";
  const disableSundayWithdrawals = settings?.disableSundayWithdrawals === "true";
  const lv1 = settings?.level1Commission || "15";
  const lv2 = settings?.level2Commission || "2";
  const lv3 = settings?.level3Commission || "1";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Platform rules</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-4 text-sm text-muted-foreground">
            <section>
              <h4 className="font-medium text-foreground mb-2">1. Deposits</h4>
              <ul className="space-y-1">
                <li>- Minimum amount: {parseInt(minDeposit).toLocaleString("en-PH")} PHP</li>
                <li>- Deposits are processed as soon as possible.</li>
                <li>- Make sure your payment details are correct.</li>
              </ul>
            </section>

            <section>
              <h4 className="font-medium text-foreground mb-2">2. Withdrawals</h4>
              <ul className="space-y-1">
                <li>- Minimum amount: {parseInt(minWithdrawal).toLocaleString("en-PH")} PHP</li>
                <li>- Withdrawal fee: {withdrawalFees}%</li>
                <li>- Hours: {withdrawalStartHour}:00–{withdrawalEndHour}:00 Philippines time</li>
                <li>- Maximum {maxWithdrawalsPerDay} withdrawal(s) per day.</li>
                {disableSundayWithdrawals && <li>- Banks do not process withdrawals on Sundays.</li>}
                <li>- An active product is required to withdraw.</li>
                <li>- A withdrawal account must be registered.</li>
              </ul>
            </section>

            <section>
              <h4 className="font-medium text-foreground mb-2">3. Products</h4>
              <ul className="space-y-1">
                <li>- Standard cycle: 80 days.</li>
                <li>- Product earnings are credited in one payment at maturity.</li>
                <li>- Free product: claim PHP 50 per day</li>
              </ul>
            </section>

            <section>
              <h4 className="font-medium text-foreground mb-2">4. Referrals</h4>
              <ul className="space-y-1">
                <li>- Level 1: {lv1}% commission.</li>
                <li>- Level 2: {lv2}% commission.</li>
                <li>- Level 3: {lv3}% commission.</li>
                <li>- Commissions are earned on product purchases.</li>
              </ul>
            </section>

            <section>
              <h4 className="font-medium text-foreground mb-2">5. Sign-up bonuses</h4>
              <ul className="space-y-1">
                <li>- Sign-up bonus: {parseInt(signupBonus).toLocaleString("en-PH")} PHP</li>
                <li>- Daily check-in: {dailyCheckinBonus ? parseInt(dailyCheckinBonus).toLocaleString("en-PH") : "—"} PHP</li>
              </ul>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

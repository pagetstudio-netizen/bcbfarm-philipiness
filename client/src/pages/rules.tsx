import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function RulesPage() {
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
    <div className="flex flex-col min-h-full" style={{ background: "#111" }}>
      <header className="flex items-center px-4 py-3" style={{ background: "#111", borderBottom: "1px solid #222" }}>
        <Link href="/account">
          <button className="p-1" data-testid="button-back">
            <ChevronLeft className="w-6 h-6 text-white" />
          </button>
        </Link>
        <h1 className="flex-1 text-center text-base font-semibold text-white pr-6">Platform rules</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5" style={{ color: "#d4d4d4", fontSize: 13.5, lineHeight: "1.75" }}>
        <section className="space-y-2">
          <h2 className="text-[15px] font-bold text-[#7fc9ff] border-l-2 border-[#7fc9ff] pl-2">1. Products</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Users can own multiple products at the same time.</li>
            <li>Daily product earnings are credited every 24 hours up to the stated total return. Activity products are paid at maturity.</li>
            <li>The standard product cycle is 80 days unless a product states otherwise.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-[15px] font-bold text-[#7fc9ff] border-l-2 border-[#7fc9ff] pl-2">2. Deposits and withdrawals</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Minimum deposit: {parseInt(minDeposit).toLocaleString("en-PH")} PHP.</li>
            <li>Minimum withdrawal: {parseInt(minWithdrawal).toLocaleString("en-PH")} PHP.</li>
            <li>Withdrawal fee: {withdrawalFees}%.</li>
            <li>Withdrawals are available from {withdrawalStartHour}:00 to {withdrawalEndHour}:00 Philippines time.</li>
            <li>Each user can make up to {maxWithdrawalsPerDay} withdrawal(s) per day.</li>
            {disableSundayWithdrawals && <li>Banks do not process withdrawals on Sundays.</li>}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-[15px] font-bold text-[#7fc9ff] border-l-2 border-[#7fc9ff] pl-2">3. Referral program</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Level 1 commission: {lv1}% on a referral’s first purchase.</li>
            <li>Level 2 commission: {lv2}% on a referral’s first purchase.</li>
            <li>Level 3 commission: {lv3}% on a referral’s first purchase.</li>
            <li>Fraud or creating multiple accounts to manipulate the system may result in account suspension.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-[15px] font-bold text-[#7fc9ff] border-l-2 border-[#7fc9ff] pl-2">4. Sign-up bonuses</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Each new member receives a {parseInt(signupBonus).toLocaleString("en-PH")} PHP sign-up bonus.</li>
            <li>The daily check-in bonus is {dailyCheckinBonus ? parseInt(dailyCheckinBonus).toLocaleString("en-PH") : "—"} PHP.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-[15px] font-bold text-[#7fc9ff] border-l-2 border-[#7fc9ff] pl-2">5. Security</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>You are responsible for keeping your password secure.</li>
            <li>Never share your login details with anyone.</li>
            <li>Official customer support will never ask for your password.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}

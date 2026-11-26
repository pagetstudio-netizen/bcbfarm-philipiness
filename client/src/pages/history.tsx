import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { useViewportBackground } from "@/hooks/use-viewport-background";
import { getCountryByCode, type ApiCountry } from "@/lib/countries";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Link } from "wouter";
import EmptyState from "@/components/empty-state";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import incomeCoinIcon from "@assets/téléchargement_-_2026-10-27T120834.464_1793174535314.png";
import transferIcon from "@assets/téléchargement_-_2026-10-27T120549.538_1793174535408.png";

interface Deposit {
  id: number;
  amount: string | number;
  status: string;
  createdAt: string;
  accountNumber?: string | null;
}

interface Withdrawal {
  id: number;
  amount: string | number;
  netAmount?: string | number;
  fees?: string | number | null;
  status: string;
  createdAt: string;
  accountNumber?: string | null;
}

interface Transaction {
  id: number;
  type: string;
  amount: string | number;
  createdAt: string;
  description?: string;
}

type ActiveTab = "all" | "income";

interface BalanceRecord {
  id: string;
  title: string;
  createdAt: string;
  amount: string | number;
  direction: "positive" | "negative" | "neutral";
  icon: "income" | "transfer";
  orderNumber: string;
  kind: "earning" | "deposit" | "withdrawal";
  status?: string;
  isIncome: boolean;
  testId: string;
}

const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Date indisponible";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const getStatusInfo = (status: string, kind: "earning" | "deposit" | "withdrawal") => {
  switch (status) {
    case "completed":
    case "approved":
      return {
        label: kind === "withdrawal" ? "Transfert terminé" : kind === "deposit" ? "Dépôt terminé" : "Crédité",
        tone: "is-success",
      };
    case "rejected":
    case "failed":
    case "canceled":
    case "cancelled":
      return {
        label: kind === "withdrawal" ? "Transfert échoué" : kind === "deposit" ? "Dépôt échoué" : "Échec",
        tone: "is-failure",
      };
    case "processing":
      return { label: "En cours", tone: "is-pending" };
    default:
      return { label: "En attente", tone: "is-pending" };
  }
};

const REWARD_TYPES = new Set([
  "signup_bonus",
  "gift_code",
  "checkin",
  "check_in",
  "daily_checkin",
  "wheel_prize",
  "withdrawal_proof_reward",
]);

const isRewardTransaction = (transaction: Transaction) => {
  const type = transaction.type.toLowerCase();
  const description = transaction.description?.toLowerCase() || "";
  if (REWARD_TYPES.has(type)) return true;
  if (type !== "bonus" && type !== "daily_bonus") return false;
  return /inscription|quotidien|check.?in|pointage|connexion/.test(description);
};

const getRewardTitle = (transaction: Transaction) => {
  const description = transaction.description?.trim() || "";
  const normalized = description.toLowerCase();
  if (/inscription/.test(normalized) || transaction.type === "signup_bonus") {
    return "Bonus d'inscription";
  }
  if (/cadeau/.test(normalized) || transaction.type === "gift_code") {
    return "Code cadeau";
  }
  if (/roue de la fortune/.test(normalized) || transaction.type === "wheel_prize") {
    return "Gain de la roue de la fortune";
  }
  if (transaction.type === "withdrawal_proof_reward") {
    return "Récompense de partage";
  }
  if (/quotidien|check.?in|pointage|connexion/.test(normalized) || REWARD_TYPES.has(transaction.type.toLowerCase())) {
    return "Récompenses de connexion";
  }
  return description || "Récompense";
};

const INCOME_TRANSACTION_TYPES = new Set([
  "earning",
  "commission",
  "deposit_commission",
  "deposit_bonus",
  "weekly_team_bonus",
]);

const isIncomeTransaction = (transaction: Transaction) =>
  INCOME_TRANSACTION_TYPES.has(transaction.type.toLowerCase()) || isRewardTransaction(transaction);

const getTransactionTitle = (transaction: Transaction) => {
  switch (transaction.type.toLowerCase()) {
    case "earning":
      return "Gains d’un produit";
    case "commission":
    case "deposit_commission":
      return "Commission de parrainage";
    case "purchase":
      return "Achat d’un produit";
    case "withdrawal_refund":
      return "Remboursement de retrait";
    case "deposit":
      return "Dépôt";
    case "deposit_bonus":
      return "Bonus de recharge";
    case "weekly_team_bonus":
      return "Bonus hebdomadaire d’équipe";
    default:
      return isRewardTransaction(transaction)
        ? getRewardTitle(transaction)
        : "Mouvement du solde";
  }
};

function BalanceRecordRow({
  entry,
  currency,
  currentBalance,
}: {
  entry: BalanceRecord;
  currency: string;
  currentBalance: string | number;
}) {
  const formatMoney = (value: string | number) => {
    const number = Number(value || 0);
    return (Number.isFinite(number) ? number : 0).toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };
  const statusInfo = entry.status ? getStatusInfo(entry.status, entry.kind) : null;
  const isSettled = ["approved", "completed"].includes(entry.status?.toLowerCase() || "");
  const dateLabel = statusInfo && !isSettled
    ? `${formatDateTime(entry.createdAt)} · ${statusInfo.label}`
    : formatDateTime(entry.createdAt);
  const amountValue = Math.abs(Number(entry.amount) || 0);
  const sign = entry.direction === "negative" ? "− " : entry.direction === "positive" ? "+ " : "";
  const signLabel = entry.direction === "negative" ? "débit" : entry.direction === "positive" ? "crédit" : "montant demandé";

  return (
    <article
      className="history-entry"
      data-testid={entry.testId}
      data-order-number={entry.orderNumber}
      aria-label={`${entry.title}, ${dateLabel}, ${signLabel} ${formatMoney(amountValue)} ${currency}, numéro de commande ${entry.orderNumber}`}
      title={`Numéro de commande ${entry.orderNumber}`}
    >
      <span className="history-entry-icon" aria-hidden="true">
        <img
          src={entry.icon === "income" ? incomeCoinIcon : transferIcon}
          alt=""
        />
      </span>
      <div className="history-entry-copy">
        <strong className="history-entry-title">{entry.title}</strong>
        <time className="history-entry-date">{dateLabel}</time>
      </div>
      <div className="history-entry-values">
        <strong className={`history-entry-amount is-${entry.direction}`}>
          {sign}{formatMoney(amountValue)} {currency}
        </strong>
        <span className="history-entry-balance">
          <span>Solde actuel</span>
          <strong>{formatMoney(currentBalance)} {currency}</strong>
        </span>
      </div>
    </article>
  );
}

export default function HistoryPage() {
  useViewportBackground("#f4f5f4");
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");
  const { data: apiCountries = [] } = useQuery<ApiCountry[]>({
    queryKey: ["/api/countries"],
  });
  const countryInfo = user ? getCountryByCode(user.country, apiCountries) : null;
  const currency = countryInfo?.currency === "XOF" || countryInfo?.currency === "XAF"
    ? "FCFA"
    : countryInfo?.currency || "FCFA";
  const formatAmount = (value: string | number) => {
    const amount = Number(value || 0);
    return (Number.isFinite(amount) ? amount : 0).toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const {
    data: deposits = [],
    isLoading: depositsLoading,
    isError: depositsError,
  } = useQuery<Deposit[]>({
    queryKey: ["/api/deposits/history"],
    enabled: Boolean(user) && activeTab === "all",
  });

  const {
    data: withdrawals = [],
    isLoading: withdrawalsLoading,
    isError: withdrawalsError,
  } = useQuery<Withdrawal[]>({
    queryKey: ["/api/withdrawals/history"],
    enabled: Boolean(user) && activeTab === "all",
  });

  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isError: transactionsError,
  } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
    enabled: Boolean(user),
    staleTime: 0,
    refetchOnMount: "always",
  });

  if (!user) return null;

  const sortedDeposits = [...deposits].sort(
    (first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
  );
  const sortedWithdrawals = [...withdrawals].sort(
    (first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
  );

  const transactionRecords: BalanceRecord[] = transactions
    .filter((transaction) => !["deposit", "withdrawal_refund"].includes(transaction.type.toLowerCase()))
    .map((transaction) => {
      const amount = Number(transaction.amount || 0);
      const type = transaction.type.toLowerCase();
      return {
        id: `transaction-${transaction.id}`,
        title: getTransactionTitle(transaction),
        createdAt: transaction.createdAt,
        amount: Math.abs(Number.isFinite(amount) ? amount : 0),
        direction: amount < 0 ? "negative" : "positive",
        icon: amount < 0 ? "transfer" : "income",
        orderNumber: getTransactionOrderNumber("earning", transaction.id),
        kind: "earning",
        isIncome: isIncomeTransaction(transaction),
        testId: type === "bonus" || REWARD_TYPES.has(type)
          ? `free-earning-item-${transaction.id}`
          : `transaction-item-${transaction.id}`,
      };
    });
  const depositRecords: BalanceRecord[] = sortedDeposits.map((deposit) => {
    const isCredited = ["approved", "completed"].includes(deposit.status.toLowerCase());
    return {
      id: `deposit-${deposit.id}`,
      title: isCredited ? "Dépôt" : "Dépôt demandé",
      createdAt: deposit.createdAt,
      amount: deposit.amount,
      direction: isCredited ? "positive" : "neutral",
      icon: "transfer",
      orderNumber: getTransactionOrderNumber("deposit", deposit.id),
      kind: "deposit",
      status: deposit.status,
      isIncome: false,
      testId: `deposit-item-${deposit.id}`,
    };
  });
  const withdrawalRecords: BalanceRecord[] = sortedWithdrawals.map((withdrawal) => {
    const isRefunded = ["rejected", "failed", "canceled", "cancelled"].includes(withdrawal.status.toLowerCase());
    return {
      id: `withdrawal-${withdrawal.id}`,
      title: isRefunded ? "Retrait remboursé" : "Retrait",
      createdAt: withdrawal.createdAt,
      amount: withdrawal.amount,
      direction: isRefunded ? "positive" : "negative",
      icon: "transfer",
      orderNumber: getTransactionOrderNumber("withdrawal", withdrawal.id),
      kind: "withdrawal",
      status: withdrawal.status,
      isIncome: false,
      testId: `withdrawal-item-${withdrawal.id}`,
    };
  });
  const allRecords = [...transactionRecords, ...depositRecords, ...withdrawalRecords]
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
  const visibleRecords = activeTab === "income"
    ? transactionRecords.filter((record) => record.isIncome)
    : allRecords;
  const isLoading = activeTab === "all"
    ? transactionsLoading || depositsLoading || withdrawalsLoading
    : transactionsLoading;
  const isError = activeTab === "all"
    ? transactionsError || depositsError || withdrawalsError
    : transactionsError;

  return (
    <main className="history-page">
      <style>{`
        .history-page {
          width: 100%;
          min-height: 100dvh;
          overflow-x: clip;
          background: #fff;
          color: #171717;
          font-family: Arial, sans-serif;
        }
        .history-page *,
        .history-page *::before,
        .history-page *::after {
          box-sizing: border-box;
        }
        .history-screen {
          width: 100%;
          max-width: 512px;
          min-height: 100dvh;
          margin: 0 auto;
          background: #fff;
        }
        .history-header {
          position: sticky;
          top: 0;
          z-index: 50;
          display: flex;
          height: 52px;
          align-items: center;
          padding: 0 18px;
          background: #24232f;
          color: #fff;
        }
        .history-back {
          display: grid;
          width: 32px;
          height: 32px;
          place-items: center;
          border: 0;
          padding: 0;
          background: transparent;
          color: #fff;
          cursor: pointer;
        }
        .history-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 1.9;
        }
        .history-title {
          position: absolute;
          right: 48px;
          left: 48px;
          margin: 0;
          color: #fff;
          font-size: 22px;
          font-weight: 400;
          line-height: 1;
          text-align: center;
        }
        .history-balance-card {
          display: flex;
          height: clamp(180px, 41.2vw, 211px);
          flex-direction: column;
          margin: 32px 4% 38px;
          padding: 30px 20px 25px;
          border-radius: 20px;
          background: #24232f;
          color: #fff;
        }
        .history-balance-label {
          color: #d6d4dc;
          font-size: 16px;
          font-weight: 400;
          line-height: 1.25;
        }
        .history-balance-grid {
          display: grid;
          flex: 1;
          grid-template-columns: minmax(0, 1fr);
          align-items: center;
          gap: 12px;
          margin-top: 14px;
        }
        .history-balance-item {
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
        }
        .history-balance-value {
          display: flex;
          align-items: baseline;
          justify-content: center;
          margin: 0;
          color: #fff;
          font-size: clamp(20px, 5.6vw, 30px);
          font-weight: 700;
          line-height: 1.1;
          overflow-wrap: anywhere;
          text-align: center;
        }
        .history-tabs {
          position: sticky;
          top: 52px;
          z-index: 40;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 8px;
          align-items: center;
          min-height: 62px;
          margin: 0;
          padding: 9px 4%;
          border-bottom: 1px solid #eeeeef;
          background: #fff;
        }
        .history-tab {
          display: flex;
          min-width: 0;
          min-height: 42px;
          align-items: center;
          justify-content: center;
          border: 0;
          border-radius: 10px;
          padding: 5px 6px;
          background: #f3f3f5;
          color: #5f5f64;
          font-size: clamp(11px, 2.8vw, 14px);
          font-weight: 600;
          line-height: 1.15;
          text-align: center;
          white-space: normal;
          cursor: pointer;
          transition: background-color .16s ease, color .16s ease, transform .12s ease;
        }
        .history-tab.active {
          background: #24232f;
          color: #fff;
          font-weight: 700;
        }
        .history-tab:active { transform: scale(.98); }
        .history-tab:focus-visible,
        .history-back:focus-visible {
          outline: 3px solid #c1c0c9;
          outline-offset: 2px;
        }
        .history-content {
          min-height: calc(100dvh - 390px);
          padding: 0 4% 40px;
        }
        .history-list {
          display: grid;
          gap: 0;
        }
        .reward-row {
          padding: 21px 0 18px;
          border-bottom: 1px solid #ededed;
          color: #111;
        }
        .reward-row-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .reward-row-title {
          max-width: 60%;
          color: #686868;
          font-size: clamp(18px, 4.2vw, 22px);
          font-weight: 700;
          line-height: 1.55;
        }
        .reward-row-date {
          flex: 0 0 auto;
          padding-top: 4px;
          color: #a1a1a1;
          font-size: clamp(12px, 3.1vw, 16px);
          line-height: 1.35;
          white-space: nowrap;
        }
        .reward-row-values {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 13px;
          color: #111;
          font-size: clamp(16px, 3.9vw, 20px);
          line-height: 1.35;
        }
        .reward-row-values strong,
        .reward-row-values span {
          font-weight: 700;
        }
        .history-card {
          width: 100%;
          border: 0;
          border-bottom: 1px solid #ededed;
          border-radius: 0;
          display: flex;
          min-height: 100px;
          flex-direction: column;
          justify-content: space-between;
          padding: 18px 0;
          background: #fff;
          box-shadow: none;
        }
        .history-row {
          display: flex;
          min-height: 21px;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: #777;
          font-size: 14px;
          line-height: 1.35;
        }
        .history-row > span {
          min-width: 0;
          flex: 1;
        }
        .history-row strong {
          min-width: 0;
          max-width: 65%;
          color: #171717;
          font-size: 14px;
          font-weight: 600;
          text-align: right;
          overflow-wrap: anywhere;
        }
        .history-row-meta { color: #999; font-size: 13px; }
        .history-row-meta strong {
          color: #999;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
        }
        .history-row-main {
          color: #171717;
          font-size: 15px;
        }
        .history-row-main > span {
          color: #171717;
          font-weight: 500;
          overflow-wrap: anywhere;
        }
        .history-row .history-amount {
          color: #171717;
          font-size: 16px;
          font-weight: 700;
          white-space: nowrap;
        }
        .history-row-reference,
        .history-row-fees {
          color: #777;
          font-size: 13px;
        }
        .history-row .history-value {
          color: #555;
          font-size: 13px;
          font-weight: 700;
        }
        .history-row .history-status {
          display: inline-flex;
          align-items: center;
          justify-content: flex-end;
          white-space: nowrap;
        }
        .history-status.is-success { color: #777; }
        .history-status.is-failure { color: #bc3434; }
        .history-status.is-pending { color: #9a6b0a; }
        .history-empty {
          display: flex;
          min-height: 300px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: #768078;
          font-size: 14px;
        }
        .history-load-error {
          padding: 32px 16px;
          color: #9c3434;
          text-align: center;
          font-size: 14px;
        }
        @media (max-width: 370px) {
          .history-title { font-size: 17px; }
          .history-tabs { gap: 5px; padding-right: 3%; padding-left: 3%; }
          .history-tab { font-size: 11px; }
          .history-content { padding-right: 3%; padding-left: 3%; }
          .history-balance-card { margin-right: 3%; margin-left: 3%; padding-right: 14px; padding-left: 14px; }
          .history-balance-grid { gap: 14px; }
          .history-balance-label { font-size: 13px; }
          .history-balance-value { font-size: 18px; }
          .history-card { padding-right: 0; padding-left: 0; }
          .history-row { gap: 8px; font-size: 12px; }
          .history-row strong { font-size: 11px; }
          .history-row-meta,
          .history-row-meta strong { font-size: 10px; }
          .history-row .history-amount { font-size: 13px; }
          .history-row .history-value { font-size: 11px; }
          .reward-row-heading { gap: 6px; }
          .reward-row-title { max-width: 56%; font-size: 16px; }
          .reward-row-date { font-size: 10px; }
          .reward-row-values { font-size: 13px; }
        }

        .history-page {
          min-height: 100dvh;
          overflow-x: hidden;
          background: #000;
          color: #f2f1ee;
          font-family: Arial, sans-serif;
          -webkit-tap-highlight-color: transparent;
        }
        .history-screen {
          position: relative;
          isolation: isolate;
          width: min(100%, 432px);
          min-height: 100dvh;
          margin: 0 auto;
          overflow: hidden;
          background: #000;
        }
        .history-screen::before {
          position: absolute;
          z-index: 0;
          top: 0;
          right: 0;
          left: 0;
          height: 280px;
          background:
            repeating-linear-gradient(90deg, transparent 0 27px, rgba(231, 209, 170, .08) 28px 29px, transparent 30px 54px),
            repeating-linear-gradient(90deg, transparent 0 8px, rgba(231, 209, 170, .1) 9px, transparent 10px 17px),
            radial-gradient(ellipse at 76% 0%, rgba(124, 87, 41, .45), transparent 46%),
            linear-gradient(180deg, #171108 0%, #080705 73%, transparent 100%);
          pointer-events: none;
          content: "";
        }
        .history-screen > * {
          position: relative;
          z-index: 1;
        }
        .history-header {
          position: relative;
          top: auto;
          z-index: 1;
          display: flex;
          height: 64px;
          align-items: center;
          justify-content: center;
          padding: 0;
          background: transparent;
          color: #f4f1eb;
        }
        .history-back {
          position: absolute;
          top: 0;
          left: 7px;
          display: grid;
          width: 40px;
          height: 100%;
          place-items: center;
          border: 0;
          padding: 0;
          background: transparent;
          color: #f4f1eb;
          cursor: pointer;
        }
        .history-back svg {
          width: 26px;
          height: 26px;
          stroke-width: 1.8;
        }
        .history-title {
          position: absolute;
          top: 50%;
          right: 48px;
          left: 48px;
          margin: 0;
          transform: translateY(-50%);
          color: #f5f2eb;
          font-size: 20px;
          font-weight: 700;
          line-height: 1.15;
          text-align: center;
        }
        .history-balance-card {
          display: flex;
          height: 105px;
          align-items: center;
          justify-content: center;
          margin: 0 10px;
          border: 0;
          border-radius: 10px;
          padding: 8px 14px;
          background: linear-gradient(105deg, #dfb432 0%, #ffdc79 100%);
          color: #18140d;
        }
        .history-balance-grid {
          display: flex;
          width: 100%;
          height: 100%;
          grid-template-columns: 1fr;
          align-items: center;
          justify-content: center;
          gap: 0;
          margin: 0;
        }
        .history-balance-item {
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          text-align: center;
        }
        .history-balance-value {
          display: block;
          margin: 0;
          color: #17130c;
          font-size: clamp(24px, 6vw, 28px);
          font-weight: 700;
          line-height: 1.1;
          overflow-wrap: anywhere;
          white-space: nowrap;
        }
        .history-balance-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #262014;
          font-size: 16px;
          font-weight: 400;
          line-height: 1.2;
        }
        .history-balance-label img {
          display: block;
          width: 18px;
          height: 18px;
          object-fit: contain;
        }
        .history-tabs {
          position: static;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          align-items: center;
          min-height: 0;
          margin: 14px 10px 0;
          padding: 0;
          border: 0;
          background: transparent;
        }
        .history-tab {
          display: flex;
          min-width: 0;
          min-height: 45px;
          align-items: center;
          justify-content: center;
          border: 1px solid #393735;
          border-radius: 10px;
          padding: 0 8px;
          background: #000;
          color: #f0efed;
          font-size: 16px;
          font-weight: 400;
          line-height: 1.2;
          text-align: center;
          white-space: nowrap;
          cursor: pointer;
          transition: filter .14s ease, transform .12s ease, background-color .14s ease;
        }
        .history-tab.active {
          border-color: transparent;
          background: linear-gradient(105deg, #dfb432 0%, #ffdc79 100%);
          color: #17130c;
          font-weight: 500;
        }
        .history-tab:hover {
          filter: brightness(1.06);
        }
        .history-tab:active {
          transform: scale(.985);
        }
        .history-tab:focus-visible,
        .history-back:focus-visible {
          outline: 2px solid #f0d16c;
          outline-offset: 2px;
        }
        .history-content {
          min-height: calc(100dvh - 228px);
          padding: 14px 10px 36px;
        }
        .history-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .history-entry {
          display: flex;
          width: 100%;
          min-height: 80px;
          align-items: center;
          gap: 11px;
          overflow: hidden;
          border: 1px solid #363330;
          border-radius: 10px;
          padding: 12px 13px;
          background: linear-gradient(140deg, #222 0%, #1b1b1b 100%);
          box-shadow: 0 3px 9px rgba(0, 0, 0, .18);
        }
        .history-entry-icon {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          place-items: center;
        }
        .history-entry-icon img {
          display: block;
          width: 30px;
          height: 30px;
          object-fit: contain;
        }
        .history-entry-copy {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          justify-content: center;
          gap: 4px;
        }
        .history-entry-title {
          overflow: hidden;
          color: #e6e5e3;
          font-size: 16px;
          font-weight: 400;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .history-entry-date {
          overflow: hidden;
          color: #979797;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .history-entry-amount {
          flex: 0 0 auto;
          color: #f2d47c;
          font-size: 16px;
          font-weight: 600;
          line-height: 1.2;
          text-align: right;
          white-space: nowrap;
        }
        .history-entry-amount.is-negative {
          color: #f2d47c;
        }
        .history-entry-amount.is-neutral {
          color: #d8d5cf;
        }
        .history-empty {
          display: flex;
          min-height: 240px;
          align-items: center;
          justify-content: flex-start;
          gap: 0;
          padding-top: 2px;
          color: #d2d0cd;
          font-size: 15px;
          text-align: center;
        }
        .history-empty .shared-empty-state-image {
          width: min(180px, 70%);
          height: 138px;
          opacity: .48;
        }
        .history-load-error {
          margin: 18px 0 0;
          color: #f2c4c4;
          text-align: center;
          font-size: 14px;
        }
        @media (max-width: 370px) {
          .history-title { font-size: 18px; }
          .history-tabs { gap: 8px; }
          .history-tab { min-height: 43px; font-size: 15px; }
          .history-content { padding-right: 9px; padding-left: 9px; }
          .history-entry { gap: 8px; padding-right: 10px; padding-left: 10px; }
          .history-entry-title { font-size: 14px; }
          .history-entry-date { font-size: 12px; }
          .history-entry-amount { font-size: 14px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .history-tab { transition: none; }
        }
        .history-tabs {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          grid-auto-rows: 45px;
          align-items: stretch;
        }
        .history-tabs > .history-tab {
          width: 100%;
          height: 45px;
          min-height: 45px;
          align-self: stretch;
          justify-self: stretch;
          margin: 0;
        }
        .history-tabs > .history-tab:not(.active) {
          border-color: #5a503b;
          background: #262626;
          color: #f2d47c;
        }
        .history-screen nav.history-tabs {
          position: relative !important;
          top: auto !important;
          z-index: 5 !important;
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          visibility: visible !important;
          opacity: 1 !important;
        }
        .history-screen nav.history-tabs > button.history-tab {
          display: flex !important;
          width: 100% !important;
          height: 45px !important;
          min-height: 45px !important;
          visibility: visible !important;
          opacity: 1 !important;
          border: 1px solid #5a503b !important;
          background: #262626 !important;
          color: #f2d47c !important;
          font-size: 16px !important;
        }
        .history-screen nav.history-tabs > button.history-tab.active {
          border-color: transparent !important;
          background: linear-gradient(105deg, #dfb432 0%, #ffdc79 100%) !important;
          color: #17130c !important;
          font-weight: 700 !important;
        }
        .history-page {
          overflow-x: clip;
          background: #f4f5f4;
          color: #171a18;
          font-family: Inter, Arial, system-ui, sans-serif;
        }
        .history-screen {
          width: min(100%, 512px);
          overflow: visible;
          background: #fff;
        }
        .history-screen::before {
          display: none !important;
        }
        .history-header {
          position: sticky;
          top: 0;
          z-index: 50;
          height: 52px;
          background: #15975a;
          color: #fff;
          box-shadow: 0 2px 5px rgba(0, 0, 0, .12);
        }
        .history-back {
          left: 7px;
          display: flex;
          width: 88px;
          align-items: center;
          justify-content: flex-start;
          gap: 2px;
          color: #fff;
          font-size: 15px;
          text-decoration: none;
          white-space: nowrap;
        }
        .history-back svg {
          width: 23px;
          height: 23px;
          flex: 0 0 auto;
        }
        .history-title {
          color: #fff;
          font-size: clamp(17px, 4.4vw, 20px);
          font-weight: 600;
        }
        .history-balance-card {
          height: clamp(190px, 41.2vw, 211px);
          margin: 32px 4% 18px;
          border-radius: 20px;
          padding: 25px 20px;
          background: #15975a;
          color: #fff;
        }
        .history-balance-grid {
          display: flex;
          width: 100%;
          height: 100%;
          align-items: stretch;
          justify-content: center;
          margin: 0;
        }
        .history-balance-item {
          width: 100%;
          align-items: stretch;
          justify-content: flex-start;
          gap: 15px;
          text-align: left;
        }
        .history-balance-label {
          display: block;
          color: rgba(255, 255, 255, .86);
          font-size: 16px;
          text-align: left;
        }
        .history-balance-value {
          display: flex;
          width: 100%;
          align-items: baseline;
          justify-content: center;
          color: #fff;
          font-size: clamp(29px, 7vw, 36px);
          text-align: center;
        }
        .history-tabs {
          position: static;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          min-height: 55px;
          margin: 0;
          padding: 0 4%;
          border-bottom: 1px solid #e5ece7;
          background: #fff;
        }
        .history-screen nav.history-tabs > button.history-tab {
          height: 55px !important;
          min-height: 55px !important;
          border: 0 !important;
          border-bottom: 3px solid transparent !important;
          border-radius: 0 !important;
          background: #fff !important;
          color: #198552 !important;
          font-size: clamp(14px, 3.8vw, 17px) !important;
          font-weight: 600 !important;
        }
        .history-screen nav.history-tabs > button.history-tab.active {
          border-bottom-color: #15975a !important;
          background: #fff !important;
          color: #15975a !important;
          font-weight: 700 !important;
        }
        .history-tab:focus-visible,
        .history-back:focus-visible {
          outline: 2px solid #15975a;
          outline-offset: 2px;
        }
        .history-content {
          min-height: calc(100dvh - 300px);
          padding: 12px 4% calc(92px + env(safe-area-inset-bottom, 0px));
          background: #fff;
        }
        .history-list {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .history-entry {
          display: grid;
          min-height: 102px;
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: auto auto;
          align-items: center;
          gap: 8px;
          overflow: hidden;
          border: 0;
          border-bottom: 1px solid #e8e8e8;
          border-radius: 0;
          padding: 18px 0 16px;
          background: #fff;
          box-shadow: none;
        }
        .history-entry-icon {
          display: none;
        }
        .history-entry-copy {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
        }
        .history-entry-title {
          max-width: none;
          color: #15975a;
          font-size: clamp(16px, 4.2vw, 20px);
          font-weight: 700;
        }
        .history-entry-date {
          max-width: 100%;
          color: #929a95;
          font-size: clamp(11px, 3vw, 14px);
          text-align: right;
        }
        .history-entry-amount {
          justify-self: start;
          color: #368b4b;
          font-size: clamp(16px, 4vw, 20px);
          font-weight: 700;
        }
        .history-entry-values {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          min-width: 0;
        }
        .history-entry-balance {
          display: flex;
          align-items: baseline;
          gap: 5px;
          color: #368b4b;
          font-size: clamp(10px, 2.8vw, 14px);
          white-space: nowrap;
        }
        .history-entry-balance strong {
          font-weight: 700;
        }
        .history-entry-amount.is-negative {
          color: #c5223d;
        }
        .history-entry-amount.is-neutral {
          color: #78817a;
        }
        .history-empty {
          min-height: 240px;
          justify-content: center;
          color: #929a95;
          text-align: center;
        }
        .history-empty .shared-empty-state-image {
          display: none;
        }
        .history-load-error {
          color: #b32638;
        }
        .history-end-label {
          margin: 40px 0 0;
          color: #929a95;
          font-size: 14px;
          text-align: center;
        }
        @media (max-width: 370px) {
          .history-title { font-size: 17px; }
          .history-content { padding-right: 4%; padding-left: 4%; }
          .history-entry { min-height: 96px; }
          .history-entry-copy { gap: 6px; }
          .history-entry-date { font-size: 10px; }
        }
      `}</style>

      <div className="history-screen">
        <header className="history-header">
          <Link href="/account" className="history-back" data-testid="button-back" aria-label="Retour au compte">
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </Link>
          <h1 className="history-title">Détails de l’actif</h1>
        </header>

        <section className="history-balance-card" aria-label="Solde du compte">
          <div className="history-balance-grid">
            <div className="history-balance-item">
              <span className="history-balance-label">Solde actuel</span>
              <strong className="history-balance-value">
                {formatAmount(user.balance || "0")} {currency}
              </strong>
            </div>
          </div>
        </section>

        <nav className="history-tabs" aria-label="Filtrer les mouvements">
          <button
            type="button"
            className={`history-tab ${activeTab === "all" ? "active" : ""}`}
            onClick={() => setActiveTab("all")}
            aria-pressed={activeTab === "all"}
            data-testid="tab-all"
          >
            Tout
          </button>
          <button
            type="button"
            className={`history-tab ${activeTab === "income" ? "active" : ""}`}
            onClick={() => setActiveTab("income")}
            aria-pressed={activeTab === "income"}
            data-testid="tab-income"
          >
            Revenus
          </button>
        </nav>

        <section className="history-content" aria-live="polite">
          {isLoading ? (
            <div className="history-empty">
              <Loader2 className="animate-spin" />
            </div>
          ) : isError ? (
            <p className="history-load-error">Impossible de charger cet historique. Réessayez plus tard.</p>
          ) : visibleRecords.length > 0 ? (
            <>
              <div className="history-list">
                {visibleRecords.map((entry) => (
                  <BalanceRecordRow
                    key={entry.id}
                    entry={entry}
                    currency={currency}
                    currentBalance={user.balance || "0"}
                  />
                ))}
              </div>
              <p className="history-end-label">Aucune autre donnée</p>
            </>
          ) : (
            <EmptyState className="history-empty" fixedPage>
              <span>Aucun relevé pour le moment.</span>
            </EmptyState>
          )}
        </section>
      </div>
    </main>
  );
}
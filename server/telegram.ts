const TELEGRAM_API = "https://api.telegram.org";
import { storage } from "./storage";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

export async function sendTelegramMessage(message: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const response = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Telegram HTTP ${response.status}: ${body.slice(0, 200)}`);
  }
}

export type DepositResubmissionNotification = {
  depositId: number;
  originalDepositId: number;
  orderNumber: string;
  originalOrderNumber: string;
  originalStatus: string;
  userId: number;
  userName: string;
  userPhone: string;
  payerName?: string | null;
  amount: number;
  currency: string;
  country: string;
  paymentMethod: string;
  recipientName?: string | null;
  paymentDestination?: string | null;
  payerPhone?: string | null;
  reference?: string | null;
  description: string;
  submittedAt: Date | string;
};

function plainTelegramValue(value: unknown, maxLength: number): string {
  const normalized = String(value ?? "—")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return formatTelegramValue((normalized || "—").slice(0, maxLength));
}

function humanizeDepositStatus(status: string): string {
  const labels: Record<string, string> = {
    rejected: "rejected",
    refused: "rejected",
    approved: "approved",
    succeeded: "approved",
    paid: "approved",
    pending: "pending",
    failed: "failed",
    cancelled: "cancelled",
    canceled: "cancelled",
    processing: "processing",
  };
  return labels[status.trim().toLowerCase()] || "under review";
}

export function buildDepositResubmissionNotification(
  data: DepositResubmissionNotification,
): string {
  const submittedAt = new Date(data.submittedAt);
  const timestamp = Number.isNaN(submittedAt.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-PH", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Asia/Manila",
    }).format(submittedAt);
  const description = formatTelegramValue(String(data.description ?? "")
    .replace(/\r\n?/g, "\n")
    .slice(0, 350));

  return [
    "📥 <b>Deposit proof resubmitted for review</b>",
    `Case: #${data.depositId}`,
    `Original deposit: #${data.originalDepositId}`,
    `Previous status: ${humanizeDepositStatus(data.originalStatus)}`,
    `Account: ${plainTelegramValue(data.userName, 55)}`,
    `Account number: ${plainTelegramValue(data.userPhone, 25)}`,
    data.payerName ? `Payer name: ${plainTelegramValue(data.payerName, 45)}` : "",
    `Amount: PHP ${plainTelegramValue(data.amount, 20)}`,
    `Country: ${plainTelegramValue(data.country, 30)}`,
    `Payment method: ${plainTelegramValue(data.paymentMethod, 35)}`,
    data.recipientName ? `Recipient: ${plainTelegramValue(data.recipientName, 40)}` : "",
    data.paymentDestination
      ? `Destination: ${plainTelegramValue(data.paymentDestination, 35)}`
      : "",
    data.payerPhone
      ? `Payer number: ${plainTelegramValue(data.payerPhone, 25)}`
      : "",
    data.reference
      ? `Reference: ${plainTelegramValue(data.reference, 50)}`
      : "",
    "Payment screenshot attached.",
    `Description: ${description}`,
    `Submitted: ${timestamp}`,
  ].filter(Boolean).join("\n").slice(0, 1024);
}

export async function sendTelegramPhoto(
  photoDataUrl: string,
  caption: string,
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    throw new Error("Le bot Telegram ou le groupe administrateur n'est pas configuré");
  }

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(photoDataUrl);
  if (!match) throw new Error("Le justificatif image est invalide.");

  const [, mimeType, encoded] = match;
  const extension = mimeType === "image/jpeg" ? "jpg" : mimeType.slice("image/".length);
  const form = new FormData();
  form.set("chat_id", chatId);
  form.set("caption", caption.slice(0, 1024));
  form.set("photo", new Blob([Buffer.from(encoded, "base64")], { type: mimeType }), `justificatif.${extension}`);

  const response = await fetch(`${TELEGRAM_API}/bot${token}/sendPhoto`, {
    method: "POST",
    body: form,
  });
  const result = await response.json().catch(() => null) as { ok?: boolean; description?: string } | null;
  if (!response.ok || result?.ok === false) {
    throw new Error(`Telegram sendPhoto HTTP ${response.status}${result?.description ? `: ${result.description}` : ""}`);
  }
}

export function formatTelegramValue(value: unknown): string {
  return escapeHtml(value);
}

export type RobotPayErrorNotification = {
  path: string;
  method: string;
  status: number;
  error: unknown;
  userId?: unknown;
  amount?: unknown;
  country?: unknown;
  operator?: unknown;
};

function summarizePaymentProblem(error: unknown, status?: number): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const normalized = message.toLowerCase();

  if (/insufficient.*(balance|funds)|solde insuffisant/.test(normalized)) {
    return "Your available balance is too low to make this payment.";
  }
  if (/timeout|timed out|etimedout|econnaborted/.test(normalized)) {
    return "The payment service is not responding. Try again in a few minutes.";
  }
  if (/econnrefused|enotfound|network|fetch failed|connection/.test(normalized)) {
    return "Connection to the payment service failed. Try again later.";
  }
  if (/unauthori[sz]ed|invalid.*(key|token)|signature/.test(normalized)) {
    return "The payment could not be verified. Check the service configuration.";
  }
  if (status !== undefined && status >= 500) {
    return "The payment service encountered a problem. Try again later.";
  }
  if (status !== undefined && status >= 400) {
    return "The payment was declined. Check the details and try again.";
  }
  return "The payment did not go through. Check the details and try again.";
}

export function buildRobotPayErrorNotification(data: RobotPayErrorNotification): string {
  return [
    "⚠️ <b>Payment failed</b>",
    data.userId !== undefined ? `Account: #${formatTelegramValue(data.userId)}` : "",
    data.amount !== undefined ? `Amount requested: <b>PHP ${formatTelegramValue(data.amount)}</b>` : "",
    data.country ? `Country: ${formatTelegramValue(data.country)}` : "",
    data.operator ? `Operator: ${formatTelegramValue(data.operator)}` : "",
    `Reason: ${formatTelegramValue(summarizePaymentProblem(data.error, data.status))}`,
  ].filter(Boolean).join("\n");
}

export async function sendTelegramPaymentError(data: RobotPayErrorNotification): Promise<void> {
  if (!isTelegramConfigured()) {
    throw new Error("The Telegram bot or administrator group is not configured.");
  }
  await sendTelegramMessage(buildRobotPayErrorNotification(data));
}

export type ManualDepositNotification = {
  depositId: number;
  userId: number;
  userName: string;
  userPhone: string;
  payerPhone: string;
  amount: number;
  currency: string;
  country: string;
  operator: string;
  paymentType: "numéro" | "lien";
  paymentDestination: string;
  recipientName?: string | null;
  paymentNumberId: number;
  reference?: string | null;
  paymentMessage?: string | null;
  createdAt: Date | string;
};

export function buildManualDepositNotification(data: ManualDepositNotification): string {
  const createdAt = new Date(data.createdAt);
  const timestamp = Number.isNaN(createdAt.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-PH", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Asia/Manila",
    }).format(createdAt);
  return [
    "💳 <b>New deposit awaiting review</b>",
    `Case: <b>#${formatTelegramValue(data.depositId)}</b> — pending`,
    `Account: ${formatTelegramValue(data.userName)}`,
    `Account number: <code>${formatTelegramValue(data.userPhone)}</code>`,
    `Payer number: <code>${formatTelegramValue(data.payerPhone)}</code>`,
    `Amount: <b>PHP ${formatTelegramValue(data.amount)}</b>`,
    `Country: ${formatTelegramValue(data.country)}`,
    `Operator: ${formatTelegramValue(data.operator)}`,
    `Payment type: ${data.paymentType === "numéro" ? "number" : "link"}`,
    `Recipient: ${formatTelegramValue(data.recipientName || "—")}`,
    `Payment number or link: <code>${formatTelegramValue(data.paymentDestination)}</code>`,
    data.reference ? `Payment reference: <code>${formatTelegramValue(data.reference)}</code>` : "",
    data.paymentMessage
      ? `Customer message:\n<pre>${formatTelegramValue(data.paymentMessage)}</pre>`
      : "",
    `Received: ${formatTelegramValue(timestamp)}`,
  ].filter(Boolean).join("\n");
}

async function telegramRequest(method: string, body: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const response = await fetch(`${TELEGRAM_API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null) as { ok?: boolean; description?: string; result?: any } | null;
  if (!response.ok || result?.ok === false) {
    const description = result?.description ? `: ${result.description}` : "";
    throw new Error(`Telegram ${method} HTTP ${response.status}${description}`);
  }
  return result;
}

async function handleTelegramCommand(text: string, chatId: string) {
  const command = text.trim().split(/\s+/)[0].toLowerCase().split("@")[0];
  if (command === "/help" || command === "/start") {
    return [
      "⛏️ <b>Commandes Scotgold</b>",
      "/stats — statistiques de la plateforme",
      "/solde — soldes et montants en attente",
      "/pending — dépôts et retraits en attente",
      "/help — afficher cette aide",
    ].join("\n");
  }
  if (command === "/stats") {
    const stats = await storage.getStats();
    return [
      "📊 <b>Statistiques</b>",
      `Utilisateurs : ${formatTelegramValue(stats.totalUsers)}`,
      `Nouveaux aujourd'hui : ${formatTelegramValue(stats.todayUsers)}`,
      `Utilisateurs avec produit : ${formatTelegramValue(stats.usersWithProducts)}`,
      `Approved deposits: PHP ${formatTelegramValue(stats.totalDeposits)}`,
      `Approved withdrawals: PHP ${formatTelegramValue(stats.totalWithdrawals)}`,
    ].join("\n");
  }
  if (command === "/solde") {
    const stats = await storage.getStats();
    return [
      "💰 <b>État des montants</b>",
      `Dépôts en attente : ${formatTelegramValue(stats.pendingDeposits)} (${formatTelegramValue(stats.pendingDepositsCount)})`,
      `Retraits en attente : ${formatTelegramValue(stats.pendingWithdrawals)} (${formatTelegramValue(stats.pendingWithdrawalsCount)})`,
    ].join("\n");
  }
  if (command === "/pending") {
    const [deposits, withdrawals] = await Promise.all([
      storage.getDeposits("pending"),
      storage.getWithdrawals("pending"),
    ]);
    const depositLines = deposits.slice(0, 10).map((item) =>
      `• Deposit #${item.id} — PHP ${item.amount} — ${item.user?.fullName || "User"}`,
    );
    const withdrawalLines = withdrawals.slice(0, 10).map((item) =>
      `• Withdrawal #${item.id} — PHP ${item.amount} — ${item.user?.fullName || "User"}`,
    );
    return [
      "⏳ <b>Opérations en attente</b>",
      "<b>Dépôts</b>",
      ...(depositLines.length ? depositLines : ["Aucun dépôt en attente"]),
      "<b>Retraits</b>",
      ...(withdrawalLines.length ? withdrawalLines : ["Aucun retrait en attente"]),
    ].join("\n");
  }
  return "Commande inconnue. Utilise /help.";
}

export async function sendDailyTelegramSummary(): Promise<void> {
  if (!isTelegramConfigured()) return;
  const stats = await storage.getStats();
  await sendTelegramMessage([
    "📋 <b>Résumé détaillé de la plateforme</b>",
    `Utilisateurs : ${formatTelegramValue(stats.totalUsers)}`,
    `Nouveaux utilisateurs : ${formatTelegramValue(stats.todayUsers)}`,
    `Utilisateurs avec produit : ${formatTelegramValue(stats.usersWithProducts)}`,
    `Total balance: PHP ${formatTelegramValue(stats.totalBalance)}`,
    `Total earnings: PHP ${formatTelegramValue(stats.totalEarnings)}`,
    `Commissions: PHP ${formatTelegramValue(stats.totalCommissions)}`,
    `Today's deposits: PHP ${formatTelegramValue(stats.todayDeposits)}`,
    `Total deposits: PHP ${formatTelegramValue(stats.totalDeposits)}`,
    `Today's withdrawals: PHP ${formatTelegramValue(stats.todayWithdrawals)}`,
    `Total withdrawals: PHP ${formatTelegramValue(stats.totalWithdrawals)}`,
    `Pending deposits: PHP ${formatTelegramValue(stats.pendingDeposits)} (${formatTelegramValue(stats.pendingDepositsCount)})`,
    `Pending withdrawals: PHP ${formatTelegramValue(stats.pendingWithdrawals)} (${formatTelegramValue(stats.pendingWithdrawalsCount)})`,
  ].join("\n"));
}

export async function sendTelegramSecurityAlert(ip: string, attemptMessage: string): Promise<void> {
  await sendTelegramMessage([
    "🚨 <b>Alerte de sécurité</b>",
    "Trop de tentatives de connexion administrateur ou utilisateur.",
    `Erreur : <code>${formatTelegramValue(attemptMessage)}</code>`,
    `Adresse IP : <code>${formatTelegramValue(ip)}</code>`,
    "Accès temporairement bloqué pendant 15 minutes.",
  ].join("\n"));
}

export type InpayErrorNotification = {
  operation: string;
  error: unknown;
  country?: string;
  amount?: unknown;
  reference?: unknown;
  recordId?: unknown;
};

export function buildInpayErrorNotification(params: InpayErrorNotification): string {
  const operation = /retrait|payout|withdraw/i.test(params.operation)
    ? "Withdrawal payout"
    : /solde|balance/i.test(params.operation)
      ? "Balance check"
      : "Payment operation";
  return [
    "⚠️ <b>InPay operation failed</b>",
    `Action: ${operation}`,
    params.recordId !== undefined ? `Case: #${formatTelegramValue(params.recordId)}` : "",
    params.reference ? `Reference: ${formatTelegramValue(params.reference)}` : "",
    params.country ? `Country: ${formatTelegramValue(params.country)}` : "",
    params.amount !== undefined ? `Amount: <b>PHP ${formatTelegramValue(params.amount)}</b>` : "",
    `Reason: ${formatTelegramValue(summarizePaymentProblem(params.error))}`,
    "Check the merchant account details, then try again.",
  ].filter(Boolean).join("\n");
}

export async function sendTelegramInpayError(params: InpayErrorNotification): Promise<void> {
  await sendTelegramMessage(buildInpayErrorNotification(params));
}

export function startTelegramBot(): void {
  if (!isTelegramConfigured()) return;
  let updateOffset = 0;
  let polling = false;
  const poll = async () => {
    if (polling) return;
    polling = true;
    try {
      const response = await telegramRequest("getUpdates", {
        offset: updateOffset,
        timeout: 0,
        allowed_updates: ["message"],
      });
      for (const update of response?.result || []) {
        updateOffset = Math.max(updateOffset, Number(update.update_id) + 1);
        const message = update.message;
        if (!message?.text || String(message.chat?.id) !== String(process.env.TELEGRAM_CHAT_ID)) continue;
        const reply = await handleTelegramCommand(message.text, String(message.chat.id));
        const adminBaseUrl = process.env.PUBLIC_APP_URL?.trim().replace(/\/+$/, "")
          || (process.env.REPLIT_DEV_DOMAIN?.trim()
            ? `https://${process.env.REPLIT_DEV_DOMAIN.trim()}`
            : "");
        const adminUrl = adminBaseUrl ? `${adminBaseUrl}/admin` : "";
        const replyBody: Record<string, unknown> = {
          chat_id: message.chat.id,
          text: reply,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        };
        if (adminUrl) {
          replyBody.reply_markup = {
            inline_keyboard: [[
              { text: "Ouvrir l'administration", url: adminUrl },
            ]],
          };
        }
        await telegramRequest("sendMessage", replyBody);
      }
    } catch (error: any) {
      console.error("[telegram] command polling failed:", error.message);
    } finally {
      polling = false;
    }
  };
  void poll();
  setInterval(() => void poll(), 5000);
}
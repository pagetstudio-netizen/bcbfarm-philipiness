import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CircleHelp, Clock3, CreditCard, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";

type ProviderValue = string | number | boolean | null | undefined;

interface ClaudePayStatus {
  balance?: ProviderValue;
  gcash_direct?: ProviderValue;
  maya?: ProviderValue;
  payout?: ProviderValue;
}

function hasValue(value: ProviderValue) {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") {
    const normalized = value.trim();
    return normalized !== "" && normalized !== "—" && normalized !== "-";
  }
  return true;
}

function formatBalance(value: ProviderValue) {
  if (!hasValue(value)) return null;
  const amount = typeof value === "number" ? value : Number(String(value).replace(/,/g, "").trim());
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function availability(value: ProviderValue): { label: string; tone: "available" | "unavailable" | "unknown" } {
  if (typeof value === "boolean") {
    return value
      ? { label: "Available", tone: "available" }
      : { label: "Unavailable", tone: "unavailable" };
  }
  if (typeof value === "number") {
    return value === 1
      ? { label: "Available", tone: "available" }
      : value === 0
        ? { label: "Unavailable", tone: "unavailable" }
        : { label: "Status unconfirmed", tone: "unknown" };
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "active", "available", "enabled", "online", "success"].includes(normalized)) {
      return { label: "Available", tone: "available" };
    }
    if (["false", "0", "inactive", "unavailable", "disabled", "offline", "failed"].includes(normalized)) {
      return { label: "Unavailable", tone: "unavailable" };
    }
  }
  return { label: "Status unconfirmed", tone: "unknown" };
}

function ChannelStatus({
  label,
  value,
  interpretAsProviderSwitch = false,
}: {
  label: string;
  value: ProviderValue;
  interpretAsProviderSwitch?: boolean;
}) {
  const status = availability(value);
  const statusTone = interpretAsProviderSwitch && status.tone === "unavailable" ? "unknown" : status.tone;
  const statusLabel =
    interpretAsProviderSwitch && status.tone === "unavailable" ? "Provider reports off" : status.label;
  const toneClasses = {
    available: "border-emerald-200 bg-emerald-50 text-emerald-800",
    unavailable: "border-rose-200 bg-rose-50 text-rose-800",
    unknown: "border-slate-200 bg-slate-50 text-slate-600",
  };
  const dotClasses = {
    available: "bg-emerald-500",
    unavailable: "bg-rose-500",
    unknown: "bg-slate-400",
  };

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0 last:pb-0">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClasses[statusTone]}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[statusTone]}`} />
        {statusLabel}
      </span>
    </div>
  );
}

export default function ClaudePayStatusCard() {
  const statusQuery = useQuery<ClaudePayStatus>({
    queryKey: ["/api/admin/claudepay/status"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/claudepay/status");
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Claude Pay status is unavailable.");
      }
      return data as ClaudePayStatus;
    },
    retry: false,
    refetchOnWindowFocus: false,
  });

  const balance = formatBalance(statusQuery.data?.balance);
  const hasProviderData = Boolean(
    statusQuery.data &&
    (hasValue(statusQuery.data.balance) ||
      hasValue(statusQuery.data.gcash_direct) ||
      hasValue(statusQuery.data.maya) ||
      hasValue(statusQuery.data.payout)),
  );

  return (
    <Card className="overflow-hidden border-slate-200 shadow-sm">
      <div className="h-1 bg-gradient-to-r from-[#12396d] via-[#176c80] to-[#d5a62e]" />
      <CardContent className="p-0">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf0f7] text-[#12396d]">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Provider operations</p>
              <h3 className="mt-0.5 text-base font-semibold text-slate-900">Claude Pay</h3>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-2 border-slate-200 bg-white"
            onClick={() => statusQuery.refetch()}
            disabled={statusQuery.isFetching}
            aria-label="Refresh Claude Pay status"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${statusQuery.isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] sm:p-5">
          <section className="rounded-xl bg-[#f2f5f8] p-4" aria-label="Claude Pay balance">
            <div className="flex items-center gap-2 text-slate-600">
              <Wallet className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">Available balance</span>
            </div>
            {statusQuery.isLoading ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-8 w-40 bg-slate-200" />
                <Skeleton className="h-3 w-28 bg-slate-200" />
              </div>
            ) : statusQuery.isError ? (
              <div className="mt-3 flex items-start gap-2 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Balance could not be retrieved.</span>
              </div>
            ) : balance !== null ? (
              <>
                <p className="mt-2 break-words text-3xl font-semibold tabular-nums tracking-tight text-[#102c4f]">
                  <span className="mr-1.5 text-lg font-medium text-slate-500">PHP</span>
                  {balance}
                </p>
                <p className="mt-1 text-xs text-slate-500">Reported by the provider</p>
              </>
            ) : (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                <CircleHelp className="h-4 w-4 shrink-0" />
                Balance not reported
              </div>
            )}
          </section>

          <section aria-label="Claude Pay channel status">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment channels</span>
              {!statusQuery.isLoading && !statusQuery.isError && hasProviderData && (
                <span className="text-[11px] text-slate-400">Live provider response</span>
              )}
            </div>

            {statusQuery.isLoading ? (
              <div className="space-y-3 pt-2">
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
              </div>
            ) : statusQuery.isError ? (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">
                <p className="font-medium">Provider status unavailable</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-700">
                  {statusQuery.error instanceof Error ? statusQuery.error.message : "Unable to retrieve provider status."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 h-8 border-rose-200 bg-white text-rose-800 hover:bg-rose-100"
                  onClick={() => statusQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : !hasProviderData ? (
              <div className="mt-3 flex min-h-24 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
                <CircleHelp className="mb-1.5 h-4 w-4 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">No provider details returned</p>
                <p className="mt-0.5 text-xs text-slate-500">Refresh to check the latest response.</p>
              </div>
            ) : (
              <>
                <ChannelStatus
                  label="GCash switch"
                  value={statusQuery.data?.gcash_direct}
                  interpretAsProviderSwitch
                />
                <ChannelStatus label="Maya" value={statusQuery.data?.maya} />
                <ChannelStatus label="Payout" value={statusQuery.data?.payout} />
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  The provider switch flag may not match live GCash H5 QRPH transfer results. Check transaction records for actual payment outcomes.
                </p>
              </>
            )}
          </section>
        </div>

        {statusQuery.dataUpdatedAt > 0 && !statusQuery.isError && (
          <div className="flex items-center gap-1.5 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500 sm:px-5">
            {statusQuery.isFetching ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : (
              <Clock3 className="h-3 w-3" />
            )}
            {statusQuery.isFetching ? "Refreshing provider data" : `Last checked ${new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" }).format(statusQuery.dataUpdatedAt)}`}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import EmptyState from "@/components/empty-state";
import { Input } from "@/components/ui/input";
import { AlertCircle, ChevronLeft, ChevronRight, History, Loader2, Search } from "lucide-react";

interface AuditLogEntry {
  id: number;
  adminId: number;
  actorName: string;
  actorPhone: string;
  actorCountry: string;
  actorIsAdmin: boolean;
  actorIsBanker: boolean;
  action: string;
  targetUserId: number | null;
  targetName: string | null;
  targetPhone: string | null;
  targetCountry: string | null;
  details: string;
  createdAt: string;
}

interface AuditLogPage {
  items: AuditLogEntry[];
  hasMore: boolean;
  limit: number;
  offset: number;
}

const PAGE_SIZE = 50;

const ACTION_LABELS: Record<string, string> = {
  approve_deposit: "Deposit approved",
  reject_deposit: "Deposit rejected",
  approve_withdrawal: "Withdrawal approved",
  reject_withdrawal: "Withdrawal rejected",
  update_balance: "Balance updated",
  update_withdrawal_wallet: "Withdrawal account updated",
  send_withdrawal_to_inpay: "Withdrawal sent to InPay",
  send_withdrawal_to_drimpay: "Withdrawal sent to DrimPay",
  send_withdrawal_to_clapay: "Withdrawal sent to ClaPay",
  send_withdrawal_to_ppaypros: "Withdrawal sent to PPayPros",
  reset_password: "Password reset",
  ban_user: "Account suspended",
  toggle_ban: "Suspension status changed",
  toggle_withdrawal: "Withdrawal permissions changed",
  toggle_promoter: "Promoter status changed",
  toggle_must_invite: "Referral requirement changed",
  toggle_admin: "Administrator role changed",
  toggle_super_admin: "Super administrator role changed",
  toggle_banker: "Banker role changed",
  update_admin_pin: "Administrator PIN changed",
  toggle_password_required: "Administrator password requirement changed",
  assign_product: "Product assigned",
  revoke_product: "Product revoked",
  grant_fortune_wheel_spins: "Wheel spins granted",
  create_product: "Product created",
  update_product: "Product updated",
  create_channel: "Channel created",
  update_channel: "Channel updated",
  delete_channel: "Channel deleted",
  block_ip: "IP address blocked",
  unblock_ip: "IP address unblocked",
  update_settings: "Settings updated",
  reset_stats: "Statistics reset",
  create_gift_code: "Gift code created",
  delete_gift_code: "Gift code deleted",
};

function getActionLabel(action: string) {
  return ACTION_LABELS[action] || action.replace(/[_-]+/g, " ");
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : date.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminAuditLog() {
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const { data, isLoading, isError, error } = useQuery<AuditLogPage>({
    queryKey: ["/api/admin/audit-logs", offset, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(offset),
        search,
      });
      const response = await apiRequest("GET", `/api/admin/audit-logs?${params}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load the audit log.");
      return result as AuditLogPage;
    },
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-semibold">Administrator audit log</h2>
              <p className="text-sm text-muted-foreground">
                Only actions by administrators and bankers who are not super administrators appear here.
              </p>
            </div>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setOffset(0);
              }}
              placeholder="Search name, number, action, or reference"
              className="pl-9"
              aria-label="Search the audit log"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading audit log…
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error instanceof Error ? error.message : "Could not load the audit log."}
          </CardContent>
        </Card>
      ) : data?.items.length ? (
        <>
          <div className="space-y-3">
            {data.items.map((entry) => (
              <Card key={entry.id} data-testid={`audit-log-entry-${entry.id}`}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{getActionLabel(entry.action)}</Badge>
                    <time className="text-xs text-muted-foreground" dateTime={entry.createdAt}>
                      {formatDate(entry.createdAt)}
                    </time>
                  </div>
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Action performed by</p>
                      <p className="break-words font-semibold">{entry.actorName}</p>
                      <p className="break-all text-muted-foreground">
                        {entry.actorPhone} · {entry.actorCountry}
                      </p>
                      <p className="text-xs text-muted-foreground">
                          {entry.actorIsAdmin ? "Administrator" : entry.actorIsBanker ? "Banker" : "Staff"}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Affected account</p>
                      {entry.targetUserId === null ? (
                        <p className="text-muted-foreground">General platform action</p>
                      ) : (
                        <>
                          <p className="break-words font-medium">{entry.targetName || `User #${entry.targetUserId}`}</p>
                          <p className="break-all text-muted-foreground">
                            {entry.targetPhone || "Phone not provided"}
                            {entry.targetCountry ? ` · ${entry.targetCountry}` : ""}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/60 p-3 text-sm">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Details</p>
                    <p className="break-words whitespace-pre-wrap">{entry.details}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Page {Math.floor(offset / PAGE_SIZE) + 1} · {data.items.length} action(s)
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOffset((current) => Math.max(current - PAGE_SIZE, 0))}
                disabled={offset === 0}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOffset((current) => current + PAGE_SIZE)}
                disabled={!data.hasMore}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="p-6">
            <EmptyState size="compact" className="text-sm text-muted-foreground">
              <p>{search ? "No actions match this search." : "No actions have been recorded for non-super-admin administrators."}</p>
            </EmptyState>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Check, X, Ban, Search, Loader2, ImageIcon, MessageSquare, RefreshCw, Copy } from "lucide-react";
import type { Deposit } from "@shared/schema";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import EmptyState from "@/components/empty-state";

interface DepositWithUser extends Deposit {
  user: {
    id: number;
    fullName: string;
    phone: string;
    country: string;
    email?: string | null;
    isPromoter: boolean;
  };
}

export default function AdminDeposits() {
  const { toast } = useToast();
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [screenshotModal, setScreenshotModal] = useState<string | null>(null);

  const { data: allDeposits, isLoading } = useQuery<DepositWithUser[]>({
    queryKey: ["/api/admin/deposits"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/deposits?status=all`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch deposits");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const deposits = allDeposits?.filter(d =>
    statusFilter === "all" ? true :
    statusFilter === "pending" ? (d.status === "pending" || d.status === "processing") :
    d.status === statusFilter
  );

  const [processingId, setProcessingId] = useState<number | null>(null);
  const [copyingClaudePayId, setCopyingClaudePayId] = useState<number | null>(null);

  const copyClaudePaySupportInfo = async (id: number) => {
    setCopyingClaudePayId(id);
    try {
      const response = await fetch(`/api/admin/deposits/${id}/claudepay/support-info`, {
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      toast({ title: "Claude Pay support details copied", description: "The request signature is included; the merchant secret is never copied." });
    } catch (error: any) {
      toast({ title: "Could not copy Claude Pay details", description: error.message, variant: "destructive" });
    } finally {
      setCopyingClaudePayId(null);
    }
  };

  const processMutation = useMutation({
    mutationFn: async ({ id, action, ban }: { id: number; action: "approve" | "reject"; ban?: boolean }) => {
      setProcessingId(id);
      const res = await fetch(`/api/admin/deposits/${id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ban }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Deposit processed" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const drimpayStatusMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const response = await fetch(`/api/admin/deposits/${id}/drimpay/status`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return data as { status: string; providerStatus?: string };
    },
    onSuccess: ({ status, providerStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      const checkedStatus = providerStatus || status;
      const label = checkedStatus === "approved" ? "approved" : checkedStatus === "rejected" ? "rejected" : "still processing";
      toast({ title: "DrimPay status checked", description: `The deposit is ${label}.` });
    },
    onError: (error: any) => {
      toast({ title: "DrimPay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const clapayStatusMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const response = await fetch(`/api/admin/deposits/${id}/clapay/status`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return data as { status: string; providerStatus?: string };
    },
    onSuccess: ({ status, providerStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      const checkedStatus = providerStatus || status;
      const label = checkedStatus === "approved" ? "approved" : checkedStatus === "rejected" ? "rejected" : "still processing";
      toast({ title: "ClaPay status checked", description: `The deposit is ${label}.` });
    },
    onError: (error: any) => {
      toast({ title: "ClaPay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const claudePayStatusMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const response = await fetch(`/api/admin/deposits/${id}/claudepay/status`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return data as { status: string; providerStatus?: string; orderId?: string };
    },
    onSuccess: ({ status, providerStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      const checkedStatus = providerStatus || status;
      const label = checkedStatus === "approved" ? "approved" : checkedStatus === "rejected" ? "rejected" : "still processing";
      toast({ title: "Claude Pay status checked", description: `The deposit is ${label}.` });
    },
    onError: (error: any) => {
      toast({ title: "Claude Pay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const filteredDeposits = deposits?.filter(d =>
    d.accountNumber.includes(filter) ||
    d.user.phone.includes(filter) ||
    d.user.fullName.toLowerCase().includes(filter.toLowerCase()) ||
    (d.reference && d.reference.toLowerCase().includes(filter.toLowerCase())) ||
    ((d as any).inpayOutTradeNo && (d as any).inpayOutTradeNo.toLowerCase().includes(filter.toLowerCase())) ||
    ((d as any).inpayOrderNumber && (d as any).inpayOrderNumber.toLowerCase().includes(filter.toLowerCase())) ||
    ((d as any).drimpayReference && (d as any).drimpayReference.toLowerCase().includes(filter.toLowerCase())) ||
    ((d as any).drimpayOrderId && (d as any).drimpayOrderId.toLowerCase().includes(filter.toLowerCase())) ||
    (d.clapayTransactionId && d.clapayTransactionId.toLowerCase().includes(filter.toLowerCase())) ||
    (d.claudePayOrderId && d.claudePayOrderId.toLowerCase().includes(filter.toLowerCase())) ||
    ((d as any).channelName && (d as any).channelName.toLowerCase().includes(filter.toLowerCase())) ||
    (d.resubmittedFromDepositId !== null && d.resubmittedFromDepositId !== undefined &&
      getTransactionOrderNumber("deposit", d.resubmittedFromDepositId).includes(filter.toLowerCase())) ||
    getTransactionOrderNumber("deposit", d.id).includes(filter.toLowerCase()) ||
    String(d.id).includes(filter)
  ) || [];

  const pendingCount = allDeposits?.filter(d => d.status === "pending" || d.status === "processing").length || 0;

  return (
    <div className="space-y-4">
      {pendingCount > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-xl p-3 flex items-center gap-2">
          <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
          <p className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
            {pendingCount} deposit{pendingCount === 1 ? "" : "s"} awaiting review
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, number, or reference..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-10"
            data-testid="input-search-deposits"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {(["pending", "approved", "rejected", "all"] as const).map((status) => (
          <Button
            key={status}
            size="sm"
            variant={statusFilter === status ? "default" : "outline"}
            onClick={() => setStatusFilter(status)}
            className="whitespace-nowrap"
            data-testid={`button-filter-${status}`}
          >
            {status === "all" ? "All" : status === "pending" ? `Pending${pendingCount > 0 ? ` (${pendingCount})` : ""}` : status === "approved" ? "Approved" : "Rejected"}
          </Button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-52" />)
        ) : filteredDeposits.length > 0 ? (
          filteredDeposits.map((deposit) => {
            const isManual = !!(deposit as any).paymentNumberId || !!(deposit as any).channelName;
            const isAshtech = !!(deposit as any).ashtechTransactionId || String((deposit as any).ashtechReference || "").startsWith("paget-studio-");
            const isDrimPay = !!(deposit as any).drimpayReference || !!(deposit as any).drimpayOrderId;
            const isClapay = !!deposit.clapayTransactionId;
            const isClaudePay = !!deposit.claudePayOrderId;
            const ashtechExpired = isAshtech && (deposit.status === "rejected" || Date.now() - new Date(deposit.createdAt).getTime() >= 3 * 60 * 60 * 1000);
            return (
              <Card key={deposit.id} className={deposit.status === "pending" ? "border-yellow-400/50" : ""}>
                <CardContent className="p-4 space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-foreground">{deposit.user.fullName}</p>
                        {deposit.user.isPromoter && <Badge className="text-xs">Promoteur</Badge>}
                        {isManual && (
                          <Badge className="text-xs bg-red-600 text-white border-red-600">
                            Manual payment
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{deposit.user.phone} · {deposit.user.country}</p>
                      {deposit.user.email && <p className="text-sm text-muted-foreground">{deposit.user.email}</p>}
                    </div>
                    <Badge variant={deposit.status === "pending" || deposit.status === "processing" ? "secondary" : deposit.status === "approved" ? "default" : "destructive"}>
                      {deposit.status === "pending" ? "Pending" : deposit.status === "processing" ? "Checking" : deposit.status === "approved" ? "Approved" : "Rejected"}
                    </Badge>
                  </div>

                  {/* Main info */}
                  <div className="grid grid-cols-2 gap-2 text-sm bg-secondary/50 rounded-xl p-3">
                    <div className="col-span-2">
                      <p className="text-muted-foreground text-xs">Order number</p>
                      <p className="font-mono font-medium">{getTransactionOrderNumber("deposit", deposit.id)}</p>
                    </div>
                    {deposit.resubmittedFromDepositId && (
                      <div className="col-span-2 rounded-lg bg-amber-50 dark:bg-amber-950 p-2">
                        <p className="text-muted-foreground text-xs">Proof submitted after a failed deposit</p>
                        <p className="font-mono text-sm font-medium">
                          Original deposit: {getTransactionOrderNumber("deposit", deposit.resubmittedFromDepositId)}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-muted-foreground text-xs">Amount</p>
                      <p className="font-bold text-lg text-primary">{deposit.amount.toLocaleString("en-PH")} PHP</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Operator</p>
                      <p className="font-medium">{deposit.paymentMethod}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Payer number</p>
                      <p className="font-mono font-medium">{deposit.accountNumber}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Date</p>
                      <p className="font-medium text-xs">
                        {new Date(deposit.createdAt).toLocaleDateString("en-PH", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        {" "}
                        {new Date(deposit.createdAt).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>

                    {/* Payment number (channel) used */}
                    {(deposit as any).channelName && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">Recipient number used</p>
                        <p className="font-bold text-red-600">{(deposit as any).channelName}</p>
                      </div>
                    )}

                    {/* Reference */}
                    <div className="col-span-2">
                      <p className="text-muted-foreground text-xs">Transaction reference / ID</p>
                      <p className="font-mono font-medium break-all">{deposit.reference?.trim() || "—"}</p>
                    </div>
                    {(deposit as any).ashtechReference && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">AshtechPay reference</p>
                        <p className="font-mono font-medium">{(deposit as any).ashtechReference}</p>
                      </div>
                    )}
                    {(deposit as any).inpayOutTradeNo && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">InPay merchant reference</p>
                        <p className="font-mono font-medium">{(deposit as any).inpayOutTradeNo}</p>
                      </div>
                    )}
                    {(deposit as any).inpayOrderNumber && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">N° commande InPay</p>
                        <p className="font-mono font-medium">{(deposit as any).inpayOrderNumber}</p>
                      </div>
                    )}
                    {(deposit as any).drimpayReference && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">DrimPay reference</p>
                        <p className="font-mono font-medium">{(deposit as any).drimpayReference}</p>
                      </div>
                    )}
                    {(deposit as any).drimpayOrderId && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">N° commande DrimPay</p>
                        <p className="font-mono font-medium">{(deposit as any).drimpayOrderId}</p>
                      </div>
                    )}
                    {deposit.clapayTransactionId && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">ClaPay reference</p>
                        <p className="font-mono font-medium">{deposit.clapayTransactionId}</p>
                      </div>
                    )}
                    {deposit.claudePayOrderId && (
                      <div className="col-span-2">
                        <p className="text-muted-foreground text-xs">Claude Pay merchant reference</p>
                        <p className="font-mono font-medium">{deposit.claudePayOrderId}</p>
                      </div>
                    )}
                    {isAshtech && ashtechExpired && deposit.status !== "approved" && (
                      <div className="col-span-2 rounded-lg bg-red-50 dark:bg-red-950 p-2 text-xs text-red-700 dark:text-red-300">
                        The transaction is still unconfirmed after 3 hours. Verify it before approving manually.
                      </div>
                    )}
                  </div>

                  {/* Payment message */}
                  {deposit.paymentMessage?.trim() && (
                    <div className="bg-orange-50 dark:bg-orange-950 rounded-xl p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <MessageSquare className="w-3.5 h-3.5 text-orange-600" />
                        <p className="text-xs font-medium text-orange-600">Payment message received</p>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap break-words">{deposit.paymentMessage}</p>
                    </div>
                  )}

                  {/* Screenshot */}
                  {(deposit as any).screenshot && (
                    <div>
                      <div className="flex items-center gap-1 mb-2">
                        <ImageIcon className="w-3.5 h-3.5 text-muted-foreground" />
                        <p className="text-xs font-medium text-muted-foreground">Screenshot</p>
                      </div>
                      <button
                        onClick={() => setScreenshotModal((deposit as any).screenshot)}
                        className="w-full rounded-xl overflow-hidden border border-border hover:border-primary transition-colors"
                        data-testid={`button-screenshot-${deposit.id}`}
                      >
                        <img
                          src={(deposit as any).screenshot}
                          alt="Capture"
                          className="w-full max-h-40 object-contain bg-secondary/30"
                        />
                      </button>
                    </div>
                  )}

                  {/* Actions */}
                  {(deposit.status === "pending" || deposit.status === "processing" || ((isAshtech || isDrimPay || isClapay) && deposit.status === "rejected")) && (
                    <div className="flex gap-2">
                      {isDrimPay && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => drimpayStatusMutation.mutate(deposit.id)}
                          disabled={processingId === deposit.id}
                          data-testid={`button-check-drimpay-deposit-${deposit.id}`}
                        >
                          {processingId === deposit.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <><RefreshCw className="w-4 h-4 mr-1" />Check DrimPay</>}
                        </Button>
                      )}
                      {isClapay && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => clapayStatusMutation.mutate(deposit.id)}
                          disabled={processingId === deposit.id}
                          data-testid={`button-check-clapay-deposit-${deposit.id}`}
                        >
                          {processingId === deposit.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <><RefreshCw className="w-4 h-4 mr-1" />Check ClaPay</>}
                        </Button>
                      )}
                      {isClaudePay && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => claudePayStatusMutation.mutate(deposit.id)}
                          disabled={processingId === deposit.id}
                          data-testid={`button-check-claudepay-deposit-${deposit.id}`}
                        >
                          {processingId === deposit.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <><RefreshCw className="w-4 h-4 mr-1" />Check Claude Pay</>}
                        </Button>
                      )}
                      {!isClaudePay && <Button
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => processMutation.mutate({ id: deposit.id, action: "approve" })}
                        disabled={processingId === deposit.id}
                        data-testid={`button-approve-${deposit.id}`}
                      >
                        {processingId === deposit.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" />{(isAshtech || isDrimPay || isClapay) && deposit.status === "rejected" ? "Approve despite failure" : "Approve"}</>}
                      </Button>}
                      {!isClaudePay && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => processMutation.mutate({ id: deposit.id, action: "reject" })}
                            disabled={processingId === deposit.id}
                            data-testid={`button-reject-${deposit.id}`}
                          >
                            <X className="w-4 h-4 mr-1" />Rejeter
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => processMutation.mutate({ id: deposit.id, action: "reject", ban: true })}
                            disabled={processingId === deposit.id}
                            title="Rejeter et bannir"
                            data-testid={`button-ban-${deposit.id}`}
                          >
                            <Ban className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                  {isClaudePay && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => copyClaudePaySupportInfo(deposit.id)}
                      disabled={copyingClaudePayId === deposit.id}
                      data-testid={`button-copy-claudepay-deposit-${deposit.id}`}
                    >
                      {copyingClaudePayId === deposit.id
                        ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                        : <><Copy className="w-4 h-4 mr-1" />Copy Claude Pay support details</>}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })
        ) : (
          <EmptyState className="py-8">
            No deposits found.
          </EmptyState>
        )}
      </div>

      {/* Screenshot modal */}
      <Dialog open={!!screenshotModal} onOpenChange={() => setScreenshotModal(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment screenshot</DialogTitle>
          </DialogHeader>
          {screenshotModal && (
            <img src={screenshotModal} alt="Capture" className="w-full rounded-xl object-contain max-h-[70vh]" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

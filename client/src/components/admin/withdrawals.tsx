import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Check, X, Search, Loader2, Send, RefreshCw, ExternalLink, Copy } from "lucide-react";
import type { Withdrawal } from "@shared/schema";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import EmptyState from "@/components/empty-state";

interface WithdrawalWithUser extends Withdrawal {
  user: {
    id: number;
    fullName: string;
    phone: string;
    country: string;
    isPromoter: boolean;
  };
}

export default function AdminWithdrawals() {
  const { toast } = useToast();
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "processing" | "approved" | "rejected">("pending");

  const { data: allWithdrawals, isLoading } = useQuery<WithdrawalWithUser[]>({
    queryKey: ["/api/admin/withdrawals"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/withdrawals?status=all`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    },
  });

  const { data: platformSettings } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings"],
  });
  const inpayEnabled = platformSettings?.inpayEnabled === "true";
  const inpayCountries = (platformSettings?.inpayCountries || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  const ppayprosPayoutEnabled = platformSettings?.ppayprosPayoutEnabled === "true";
  const ppayprosPayoutTgConfirmed = platformSettings?.ppayprosPayoutTgConfirmed === "true";
  const ppayprosPayoutCiConfirmed = platformSettings?.ppayprosPayoutCiConfirmed === "true";
  const drimpayPayoutCountries = (platformSettings?.drimpayPayoutCountries || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  const clapayPayoutCountries = (platformSettings?.clapayPayoutCountries || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);

  const withdrawals = allWithdrawals?.filter(w =>
    statusFilter === "all" ? true : w.status === statusFilter
  );

  const [processingId, setProcessingId] = useState<number | null>(null);
  const [claudePayReceipts, setClaudePayReceipts] = useState<Record<number, string>>({});
  const [copyingClaudePayId, setCopyingClaudePayId] = useState<number | null>(null);

  const copyClaudePaySupportInfo = async (id: number) => {
    setCopyingClaudePayId(id);
    try {
      const response = await fetch(`/api/admin/withdrawals/${id}/claudepay/support-info`, {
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
    mutationFn: async ({ id, action }: { id: number; action: "approve" | "reject" }) => {
      setProcessingId(id);
      const res = await fetch(`/api/admin/withdrawals/${id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Withdrawal processed" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const inpayMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const res = await fetch(`/api/admin/withdrawals/${id}/inpay`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Withdrawal sent to InPay" });
    },
    onError: (error: any) => {
      toast({ title: "InPay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const ppayprosMutation = useMutation({
    mutationFn: async ({ id, checkStatus }: { id: number; checkStatus: boolean }) => {
      setProcessingId(id);
      const action = checkStatus ? "ppaypros/status" : "ppaypros";
      const res = await fetch(`/api/admin/withdrawals/${id}/${action}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
      return { data, checkStatus };
    },
    onSuccess: ({ data, checkStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      if (checkStatus) {
        const status = data.status === "approved"
          ? "approved"
          : data.status === "rejected"
            ? "rejected"
            : "still processing";
        toast({ title: "PPayPros status checked", description: `The withdrawal is ${status}.` });
      } else {
        toast({ title: "Withdrawal sent to PPayPros" });
      }
    },
    onError: (error: any) => {
      toast({ title: "PPayPros error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const drimpayMutation = useMutation({
    mutationFn: async ({ id, checkStatus }: { id: number; checkStatus: boolean }) => {
      setProcessingId(id);
      const action = checkStatus ? "drimpay/status" : "drimpay";
      const response = await fetch(`/api/admin/withdrawals/${id}/${action}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return { data, checkStatus };
    },
    onSuccess: ({ data, checkStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      if (checkStatus) {
        const status = data.status === "approved"
          ? "approved"
          : data.status === "rejected"
            ? "rejected"
            : "still processing";
        toast({ title: "DrimPay status checked", description: `The withdrawal is ${status}.` });
      } else {
        toast({ title: "Withdrawal sent to DrimPay" });
      }
    },
    onError: (error: any) => {
      toast({ title: "DrimPay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const clapayMutation = useMutation({
    mutationFn: async ({ id, checkStatus }: { id: number; checkStatus: boolean }) => {
      setProcessingId(id);
      const action = checkStatus ? "clapay/status" : "clapay";
      const response = await fetch(`/api/admin/withdrawals/${id}/${action}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return { data, checkStatus };
    },
    onSuccess: ({ data, checkStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      if (checkStatus) {
        const status = data.status === "approved"
          ? "approved"
          : data.status === "rejected"
            ? "rejected and refunded"
            : "still processing";
        toast({ title: "ClaPay status checked", description: `The withdrawal is ${status}.` });
      } else {
        toast({ title: "Withdrawal sent to ClaPay" });
      }
    },
    onError: (error: any) => {
      toast({ title: "ClaPay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const claudePayMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const response = await fetch(`/api/admin/withdrawals/${id}/claudepay/status`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return data as Withdrawal;
    },
    onSuccess: (withdrawal) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      const status = withdrawal.status === "approved"
        ? "approved"
        : withdrawal.status === "rejected"
          ? "rejected and refunded"
          : "still processing";
      toast({ title: "Claude Pay status checked", description: `The withdrawal is ${status}.` });
    },
    onError: (error: any) => {
      toast({ title: "Claude Pay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const claudePayReceiptMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingId(id);
      const response = await fetch(`/api/admin/withdrawals/${id}/claudepay/receipt`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Error ${response.status}`);
      return { id, receiptUrl: String(data.receiptUrl || "") };
    },
    onSuccess: ({ id, receiptUrl }) => {
      if (receiptUrl) setClaudePayReceipts((current) => ({ ...current, [id]: receiptUrl }));
      toast({ title: "Claude Pay receipt loaded" });
    },
    onError: (error: any) => {
      toast({ title: "Claude Pay error", description: error.message, variant: "destructive" });
    },
    onSettled: () => setProcessingId(null),
  });

  const filteredWithdrawals = withdrawals?.filter(w =>
    w.accountNumber.includes(filter) ||
    w.user.phone.includes(filter) ||
    w.user.fullName.toLowerCase().includes(filter.toLowerCase()) ||
    ((w as any).inpayOutTradeNo && (w as any).inpayOutTradeNo.toLowerCase().includes(filter.toLowerCase())) ||
    ((w as any).inpayOrderNumber && (w as any).inpayOrderNumber.toLowerCase().includes(filter.toLowerCase())) ||
    (w.omnipayReference && w.omnipayReference.toLowerCase().includes(filter.toLowerCase())) ||
    (w.drimpayReference && w.drimpayReference.toLowerCase().includes(filter.toLowerCase())) ||
    (w.clapayTransactionId && w.clapayTransactionId.toLowerCase().includes(filter.toLowerCase())) ||
    (w.claudePayOrderId && w.claudePayOrderId.toLowerCase().includes(filter.toLowerCase())) ||
    (w.drimpayExternalRef && w.drimpayExternalRef.toLowerCase().includes(filter.toLowerCase())) ||
    getTransactionOrderNumber("withdrawal", w.id).includes(filter.toLowerCase())
  ) || [];

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by number or name..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {(["all", "pending", "processing", "approved", "rejected"] as const).map((status) => (
          <Button
            key={status}
            size="sm"
            variant={statusFilter === status ? "default" : "outline"}
            onClick={() => setStatusFilter(status)}
          >
            {status === "all"
              ? "All"
              : status === "pending"
                ? "Pending"
                : status === "processing"
                  ? "En traitement"
                  : status === "approved"
                    ? "Approved"
                    : "Rejected"}
          </Button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-40" />)
        ) : filteredWithdrawals.length > 0 ? (
          filteredWithdrawals.map((withdrawal) => (
            <Card key={withdrawal.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-foreground">{withdrawal.user.fullName}</p>
                      {withdrawal.user.isPromoter && <Badge className="text-xs">Promoteur</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {withdrawal.user.country.trim().toUpperCase() === "BJ" && "Account phone: "}
                      {withdrawal.user.phone}
                    </p>
                    <p className="text-sm text-muted-foreground">Country: {withdrawal.user.country}</p>
                  </div>
                  <Badge variant={
                    withdrawal.status === "pending" ? "secondary" :
                    withdrawal.status === "processing" ? "outline" :
                    withdrawal.status === "approved" ? "default" : "destructive"
                  }>
                    {withdrawal.status === "pending"
                      ? "Pending"
                      : withdrawal.status === "processing"
                        ? "En traitement"
                        : withdrawal.status === "approved"
                          ? "Approved"
                          : "Rejected"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Order number</p>
                    <p className="font-mono font-medium text-foreground">{getTransactionOrderNumber("withdrawal", withdrawal.id)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Requested amount</p>
                    <p className="font-medium text-foreground">{withdrawal.amount.toLocaleString("en-PH")} PHP</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Net amount</p>
                    <p className="font-medium text-primary">{withdrawal.netAmount.toLocaleString("en-PH")} PHP</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Frais</p>
                    <p className="font-medium text-destructive">{withdrawal.fees.toLocaleString("en-PH")} PHP</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Moyen</p>
                    <p className="font-medium text-foreground">{withdrawal.paymentMethod}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">
                      {withdrawal.country.trim().toUpperCase() === "BJ"
                        ? "Selected wallet receiving number"
                        : "Receiving number"}
                    </p>
                    <p className="font-medium text-foreground">{withdrawal.accountNumber} - {withdrawal.accountName}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Date et heure</p>
                    <p className="font-medium text-foreground">
                      {new Date(withdrawal.createdAt).toLocaleDateString("en-PH", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric"
                      })} at {new Date(withdrawal.createdAt).toLocaleTimeString("en-PH", {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                  </div>
                  {(withdrawal as any).inpayOutTradeNo && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">InPay merchant reference</p>
                      <p className="font-mono font-medium text-foreground">{(withdrawal as any).inpayOutTradeNo}</p>
                    </div>
                  )}
                  {(withdrawal as any).inpayOrderNumber && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">N° commande InPay</p>
                      <p className="font-mono font-medium text-foreground">{(withdrawal as any).inpayOrderNumber}</p>
                    </div>
                  )}
                  {withdrawal.omnipayReference?.startsWith(`PPOUT-${withdrawal.id}`) && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">PPayPros merchant reference</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.omnipayReference}</p>
                    </div>
                  )}
                  {withdrawal.omnipayId && withdrawal.omnipayReference?.startsWith(`PPOUT-${withdrawal.id}`) && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Identifiant transfert PPayPros</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.omnipayId}</p>
                    </div>
                  )}
                  {withdrawal.drimpayReference && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">DrimPay reference</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.drimpayReference}</p>
                    </div>
                  )}
                  {withdrawal.drimpayExternalRef && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">External DrimPay reference</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.drimpayExternalRef}</p>
                    </div>
                  )}
                  {withdrawal.clapayTransactionId && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">ClaPay transaction reference</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.clapayTransactionId}</p>
                    </div>
                  )}
                  {withdrawal.claudePayOrderId && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Claude Pay merchant reference</p>
                      <p className="font-mono font-medium text-foreground">{withdrawal.claudePayOrderId}</p>
                    </div>
                  )}
                </div>

                {withdrawal.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    {inpayEnabled && inpayCountries.includes(withdrawal.country.trim().toUpperCase()) && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => inpayMutation.mutate(withdrawal.id)}
                        disabled={processingId === withdrawal.id}
                        data-testid={`button-send-inpay-${withdrawal.id}`}
                      >
                        {processingId === withdrawal.id
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <><Send className="w-4 h-4 mr-1" />Send to InPay</>}
                      </Button>
                    )}
                    {ppayprosPayoutEnabled && (
                      withdrawal.country.trim().toUpperCase() === "BJ" ||
                      (withdrawal.country.trim().toUpperCase() === "TG" && ppayprosPayoutTgConfirmed) ||
                      (withdrawal.country.trim().toUpperCase() === "CI" && ppayprosPayoutCiConfirmed)
                    ) && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => ppayprosMutation.mutate({ id: withdrawal.id, checkStatus: false })}
                        disabled={processingId === withdrawal.id}
                        data-testid={`button-send-ppaypros-${withdrawal.id}`}
                      >
                        {processingId === withdrawal.id
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <><Send className="w-4 h-4 mr-1" />Send to PPayPros</>}
                      </Button>
                    )}
                    {platformSettings?.drimpayPayoutEnabled === "true" &&
                      drimpayPayoutCountries.includes(withdrawal.country.trim().toUpperCase()) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => drimpayMutation.mutate({ id: withdrawal.id, checkStatus: false })}
                          disabled={processingId === withdrawal.id}
                          data-testid={`button-send-drimpay-${withdrawal.id}`}
                        >
                          {processingId === withdrawal.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <><Send className="w-4 h-4 mr-1" />Send to DrimPay</>}
                        </Button>
                      )}
                    {platformSettings?.clapayPayoutEnabled === "true" &&
                      clapayPayoutCountries.includes(withdrawal.country.trim().toUpperCase()) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => clapayMutation.mutate({ id: withdrawal.id, checkStatus: false })}
                          disabled={processingId === withdrawal.id}
                          data-testid={`button-send-clapay-${withdrawal.id}`}
                        >
                          {processingId === withdrawal.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <><Send className="w-4 h-4 mr-1" />Send to ClaPay</>}
                        </Button>
                      )}
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => processMutation.mutate({ id: withdrawal.id, action: "approve" })}
                      disabled={processingId === withdrawal.id}
                      data-testid={`button-approve-${withdrawal.id}`}
                    >
                      {processingId === withdrawal.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" /> Approve</>}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => processMutation.mutate({ id: withdrawal.id, action: "reject" })}
                      disabled={processingId === withdrawal.id}
                      data-testid={`button-reject-${withdrawal.id}`}
                    >
                      <X className="w-4 h-4 mr-1" /> Rejeter
                    </Button>
                  </div>
                )}
                {withdrawal.status === "processing" &&
                  ["BJ", "TG", "CI"].includes(withdrawal.country.trim().toUpperCase()) &&
                  withdrawal.omnipayReference === `PPOUT-${withdrawal.id}` && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => ppayprosMutation.mutate({ id: withdrawal.id, checkStatus: true })}
                      disabled={processingId === withdrawal.id}
                      data-testid={`button-check-ppaypros-${withdrawal.id}`}
                    >
                      {processingId === withdrawal.id
                        ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                        : <><RefreshCw className="w-4 h-4 mr-1" />Check PPayPros status</>}
                    </Button>
                  )}
                {withdrawal.status === "processing" &&
                  (withdrawal.drimpayExternalRef || withdrawal.drimpayReference) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => drimpayMutation.mutate({ id: withdrawal.id, checkStatus: true })}
                      disabled={processingId === withdrawal.id}
                      data-testid={`button-check-drimpay-${withdrawal.id}`}
                    >
                      {processingId === withdrawal.id
                        ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                        : <><RefreshCw className="w-4 h-4 mr-1" />Check DrimPay status</>}
                    </Button>
                  )}
                {withdrawal.status === "processing" && withdrawal.clapayTransactionId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => clapayMutation.mutate({ id: withdrawal.id, checkStatus: true })}
                    disabled={processingId === withdrawal.id}
                    data-testid={`button-check-clapay-${withdrawal.id}`}
                  >
                    {processingId === withdrawal.id
                      ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      : <><RefreshCw className="w-4 h-4 mr-1" />Check ClaPay status</>}
                  </Button>
                )}
                {withdrawal.status === "processing" && withdrawal.claudePayOrderId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => claudePayMutation.mutate(withdrawal.id)}
                    disabled={processingId === withdrawal.id}
                    data-testid={`button-check-claudepay-${withdrawal.id}`}
                  >
                    {processingId === withdrawal.id
                      ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      : <><RefreshCw className="w-4 h-4 mr-1" />Check Claude Pay status</>}
                  </Button>
                )}
                {withdrawal.status === "approved" && withdrawal.claudePayOrderId && (
                  claudePayReceipts[withdrawal.id] ? (
                    <a
                      href={claudePayReceipts[withdrawal.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium text-primary hover:bg-accent"
                    >
                      View Claude Pay receipt <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => claudePayReceiptMutation.mutate(withdrawal.id)}
                      disabled={processingId === withdrawal.id}
                    >
                      {processingId === withdrawal.id
                        ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                        : <><ExternalLink className="w-4 h-4 mr-1" />Get Claude Pay receipt</>}
                    </Button>
                  )
                )}
                {withdrawal.claudePayOrderId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => copyClaudePaySupportInfo(withdrawal.id)}
                    disabled={copyingClaudePayId === withdrawal.id}
                    data-testid={`button-copy-claudepay-withdrawal-${withdrawal.id}`}
                  >
                    {copyingClaudePayId === withdrawal.id
                      ? <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      : <><Copy className="w-4 h-4 mr-1" />Copy Claude Pay support details</>}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState className="py-8">
            No withdrawals found.
          </EmptyState>
        )}
      </div>
    </div>
  );
}

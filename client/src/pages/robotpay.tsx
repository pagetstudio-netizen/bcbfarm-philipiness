import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/empty-state";
import type { ApiCountry } from "@/lib/countries";
import type { PaymentNumber } from "@shared/schema";
import { resolvePaymentUssdCode } from "@shared/payment-ussd";
import { getDefaultPaymentOperator } from "@shared/payment-operator-selection";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";

type Provider = "ashtech" | "sendavapay" | "drimpay" | "clapay" | "claudepay";
type Operator = { id?: string; name?: string; operator?: string; slug?: string; code?: string; requiresOtp?: boolean; status?: string; providerStatus?: "available" | "unavailable" | "unknown"; provider?: Provider; manualNumber?: PaymentNumber };
type ProviderInfo = { provider?: Provider; name?: string; providers?: Array<{ provider: Provider; name: string }> };
const BANK_CLOSED_MESSAGE = "Payment service is currently unavailable.";

function getOperatorLogo(operator: Operator): { src: string; className: string } | undefined {
  if (operator.manualNumber?.logoUrl) {
    return {
      src: operator.manualNumber.logoUrl,
      className: "h-8 w-8 rounded-md object-contain",
    };
  }

  const name = String(
    operator.name || operator.operator || operator.code || operator.slug || operator.id || "",
  ).toLowerCase().replace(/[^a-z]/g, "");
  if (name.includes("gcash")) {
    return {
      src: "/robotpay/operator-logos/gcash.png",
      className: "h-8 w-[88px] rounded-md bg-white object-contain px-1",
    };
  }
  if (name.includes("paymaya") || name === "maya") {
    return {
      src: "/robotpay/operator-logos/paymaya.png",
      className: "h-8 w-8 rounded-md object-contain",
    };
  }
  return undefined;
}

function getSecurePaymentRedirectUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export default function RobotPayPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const amount = Number(params.get("amount") || 0);
  const country = (params.get("country") || "").toUpperCase();
  const returnDepositId = Number(params.get("depositId") || 0);
  const isClaudePayReturn = params.get("claudepay_return") === "1" &&
    Number.isSafeInteger(returnDepositId) && returnDepositId > 0;
  // 1 = operator + payer account, 2 = manual instructions/API status, 3 = success
  const [step, setStep] = useState(isClaudePayReturn ? 2 : 1);
  const [phone, setPhone] = useState("");
  const [operator, setOperator] = useState<Operator | null>(null);
  const [depositId, setDepositId] = useState<number | null>(isClaudePayReturn ? returnDepositId : null);
  const [paymentToken, setPaymentToken] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otp, setOtp] = useState("");
  const [ashtechOtp, setAshtechOtp] = useState("");
  const [ashtechOtpRequired, setAshtechOtpRequired] = useState(false);
  const [ussd, setUssd] = useState("");
  const [message, setMessage] = useState(isClaudePayReturn ? "Your payment is being verified. Please wait." : "");
  const [redirectUrl, setRedirectUrl] = useState("");
  const [clapayPaymentOtp, setClapayPaymentOtp] = useState("");
  const [paymentLinkUnavailable, setPaymentLinkUnavailable] = useState(false);
  const [status, setStatus] = useState(isClaudePayReturn ? "processing" : "pending");
  const [paymentProof, setPaymentProof] = useState("");
  const [manualSubmitted, setManualSubmitted] = useState(false);

  useEffect(() => {
    if (step !== 1) return;

    const root = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const previousRootOverflow = root.style.overflow;
    const previousRootOverscroll = root.style.overscrollBehavior;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyOverscroll = body.style.overscrollBehavior;
    const previousBodyPosition = body.style.position;
    const previousBodyTop = body.style.top;
    const previousBodyWidth = body.style.width;

    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";

    return () => {
      root.style.overflow = previousRootOverflow;
      root.style.overscrollBehavior = previousRootOverscroll;
      body.style.overflow = previousBodyOverflow;
      body.style.overscrollBehavior = previousBodyOverscroll;
      body.style.position = previousBodyPosition;
      body.style.top = previousBodyTop;
      body.style.width = previousBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [step]);

  const { data: countries = [] } = useQuery<ApiCountry[]>({ queryKey: ["/api/countries"] });
  const { data: providerInfo, isLoading: providerLoading, error: providerInfoError } = useQuery<ProviderInfo>({
    queryKey: ["/api/deposit/provider", country],
    queryFn: async () => {
      const res = await fetch(`/api/deposit/provider/${country}`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "No automatic payment option is available.");
      return data;
    },
    enabled: !!country,
  });
  const provider = providerInfo?.provider || "sendavapay";
  const activeProvider = isClaudePayReturn ? "claudepay" : operator?.provider || provider;
  const availableProviders = providerInfo?.providers || (providerInfo ? [{ provider: providerInfo.provider, name: providerInfo.name }] : []);
  const countryInfo = countries.find(c => c.code === country && c.isActive);
  const currency = countryInfo?.currency || "PHP";
  const phonePrefix = countryInfo && "phonePrefix" in countryInfo ? countryInfo.phonePrefix : "";
  const paymentPhone = phone.trim().startsWith("+")
    ? phone.trim()
    : phonePrefix
      ? `+${phonePrefix}${phone.replace(/\D/g, "")}`
      : phone.trim();
  const isEnglish = true;
  const ussdCode = resolvePaymentUssdCode(operator?.manualNumber?.ussdCode, amount);

  const { data: manualNumbers = [], isLoading: manualNumbersLoading, error: manualNumbersError } = useQuery<PaymentNumber[]>({
    queryKey: ["/api/payment-numbers", country],
    queryFn: async () => {
      const res = await fetch(`/api/payment-numbers?country=${encodeURIComponent(country)}&source=robotpay`, { credentials: "include" });
      if (!res.ok) throw new Error("Could not load payment numbers.");
      return res.json();
    },
    enabled: !!country,
  });

  const { data: sendavaData, isLoading: sendavaLoading, error: sendavaError } = useQuery<{ success: boolean; data: Operator[] }>({
    queryKey: ["/api/sendavapay/operators", country],
    queryFn: async () => {
      const response = await fetch(`/api/sendavapay/operators/${country}?source=robotpay`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || BANK_CLOSED_MESSAGE);
      return data;
    },
    enabled: !!providerInfo && availableProviders.some(item => item.provider === "sendavapay") && !!country,
  });
  const { data: ashtechData, isLoading: ashtechLoading, error: ashtechError } = useQuery<any[]>({
    queryKey: ["/api/ashtechpay/countries"],
    queryFn: async () => {
      const response = await fetch("/api/ashtechpay/countries?source=robotpay", { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || BANK_CLOSED_MESSAGE);
      return data;
    },
    enabled: !!providerInfo && availableProviders.some(item => item.provider === "ashtech"),
  });
  const { data: drimpayData, isLoading: drimpayLoading, error: drimpayError } = useQuery<{ country: string; operators: Operator[] }>({
    queryKey: ["/api/drimpay/operators", country],
    queryFn: async () => {
      const response = await fetch(`/api/drimpay/operators/${encodeURIComponent(country)}`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load payment operators.");
      return data;
    },
    enabled: !!providerInfo && availableProviders.some(item => item.provider === "drimpay") && !!country,
  });
  const { data: clapayData, isLoading: clapayLoading, error: clapayError } = useQuery<{ country: string; operators: Operator[] }>({
    queryKey: ["/api/clapay/operators", country],
    queryFn: async () => {
      const response = await fetch(`/api/clapay/operators/${encodeURIComponent(country)}`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load ClaPay operators.");
      return data;
    },
    enabled: !!providerInfo && availableProviders.some(item => item.provider === "clapay") && !!country,
  });
  const { data: claudePayData, isLoading: claudePayLoading, error: claudePayError } = useQuery<{ country: string; operators: Operator[] }>({
    queryKey: ["/api/claudepay/operators", country],
    queryFn: async () => {
      const response = await fetch(`/api/claudepay/operators/${encodeURIComponent(country)}`, { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load payment operators.");
      return data;
    },
    enabled: !!providerInfo && availableProviders.some(item => item.provider === "claudepay") && !!country,
  });
  const ashtechCountryList = Array.isArray(ashtechData)
    ? ashtechData
    : Array.isArray((ashtechData as any)?.countries)
      ? (ashtechData as any).countries
      : Array.isArray((ashtechData as any)?.data)
        ? (ashtechData as any).data
        : [];
  const ashtechOperators: Operator[] = availableProviders.some(item => item.provider === "ashtech")
    ? (ashtechCountryList.find((c: any) => c.code?.toUpperCase() === country)?.operators || [])
      .map((x: any) => typeof x === "string" ? { name: x, id: x, provider: "ashtech" as const } : { ...x, provider: "ashtech" as const })
    : [];
  const sendavaOperators: Operator[] = availableProviders.some(item => item.provider === "sendavapay")
    ? (sendavaData?.data || []).filter((x: Operator) => x.status === "online").map(x => ({ ...x, provider: "sendavapay" as const }))
    : [];
  const drimpayOperators: Operator[] = availableProviders.some(item => item.provider === "drimpay")
    ? (drimpayData?.operators || []).map(operator => ({ ...operator, provider: "drimpay" as const }))
    : [];
  const clapayOperators: Operator[] = availableProviders.some(item => item.provider === "clapay")
    ? (clapayData?.operators || []).map(operator => ({ ...operator, provider: "clapay" as const }))
    : [];
  const claudePayOperators: Operator[] = availableProviders.some(item => item.provider === "claudepay")
    ? (claudePayData?.operators || []).map(operator => ({ ...operator, provider: "claudepay" as const }))
    : [];
  // When enabled for the country, DrimPay is selected automatically for its
  // supported operators. AshTechPay and SendavaPay remain the existing fallbacks.
  const automaticOperators: Operator[] = [...claudePayOperators, ...clapayOperators, ...drimpayOperators, ...ashtechOperators, ...sendavaOperators];
  const normalizeOperatorName = (value: unknown) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const operatorNamesMatch = (first: unknown, second: unknown) => {
    const firstName = normalizeOperatorName(first);
    const secondName = normalizeOperatorName(second);
    return Boolean(firstName && secondName && (
      firstName === secondName || firstName.includes(secondName) || secondName.includes(firstName)
    ));
  };
  const getOperatorIdentifiers = (automatic: Operator) =>
    [automatic.name, automatic.operator, automatic.code, automatic.slug, automatic.id]
      .filter(Boolean);
  const matchesManualOperator = (automatic: Operator, manual: PaymentNumber) => {
    return getOperatorIdentifiers(automatic)
      .some(name => operatorNamesMatch(name, manual.operatorName));
  };
  const uniqueAutomaticOperators = automaticOperators.filter((automatic, index, list) =>
    list.findIndex(candidate =>
      getOperatorIdentifiers(candidate).some(candidateName =>
        getOperatorIdentifiers(automatic).some(automaticName =>
          operatorNamesMatch(candidateName, automaticName)
        )
      )
    ) === index
  );
  const automaticManualMatches = new Set<number>();
  const operators: Operator[] = [
    ...uniqueAutomaticOperators.map(automatic => {
      const manualNumber = automatic.provider === "drimpay" || automatic.provider === "clapay" || automatic.provider === "claudepay"
        ? undefined
        : manualNumbers.find(number =>
            !automaticManualMatches.has(number.id) && matchesManualOperator(automatic, number),
          );
      if (manualNumber) automaticManualMatches.add(manualNumber.id);
      return manualNumber ? { ...automatic, manualNumber } : automatic;
    }),
    ...manualNumbers
      .filter(number => !uniqueAutomaticOperators.some(automatic => matchesManualOperator(automatic, number)))
      .map(number => ({
        id: `manual-${number.id}`,
        name: number.operatorName,
        manualNumber: number,
      })),
  ];
  useEffect(() => {
    setOperator(current => getDefaultPaymentOperator(operators, current));
  }, [operators]);
  const loadingOperators = manualNumbersLoading || providerLoading || sendavaLoading || ashtechLoading || drimpayLoading || clapayLoading || claudePayLoading;
  const lastPaymentQueryError = useRef<unknown>(null);
  const paymentQueryError = providerInfoError || manualNumbersError || sendavaError || ashtechError || drimpayError || clapayError || claudePayError;

  useEffect(() => {
    if (!paymentQueryError) {
      lastPaymentQueryError.current = null;
      return;
    }
    if (lastPaymentQueryError.current === paymentQueryError) return;
    lastPaymentQueryError.current = paymentQueryError;
    toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
  }, [paymentQueryError, toast]);

  const sendavaMutation = useMutation({
    mutationFn: async () => {
      if (!operator?.id) throw new Error("Select an operator.");
      const created = await apiRequest("POST", "/api/sendavapay/create", {
        amount, country, operatorId: operator.id, operatorName: operator.name, payerPhone: paymentPhone, paymentSource: "robotpay",
      });
      if (!created.ok) throw new Error((await created.json()).message || "Could not create the payment request.");
      const data = await created.json();
      setDepositId(data.depositId); setPaymentToken(data.paymentToken);
      const initiated = await apiRequest("POST", "/api/sendavapay/initiate", {
        paymentToken: data.paymentToken, payerCountry: country, operatorId: operator.id,
        depositId: data.depositId, payerPhone: paymentPhone, paymentSource: "robotpay",
      });
      if (!initiated.ok) throw new Error((await initiated.json()).message || "Could not start payment.");
      return initiated.json();
    },
    onSuccess: (data) => {
      setMessage(data.message || "");
      if (["rejected", "failed", "expired", "cancelled", "canceled"].includes(String(data.status || "").toLowerCase())) {
        toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
        return;
      }
      if (data.requiresOtp && data.otpToken) { setOtpToken(data.otpToken); setUssd(data.ussdCode || ""); setStep(2); }
      else if (data.requiresRedirect && data.redirectUrl) { setRedirectUrl(data.redirectUrl); setStep(2); }
      else { setStep(2); setStatus("processing"); }
    },
    onError: () => toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" }),
  });
  const ashtechMutation = useMutation({
    mutationFn: async (otpCode?: string) => {
      if (!operator?.name) throw new Error("Select an operator.");
      const res = await apiRequest("POST", "/api/ashtechpay/collect", {
        amount, country, operator: operator.name, phone: phone.replace(/\D/g, ""), paymentSource: "robotpay",
        depositId: depositId || undefined, otp: otpCode || undefined,
      });
      if (!res.ok) throw new Error((await res.json()).message || "Could not start payment.");
      return res.json();
    },
    onSuccess: (data) => {
       setAshtechOtpRequired(false);
      setDepositId(data.depositId); setMessage(data.message || ""); setUssd(data.ussdCode || "");
      if (data.waveUrl) setRedirectUrl(data.waveUrl);
       if (["rejected", "failed", "expired", "cancelled", "canceled"].includes(String(data.status || "").toLowerCase())) {
         toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
         return;
       }
      setStep(2); setStatus(data.status || "processing");
    },
    onError: (e: any) => {
      if (e.data?.requiresOtp) {
        setDepositId(e.data.depositId || depositId);
        setAshtechOtpRequired(true);
        setUssd(e.data.ussdCode || "");
        setMessage(e.message || "Dial the code shown, then enter your OTP.");
        setStep(2);
        return;
      }
      toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
    },
  });
  const drimpayMutation = useMutation({
    mutationFn: async () => {
      if (!operator?.id) throw new Error("Select an operator.");
      const response = await apiRequest("POST", "/api/drimpay/payin", {
        amount,
        country,
        operator: operator.id,
        phone: paymentPhone,
        paymentSource: "robotpay",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not start DrimPay.");
      return data;
    },
    onSuccess: (data) => {
      setDepositId(data.depositId);
      setRedirectUrl(typeof data.paymentUrl === "string" ? data.paymentUrl : "");
      setPaymentLinkUnavailable(Boolean(data.paymentLinkUnavailable));
      setMessage(data.message || "");
      setStatus(data.status || "processing");
      if (data.status === "approved") {
        setStep(3);
      } else if (data.status === "rejected") {
        setStep(1);
        toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
      } else {
        setStep(2);
      }
      if (data.status === "approved") {
        queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
      }
    },
    onError: (error: any) => toast({
      title: "Payment error",
      description: error.message || BANK_CLOSED_MESSAGE,
      variant: "destructive",
    }),
  });
  const clapayMutation = useMutation({
    mutationFn: async () => {
      if (!operator?.id) throw new Error("Select an operator.");
      const response = await apiRequest("POST", "/api/clapay/payin", {
        amount,
        country,
        operator: operator.id,
        phone: paymentPhone,
        paymentSource: "robotpay",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not start ClaPay.");
      return data;
    },
    onSuccess: (data) => {
      setDepositId(data.depositId);
      setRedirectUrl(typeof data.paymentUrl === "string" ? data.paymentUrl : "");
      setPaymentLinkUnavailable(Boolean(data.paymentLinkUnavailable));
      setClapayPaymentOtp(typeof data.paymentOtp === "string" ? data.paymentOtp : "");
      setMessage(data.message || "");
      setStatus(data.status || "processing");
      setStep(data.status === "approved" ? 3 : 2);
      if (data.status === "approved") {
        queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
      }
    },
    onError: (error: any) => toast({
      title: "Payment error",
      description: error.message || BANK_CLOSED_MESSAGE,
      variant: "destructive",
    }),
  });
  const claudePayMutation = useMutation({
    mutationFn: async () => {
      if (!operator?.id) throw new Error("Select an operator.");
      const response = await apiRequest("POST", "/api/claudepay/payin", {
        amount,
        country,
        operator: operator.id,
        phone: paymentPhone,
        paymentSource: "robotpay",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not start the payment.");
      return data;
    },
    onSuccess: (data) => {
      setDepositId(data.depositId);
      setStatus(data.status || "processing");
      if (data.status === "approved") {
        setStep(3);
        queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
        return;
      }
      const paymentUrl = getSecurePaymentRedirectUrl(data.paymentUrl);
      if (paymentUrl) {
        window.location.assign(paymentUrl);
        return;
      }
      setRedirectUrl("");
      setPaymentLinkUnavailable(Boolean(data.paymentLinkUnavailable || data.paymentUrl));
      setMessage("Your payment request was received and is being checked. Do not submit it again.");
      setStep(2);
    },
    onError: (error: any) => toast({
      title: "Payment error",
      description: error.message || BANK_CLOSED_MESSAGE,
      variant: "destructive",
    }),
  });
  const manualMutation = useMutation({
    mutationFn: async () => {
      const number = operator?.manualNumber;
      if (!number) throw new Error("Payment number is unavailable.");
      if (!phone.trim()) throw new Error("Enter the number you used to make the payment.");
      if (!paymentProof.trim()) {
        throw new Error("Enter the payment reference or confirmation message.");
      }
      const res = await apiRequest("POST", "/api/deposits", {
        amount,
        accountName: user?.fullName || "",
        accountNumber: paymentPhone,
        paymentMethod: number.operatorName,
        country,
        paymentSource: "robotpay",
        paymentNumberId: number.id,
        channelName: number.paymentLink ? `${number.operatorName} - Lien de paiement` : `${number.operatorName} - ${number.phone}`,
        reference: null,
        paymentMessage: paymentProof.trim(),
      });
      if (!res.ok) throw new Error((await res.json()).message || "Could not submit the payment.");
      return res.json();
    },
    onSuccess: (data) => {
      setDepositId(data.deposit?.id || null);
      setManualSubmitted(true);
      setStatus("pending");
      setStep(3);
      queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
    },
    onError: () => toast({ title: "Deposit error", description: BANK_CLOSED_MESSAGE, variant: "destructive" }),
  });

  useEffect(() => {
    if (step !== 2 || operator?.manualNumber || !depositId || status === "approved" || status === "rejected") return;
    const timer = setInterval(async () => {
      const url = activeProvider === "ashtech"
        ? `/api/deposits/${depositId}/ashtechpay-status?source=robotpay`
        : activeProvider === "drimpay"
          ? `/api/deposits/${depositId}/drimpay-status`
          : activeProvider === "clapay"
            ? `/api/deposits/${depositId}/clapay-status`
            : activeProvider === "claudepay"
              ? `/api/deposits/${depositId}/claudepay-status`
              : `/api/deposits/${depositId}/sendavapay-status?source=robotpay`;
      const res = await fetch(url, activeProvider === "clapay" || activeProvider === "claudepay"
        ? { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", credentials: "include" }
        : { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        clearInterval(timer);
        setStatus("rejected");
        toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" });
        return;
      }
      setStatus(data.status);
      if (data.checkLimitReached) {
        clearInterval(timer);
        setMessage("Automatic verification is complete. An administrator can still verify the status.");
      }
      if (data.status === "approved") { setStep(3); clearInterval(timer); queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] }); }
      if (data.status === "rejected") { clearInterval(timer); toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" }); }
    }, 5000);
    return () => clearInterval(timer);
  }, [step, depositId, status, activeProvider, operator?.manualNumber, queryClient, toast]);

  const submitPhone = () => {
    if (!phone.trim()) {
      toast({
        title: isEnglish ? "Phone number required" : "Numéro requis",
        description: isEnglish ? "Enter the Mobile Money number you will use." : "Saisissez le numéro Mobile Money utilisé.",
        variant: "destructive",
      });
      return;
    }
    if (!operator) {
      toast({
        title: isEnglish ? "Operator required" : "Opérateur requis",
        description: isEnglish ? "Select your operator." : "Sélectionnez votre opérateur.",
        variant: "destructive",
      });
      return;
    }
    setPaymentLinkUnavailable(false);
    if (operator.manualNumber) setStep(2);
    else {
      if (activeProvider === "ashtech") ashtechMutation.mutate(undefined);
      else if (activeProvider === "drimpay") drimpayMutation.mutate();
      else if (activeProvider === "clapay") clapayMutation.mutate();
      else if (activeProvider === "claudepay") claudePayMutation.mutate();
      else sendavaMutation.mutate();
    }
  };
  const submitManualProof = () => {
    if (!paymentProof.trim()) {
      toast({
        title: isEnglish ? "Payment confirmation required" : "Confirmation de paiement requise",
        description: isEnglish
          ? "Enter the transaction reference or paste the payment confirmation message."
          : "Saisissez la référence ou collez le message de confirmation du paiement.",
        variant: "destructive",
      });
      return;
    }
    manualMutation.mutate();
  };
  const launchUssdPayment = () => {
    if (!ussdCode) return;
    window.location.href = `tel:${encodeURIComponent(ussdCode)}`;
  };
  const submitOtp = async () => {
    if (activeProvider === "ashtech") {
      if (!ashtechOtp.trim()) return;
      ashtechMutation.mutate(ashtechOtp.trim());
      return;
    }
    const res = await apiRequest("POST", "/api/sendavapay/submit-otp", {
      otpToken,
      otp,
      depositId,
      paymentSource: "robotpay",
    });
    if (!res.ok) { toast({ title: "Payment error", description: BANK_CLOSED_MESSAGE, variant: "destructive" }); return; }
    setStep(2); setStatus("processing");
  };
  const busy = sendavaMutation.isPending || ashtechMutation.isPending || drimpayMutation.isPending || clapayMutation.isPending || claudePayMutation.isPending || manualMutation.isPending;

  const copyPaymentNumber = async () => {
    const number = operator?.manualNumber;
    if (!number) return;
    try {
       const value = number.paymentLink || number.phone || "";
       await navigator.clipboard.writeText(value);
        toast({
          title: number.paymentLink
            ? (isEnglish ? "Link copied" : "Lien copié")
            : (isEnglish ? "Number copied" : "Numéro copié"),
          description: number.paymentLink
            ? (isEnglish ? "The payment link has been copied." : "Le lien de paiement a été copié.")
            : (isEnglish ? `The number ${number.phone} has been copied.` : `Le numéro ${number.phone} a été copié.`),
        });
    } catch {
      toast({
          title: "Copy failed",
          description: number.paymentLink
            ? (isEnglish ? "Unable to copy the link. Open it to continue payment." : "Impossible de copier le lien. Ouvrez-le pour poursuivre le paiement.")
            : (isEnglish ? "Unable to copy the number. Copy it manually." : "Impossible de copier le numéro. Copiez-le manuellement."),
          variant: "destructive",
        });
    }
  };

  const copyUssdCode = async () => {
    if (!ussdCode) return;
    try {
      await navigator.clipboard.writeText(ussdCode);
      toast({
        title: isEnglish ? "USSD code copied" : "Code USSD copié",
        description: isEnglish ? `The USSD code ${ussdCode} has been copied.` : `Le code USSD ${ussdCode} a été copié.`,
      });
    } catch {
      toast({
        title: isEnglish ? "Copy failed" : "Copie impossible",
        description: isEnglish
          ? `Unable to copy the USSD code. Copy it manually: ${ussdCode}.`
          : `Impossible de copier le code USSD. Copiez-le manuellement : ${ussdCode}.`,
        variant: "destructive",
      });
    }
  };

  const chooseOperator = (nextOperator: Operator) => {
    setOperator(nextOperator);
    setPaymentProof("");
  };
  const operatorSelectionKey = (candidate: Operator) => candidate.manualNumber
    ? `manual-${candidate.manualNumber.id}`
    : `${candidate.provider || "automatic"}-${candidate.id || candidate.name || candidate.operator || candidate.code || candidate.slug || ""}`;

  if (!amount || !country) {
    return <div className="flex min-h-screen items-center justify-center p-6 text-center">Invalid deposit information.</div>;
  }

  const displayCurrency = currency;
  const displayAmount = amount.toLocaleString("en-PH").replace(/\s/g, "");
  const payerPrefix = phonePrefix ? `+${phonePrefix}` : "+";
  const orderNumber = depositId ? getTransactionOrderNumber("deposit", depositId) : null;
  const manualNumber = operator?.manualNumber;
  const instructionsHeader = "Copy this account";

  return (
    <main className={`robotpay-checkout text-[#292929] ${step === 1 ? "robotpay-checkout--payer bg-[#4b4b4b]" : "min-h-screen pb-10 bg-[#f4f4f4]"}`}>
      <header className={`${step === 1 ? "hidden" : "robotpay-checkout__header"} relative h-[156px] overflow-hidden bg-[#171717] bg-cover bg-center`}>
        <img src="/robotpay/gopay-logo.png" alt="Gopay" className="absolute left-3 top-2 h-10 w-[60px] object-contain" />
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label={isEnglish ? "Close payment" : "Fermer le paiement"}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-[2px] border-white/90 bg-[#1387e8] text-white shadow-md transition-transform active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      {step === 1 && (
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label={isEnglish ? "Close payment" : "Fermer le paiement"}
          className="absolute right-2 top-2 z-30 flex h-9 w-9 items-center justify-center rounded-full border-[2px] border-white/90 bg-[#565656] text-white shadow-md transition-transform active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      )}

      <section className={step === 1
        ? "relative z-10 mx-auto w-[calc(100%-48px)] max-w-[456px] rounded-[20px] bg-white px-5 pb-4 pt-4 shadow-[0_8px_20px_rgba(0,0,0,.22)]"
        : "relative z-10 mx-auto -mt-[70px] mb-8 w-[calc(100%-24px)] max-w-[486px] rounded-[18px] bg-white px-4 pb-6 pt-5 shadow-[0_8px_20px_rgba(0,0,0,.16)] sm:px-6"}>
        {step === 1 && (
          <div className="space-y-3.5">
            <img src="/robotpay/gopay-logo.png" alt="Gopay" className="mx-auto h-[40px] w-[64px] object-contain" />
            <p className="text-[15px] font-medium leading-[1.3] text-[#555]">
              {isEnglish
                ? "Enter your payment method and the real account number you will use to make the payment."
                : "Veuillez remplir votre mode de paiement et le compte de paiement réel que vous utiliserez pour effectuer le paiement."}
            </p>
            <p className="text-[15px] font-medium text-[#555]">
              {isEnglish ? "Payment amount: " : "Montant de paiement: "}
              <span className="font-semibold text-[#d78319]">{displayCurrency} {displayAmount}</span>
            </p>
            <div>
              <p className="mb-2 text-[14px] text-[#8a8278]">
                {isEnglish ? "Choose your payment operator" : "Sélectionnez votre opérateur de paiement"}
              </p>
              {loadingOperators ? (
                <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#df900c]" />
              ) : operators.length === 0 ? (
                <EmptyState size="compact" className="text-center text-gray-500">
                  <p>{isEnglish ? "No payment operator is available for this country." : "Aucun opérateur disponible pour ce pays."}</p>
                </EmptyState>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {operators.map((op, index) => {
                    const selected = operatorSelectionKey(op) === (operator ? operatorSelectionKey(operator) : "");
                    const operatorLogo = getOperatorLogo(op);
                    return (
                      <button
                        key={`${operatorSelectionKey(op)}-${index}`}
                        type="button"
                        onClick={() => chooseOperator(op)}
                        aria-pressed={selected}
                        className={`relative flex min-h-[72px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[13px] px-3 py-2 text-center shadow-[0_2px_8px_rgba(0,0,0,.08)] transition active:scale-[.98] ${
                          selected
                            ? "border-2 border-[#d99a2d] bg-[#fff4df] ring-2 ring-[#e9c77e]/40"
                            : "border border-[#e8d1a8] bg-[#fffaf2] hover:bg-[#fff4df]"
                        }`}
                      >
                        {operatorLogo ? (
                          <img src={operatorLogo.src} alt="" className={operatorLogo.className} />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#f5e2b7] text-[12px] font-bold text-[#6f521b]">
                            {(op.name || op.code || "?").slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="text-[13px] font-semibold leading-4 text-[#635747]">{op.name || op.code}</span>
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 flex h-5 w-5 items-end justify-end rounded-tl-[9px] rounded-br-[12px] bg-[#d99a2d] pb-[2px] pr-[2px]"
                          >
                            <Check className="h-3 w-3 text-white" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {operator?.provider === "claudepay" && operator.providerStatus !== "available" && (
                <p role="status" className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs leading-4 text-amber-800">
                  {operator.providerStatus === "unavailable"
                    ? "This operator is currently reported as unavailable. You can still submit; the request may be declined or delayed."
                    : "This operator's status could not be verified. You can still submit; the request may be declined or delayed."}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="robotpay-payer-phone" className="sr-only">
                {isEnglish ? "Payment account number" : "Numéro du compte de paiement"}
              </label>
              <div className="flex h-[44px] items-center rounded-[10px] border border-[#c8c8c8] bg-white px-2">
                <span className="px-2 text-[14px] font-semibold text-[#d98520]">{payerPrefix}</span>
                <input
                  id="robotpay-payer-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 12))}
                  type="tel"
                  inputMode="numeric"
                  placeholder={isEnglish ? "Enter your payment account number" : "Veuillez saisir votre compte de paiement réel"}
                  className="robotpay-checkout__payer-phone h-full w-full bg-transparent px-2 text-[14px] text-[#333] outline-none placeholder:text-[#b6b6b6]"
                />
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-b-[3px] bg-[#fff0f0] px-3 py-2 text-[12px] leading-[1.3] text-[#c75d5d]">
              <span className="mt-px flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-[#f7dada] text-[11px] font-bold">!</span>
              <p>
                {isEnglish
                  ? "Enter the account carefully. Incorrect information may delay payment verification."
                  : "Veuillez remplir votre compte de paiement avec précision. Une information incorrecte peut retarder la vérification du paiement."}
              </p>
            </div>
            <div className="flex items-center justify-center pt-1">
              <button
                type="button"
                onClick={submitPhone}
                disabled={busy || !phone.trim() || !operator || loadingOperators}
                className="flex min-h-[46px] w-[220px] max-w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f5cf76] to-[#dc8b17] px-4 text-[15px] font-semibold text-white shadow-[0_3px_7px_rgba(184,112,15,.22)] transition hover:brightness-105 active:scale-[.98] disabled:opacity-55"
              >
                {busy
                  ? <Loader2 className="h-5 w-5 animate-spin" />
                  : <>{isEnglish ? "Confirm" : "Confirmer"} <ChevronRight className="h-5 w-5" /></>}
              </button>
            </div>
          </div>
        )}

        {step === 2 && manualNumber && (
          <div className="relative space-y-6">
            <div className="absolute bottom-[62px] left-[15px] top-5 border-l border-dashed border-[#b9bcc0]" />

            <section className="relative pl-10">
              <span className="absolute left-0 top-0 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#edf0f3] text-[#71869b]">
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 9h18" fill="none" stroke="white" strokeWidth="2" />
                  <path d="M6 15h5" fill="none" stroke="white" strokeWidth="1.5" />
                </svg>
              </span>
              <h1 className="pt-1 text-[16px] font-semibold">{instructionsHeader}</h1>
              <p className="mt-1 text-[13px] leading-5 text-[#838383]">
                {isEnglish ? "Pay to this account and enter the amount shown below." : "Effectuez le paiement sur ce compte avec le montant indiqué."}
                {" "}
                <span className="font-semibold text-[#cc3e3e]">{operator?.name || manualNumber.operatorName}</span>
              </p>

              <div className="mt-3 space-y-4 rounded-[11px] bg-[#f3f3f3] px-4 py-4">
                <div>
                  <p className="text-[13px] text-[#828282]">{isEnglish ? "Total amount payable:" : "Montant total payable:"}</p>
                  <p className="mt-1 flex items-center justify-between text-[16px] font-semibold text-[#c88827]">
                    <span><span className="mr-2 text-[12px]">{displayCurrency}</span><span className="text-[23px]">{displayAmount}</span></span>
                  </p>
                </div>
                {manualNumber.paymentLink ? (
                  <div>
                    <p className="text-[13px] text-[#828282]">{isEnglish ? "Payment link:" : "Lien de paiement:"}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <a href={manualNumber.paymentLink} target="_blank" rel="noreferrer" className="min-w-0 flex-1 break-all text-[14px] font-semibold text-[#cb3e3e] underline">
                        {manualNumber.paymentLink}
                      </a>
                      <button type="button" onClick={copyPaymentNumber} aria-label={isEnglish ? "Copy payment link" : "Copier le lien de paiement"} className="h-7 w-7 shrink-0">
                        <img src="/robotpay/copy.png" alt="" className="h-full w-full" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-[13px] text-[#828282]">{isEnglish ? "Recipient number:" : "Numéro du destinataire:"}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="break-all text-[21px] font-semibold tracking-wide text-[#ce851d]">{manualNumber.phone || "—"}</p>
                      <button type="button" onClick={copyPaymentNumber} aria-label={isEnglish ? "Copy recipient number" : "Copier le numéro du destinataire"} className="h-7 w-7 shrink-0">
                        <img src="/robotpay/copy.png" alt="" className="h-full w-full" />
                      </button>
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-[13px] text-[#828282]">{isEnglish ? "Account name:" : "Nom du compte:"}</p>
                  <p className="mt-1 text-[21px] font-semibold text-[#ce851d]">{manualNumber.ownerName}</p>
                </div>
                {ussdCode && (
                  <div>
                    <p className="text-[13px] text-[#828282]">{isEnglish ? "USSD payment code:" : "Code USSD de paiement:"}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="break-all text-[17px] font-semibold tracking-wide text-[#c68018]">{ussdCode}</code>
                      <button type="button" onClick={copyUssdCode} aria-label={isEnglish ? "Copy USSD code" : "Copier le code USSD"} className="h-7 w-7 shrink-0">
                        <img src="/robotpay/copy.png" alt="" className="h-full w-full" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {manualNumber.paymentLink ? (
                <a href={manualNumber.paymentLink} target="_blank" rel="noreferrer" className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#e88a00] px-4 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#d98200] active:scale-[.99]">
                  {isEnglish ? "Click to pay" : "Cliquez pour payer"} <ExternalLink className="h-4 w-4" />
                </a>
              ) : ussdCode ? (
                <button type="button" onClick={launchUssdPayment} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#e88a00] px-4 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#d98200] active:scale-[.99]">
                  {isEnglish ? "Click to pay" : "Cliquez pour payer"} <ChevronRight className="h-5 w-5" />
                </button>
              ) : (
                <p className="mt-3 rounded-lg bg-[#fff6e7] px-3 py-2 text-center text-[12px] leading-4 text-[#94611a]">
                  {isEnglish ? "Use the account details above to make the transfer." : "Utilisez les coordonnées ci-dessus pour effectuer le transfert."}
                </p>
              )}
              {ussdCode && (
                <button type="button" onClick={copyUssdCode} className="mt-3 flex w-full items-center justify-center gap-2 text-[13px] font-medium text-[#bf7a16]">
                  <span className="max-w-[calc(100%-35px)] break-all">{ussdCode}</span>
                  <img src="/robotpay/copy.png" alt="" className="h-6 w-6 shrink-0" />
                </button>
              )}
            </section>

            <section className="relative pl-10">
              <span className="absolute left-0 top-0 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#edf0f3] text-[#71869b]">
                <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M20 7v5h-5M4 17v-5h5" />
                  <path d="M5.6 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.4-3" />
                </svg>
              </span>
              <h2 className="pt-1 text-[16px] font-semibold">{isEnglish ? "Payment completed?" : "Paiement effectué?"}</h2>
              <p className="mt-1 text-[13px] leading-5 text-[#838383]">
                {isEnglish ? "Paste the transaction SMS or reference to submit your deposit." : "Collez le SMS de paiement ou la référence de transaction pour envoyer votre dépôt."}
              </p>
              <div className="mt-3 space-y-3 rounded-[11px] bg-[#f3f3f3] px-4 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-medium">{isEnglish ? "Amount paid:" : "Montant payé:"}</p>
                    <p className="mt-1 text-[18px] font-semibold text-[#c88827]">{displayCurrency} {displayAmount}</p>
                  </div>
                  <span className="rounded-full bg-[#fce9c9] px-3 py-1 text-[11px] font-semibold text-[#a06a1c]">
                    {isEnglish ? "Pending verification" : "À vérifier"}
                  </span>
                </div>
                <p className="border-t border-[#d7d7d7] pt-2 text-[11px] leading-4 text-[#8b8b8b]">
                  {isEnglish
                    ? "After payment, paste the SMS or transaction ID below. The deposit remains pending until reviewed."
                    : "Après le paiement, collez le SMS ou l’identifiant de transaction ci-dessous. Le dépôt reste en attente jusqu’à sa vérification."}
                </p>
                <label htmlFor="robotpay-payment-proof" className="block text-[13px] font-medium leading-5 text-[#333]">
                  {isEnglish ? "Paste payment SMS / transaction ID" : "Collez le SMS de paiement / ID de transaction"}
                  <span className="text-[#cf3d3d]">*</span>
                </label>
                <textarea
                  id="robotpay-payment-proof"
                  value={paymentProof}
                  onChange={(event) => setPaymentProof(event.target.value)}
                  rows={6}
                  maxLength={2000}
                  placeholder={isEnglish ? "Paste the payment confirmation message here..." : "Collez le message de confirmation du paiement ici..."}
                  className="min-h-[138px] w-full resize-none rounded-[10px] border border-[#d2d2d2] bg-white p-3 text-[13px] leading-5 outline-none focus:border-[#dc8b17] focus:ring-1 focus:ring-[#dc8b17]"
                />
                <p className="text-[11px] leading-4 text-[#c44444]">
                  <span className="font-bold">*</span>
                  {isEnglish
                    ? "Incorrect transaction details may delay or prevent verification."
                    : "Des informations de transaction incorrectes peuvent retarder ou empêcher la vérification."}
                </p>
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={submitManualProof}
                    disabled={manualMutation.isPending || !paymentProof.trim()}
                    className="flex min-h-[40px] w-[170px] items-center justify-center gap-2 rounded-full bg-[#e88a00] px-5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#d98200] active:scale-[.98] disabled:opacity-55"
                  >
                    {manualMutation.isPending
                      ? <Loader2 className="h-5 w-5 animate-spin" />
                      : <>{isEnglish ? "Submit" : "Soumettre"} <ChevronRight className="h-5 w-5 rounded-full bg-white/20 p-0.5" /></>}
                  </button>
                </div>
              </div>
            </section>

            <section className="relative pl-10">
              <span className="absolute left-0 top-0 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#edf0f3] text-[#71869b]">
                <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="currentColor" aria-hidden="true">
                  <circle cx="12" cy="7" r="4" />
                  <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7v1H4z" />
                </svg>
              </span>
              <h2 className="pt-1 text-[15px] font-semibold">{isEnglish ? "Your payment account:" : "Votre compte de paiement:"}</h2>
              <p className="mt-1 break-all text-[17px] text-[#333]">{paymentPhone}</p>
            </section>
          </div>
        )}

        {step === 2 && !manualNumber && (
          <div className="space-y-5 py-2 text-center">
            {status === "rejected" ? (
              <>
                <ShieldCheck className="mx-auto h-16 w-16 text-red-500" />
                <p className="text-lg font-semibold">{isEnglish ? "Payment failed" : "Paiement échoué"}</p>
                <p className="text-sm text-gray-500">{BANK_CLOSED_MESSAGE}</p>
              </>
            ) : (
              <>
                {clapayPaymentOtp && (
                  <div className="space-y-2 rounded-[11px] border border-blue-200 bg-blue-50 p-4 text-left">
                    <p className="text-sm font-semibold text-gray-800">Code d’achat MyNita</p>
                    <div className="flex items-center justify-between gap-3 rounded bg-white p-3">
                      <code className="break-all text-lg font-bold tracking-wide text-blue-800">{clapayPaymentOtp}</code>
                      <button type="button" onClick={() => navigator.clipboard.writeText(clapayPaymentOtp)} className="h-7 w-7 shrink-0" aria-label="Copier le code">
                        <img src="/robotpay/copy.png" alt="" className="h-full w-full" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600">{message || "Enter this code in the MyNita app to complete your payment."}</p>
                  </div>
                )}
                {redirectUrl && (
                  <>
                    <p className="text-left text-sm leading-5 text-gray-700">{message || (isEnglish ? "Open the secure payment page to finish." : "Ouvrez la page sécurisée pour terminer votre paiement.")}</p>
                    <a href={redirectUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#e88a00] py-3 font-semibold text-white">
                      {operator?.id === "WAVE"
                        ? (isEnglish ? "Continue to Wave" : "Continuer vers Wave")
                        : (isEnglish ? "Open payment page" : "Ouvrir la page de paiement")}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </>
                )}
                {paymentLinkUnavailable && (
                  <p className="rounded-lg bg-amber-50 p-3 text-left text-sm text-amber-800">
                    {isEnglish
                      ? "The secure link was not received. Your request is being checked; do not pay again."
                      : "Le lien sécurisé n’a pas été reçu. Votre demande reste en vérification; ne relancez pas le paiement."}
                  </p>
                )}
                {!redirectUrl && !clapayPaymentOtp && (otpToken || ashtechOtpRequired) && (
                  <div className="space-y-3">
                    {ussd && <p className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-3 text-center font-mono text-xl font-bold tracking-widest text-[#b36e0a]">{ussd}</p>}
                    <p className="text-sm text-gray-600">
                      {ussd
                        ? (isEnglish ? "Dial this code, then enter your OTP." : "Composez ce code, puis saisissez votre OTP.")
                        : (isEnglish ? "Enter the OTP sent to you." : "Saisissez le code OTP qui vous a été envoyé.")}
                    </p>
                    <input
                      value={activeProvider === "ashtech" ? ashtechOtp : otp}
                      onChange={(event) => activeProvider === "ashtech" ? setAshtechOtp(event.target.value.replace(/\D/g, "")) : setOtp(event.target.value)}
                      inputMode="numeric"
                      placeholder="OTP"
                      className="w-full rounded-lg border p-3 text-center text-xl"
                    />
                    <button onClick={submitOtp} disabled={busy} className="w-full rounded-full bg-[#e88a00] py-3 font-semibold text-white disabled:opacity-50">
                      {isEnglish ? "Confirm" : "Confirmer"}
                    </button>
                  </div>
                )}
                {!redirectUrl && !clapayPaymentOtp && !otpToken && !ashtechOtpRequired && (
                  <>
                    <ShieldCheck className="mx-auto h-16 w-16 animate-pulse text-[#e3a13b]" />
                    <p className="text-lg font-semibold">{isEnglish ? "Payment processing" : "Paiement en cours de traitement"}</p>
                    <p className="text-sm text-gray-500">{message || (isEnglish ? "Please wait while your payment is confirmed." : "Votre paiement est en cours de traitement. Veuillez patienter.")}</p>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {step === 3 && manualSubmitted && (
          <div className="space-y-5 py-4 text-center">
            <Check className="mx-auto h-20 w-20 rounded-full bg-[#56a76c] p-4 text-white" />
            <h2 className="text-xl font-semibold text-[#333]">{isEnglish ? "Request submitted" : "Demande envoyée"}</h2>
            <p className="text-sm leading-5 text-[#777]">
              {isEnglish
                ? "Your payment was submitted successfully. Please wait while we verify your payment."
                : "Votre paiement a été soumis avec succès. Veuillez patienter, nous vérifions votre paiement."}
            </p>
            <div className="rounded-[11px] bg-[#f3f3f3] p-4 text-left text-[13px] leading-7 text-[#555]">
              <p><b>{isEnglish ? "Operator:" : "Opérateur :"}</b> {operator?.name}</p>
              <p><b>{isEnglish ? "Amount:" : "Montant :"}</b> {displayCurrency} {displayAmount}</p>
              <p><b>{isEnglish ? "Order reference:" : "Référence de commande :"}</b> {orderNumber || (isEnglish ? "Pending" : "En attente")}</p>
              <p><b>{isEnglish ? "Status:" : "Statut :"}</b> {isEnglish ? "Awaiting approval" : "En attente de validation"}</p>
            </div>
            <button onClick={() => navigate("/")} className="text-[15px] font-medium text-[#bf7a16]">
              {isEnglish ? "Return to the app" : "Retourner sur le site"}
            </button>
          </div>
        )}

        {step === 3 && !manualSubmitted && (
          <div className="space-y-5 py-4 text-center">
            <div className="border-b border-[#eee] pb-3 text-left text-lg font-semibold text-gray-700">ROBOTPAY - {countryInfo?.name || country}</div>
            <p className="text-left text-xl font-semibold text-gray-900">{displayCurrency} {displayAmount}</p>
            <Check className="mx-auto h-20 w-20 rounded-full bg-[#56a76c] p-4 text-white" />
            <h2 className="text-xl font-semibold text-gray-700">{isEnglish ? "Your payment was approved" : "Votre paiement a été approuvé"}</h2>
            <div className="rounded-[11px] bg-[#f3f3f3] p-4 text-left text-[13px] leading-7 text-gray-700">
              <p><b>{isEnglish ? "Payer:" : "Payeur :"}</b> {phone}</p>
              {activeProvider !== "claudepay" && (
                <p><b>{isEnglish ? "Order reference:" : "Référence de commande :"}</b> {orderNumber || (isEnglish ? "Pending" : "En attente")}</p>
              )}
              <p><b>Payment date:</b> {new Date().toLocaleString("en-PH")}</p>
            </div>
            <p className="pt-4 text-sm text-gray-500">Secure payment by <b className="text-[#174d79]">ROBOTPAY</b></p>
            <button onClick={() => navigate("/")} className="text-[15px] font-medium text-[#bf7a16]">
              {isEnglish ? "Return to the app" : "Retourner sur le site"}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
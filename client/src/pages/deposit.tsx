import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronLeft, ChevronDown, Check, Copy, CheckCircle, Upload, Phone, Loader2,
  ArrowRight, Zap, RefreshCw, ExternalLink, Globe2, X,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import type { ApiCountry } from "@/lib/countries";
import type { PaymentNumber } from "@shared/schema";
import { normalizePpayProsPhone, PPAYPROS_COUNTRY_CODES } from "@shared/phone";
import EmptyState from "@/components/empty-state";
import BottomNav from "@/components/bottom-nav";
import FloatingPageActions from "@/components/floating-page-actions";

const TON_GREEN = "#367C2B";
const TON_GREEN_DARK = "#25591C";
const TON_GRADIENT = `linear-gradient(112deg, ${TON_GREEN} 0%, ${TON_GREEN_DARK} 100%)`;

type Step =
  | "amount"
  | "select"
  | "form"
  | "sv-operator"
  | "sv-waiting"
  | "sv-otp"
  | "sv-redirect"
  | "westpay"
  | "ashtech-operator"
  | "ashtech-otp"
  | "ashtech-redirect"
  | "ashtech-waiting";

interface SvOperator {
  id: string;
  name: string;
  requiresOtp: boolean;
  status: string;
}

interface AshtechCountry {
  code: string;
  name: string;
  currency: string;
  operators: (string | { name?: string; code?: string; id?: string })[];
}

export default function DepositPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const [step, setStep] = useState<Step>("amount");
  const [selectedNumber, setSelectedNumber] = useState<PaymentNumber | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [amount, setAmount] = useState<number | "">("");
  const [depositCountry, setDepositCountry] = useState("");
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [openingRobotPay, setOpeningRobotPay] = useState(false);
  const countryPickerTriggerRef = useRef<HTMLButtonElement>(null);
  const countryPickerDialogRef = useRef<HTMLElement>(null);
  const [senderPhone, setSenderPhone] = useState(user?.phone || "");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [reference, setReference] = useState("");

  // SendavaPay state
  const [svCountry, setSvCountry] = useState(user?.country || "");
  const [svPhone, setSvPhone] = useState("");
  const [svOperator, setSvOperator] = useState<SvOperator | null>(null);
  const [svDepositId, setSvDepositId] = useState<number | null>(null);
  const [svPaymentToken, setSvPaymentToken] = useState<string>("");
  const [svOtpToken, setSvOtpToken] = useState<string>("");
  const [svOtp, setSvOtp] = useState<string>("");
  const [svUssdCode, setSvUssdCode] = useState<string>("");
  const [svOtpMessage, setSvOtpMessage] = useState<string>("");
  const [svRedirectUrl, setSvRedirectUrl] = useState<string>("");
  const [svStatus, setSvStatus] = useState<string>("");
  const [svPolling, setSvPolling] = useState(false);

  // AshtechPay state
  const [ashtechCountry, setAshtechCountry] = useState(user?.country || "");
  const [ashtechPhone, setAshtechPhone] = useState("");
  const [ashtechOperator, setAshtechOperator] = useState("");
  const [ashtechDepositId, setAshtechDepositId] = useState<number | null>(null);
  const [ashtechOtp, setAshtechOtp] = useState("");
  const [ashtechUssdCode, setAshtechUssdCode] = useState("");
  const [ashtechMessage, setAshtechMessage] = useState("");
  const [ashtechWaveUrl, setAshtechWaveUrl] = useState("");
  const [ashtechStatus, setAshtechStatus] = useState("");
  const [ashtechPolling, setAshtechPolling] = useState(false);

  const country = depositCountry;

  useEffect(() => {
    if (!openingRobotPay) return;
    const timer = window.setTimeout(() => {
      navigate(`/robotpay?amount=${encodeURIComponent(Number(amount))}&country=${encodeURIComponent(depositCountry)}`);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [openingRobotPay, amount, depositCountry, navigate]);

  const { data: apiCountries = [], isLoading: countriesLoading } = useQuery<ApiCountry[]>({
    queryKey: ["/api/countries"],
  });

  const countryInfo = apiCountries.find(c => c.code === country && c.isActive);
  const currency = countryInfo?.currency || "FCFA";

  const { data: platformSettings } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings"],
  });
  const MIN_DEPOSIT = parseInt(platformSettings?.minDeposit || "4000");
  const depositPresetAmounts = Array.from(new Set([
    MIN_DEPOSIT,
    3500,
    7000,
    15000,
    30000,
    50000,
    100000,
    200000,
    500000,
  ]))
    .filter((preset) => Number.isFinite(preset) && preset >= MIN_DEPOSIT)
    .sort((first, second) => first - second);
  const sendavapayEnabled = platformSettings?.sendavapayEnabled === "true";
  const sendavapayChannelName = platformSettings?.sendavapayChannelName || "SendavaPay";
  const westpayEnabled = platformSettings?.westpayEnabled === "true";
  const westpayChannelName = platformSettings?.westpayChannelName || "WestPay";
  const westpayCountries = platformSettings?.westpayCountries || "";
  const westpayAvailable = westpayEnabled && (
    !westpayCountries || westpayCountries.split(",").map(c => c.trim()).includes(country)
  );
  const ppayprosCountries = (platformSettings?.ppayprosPayinCountries ?? "BJ")
    .split(",")
    .map((code) => code.trim().toUpperCase());
  const ppayprosAvailable =
    PPAYPROS_COUNTRY_CODES.includes(country.toUpperCase() as typeof PPAYPROS_COUNTRY_CODES[number]) &&
    ppayprosCountries.includes(country.toUpperCase()) &&
    platformSettings?.ppayprosPayinEnabled === "true" &&
    (country.toUpperCase() !== "CI" || platformSettings?.ppayprosPayinCiConfirmed === "true");
  const inpayEnabled = platformSettings?.inpayEnabled === "true";
  const inpayChannelName = platformSettings?.inpayChannelName || "InPay";
  const inpayCountries = platformSettings?.inpayCountries || "";
  const inpayAvailable = inpayEnabled && inpayCountries
    .split(",")
    .map(c => c.trim().toUpperCase())
    .includes(country.toUpperCase());
  const ashtechEnabled = platformSettings?.ashtechEnabled === "true";
  const ashtechChannelName = platformSettings?.ashtechChannelName || "AshtechPay";
  const ashtechCountriesSetting = platformSettings?.ashtechCountries || "";
  const ashtechCountryAllowed = !ashtechCountriesSetting ||
    ashtechCountriesSetting.split(",").map(c => c.trim().toUpperCase()).includes(country.toUpperCase());
  const ashtechAvailable = ashtechEnabled && ashtechCountryAllowed;

  const activeDepositCountries = apiCountries.filter(c => c.isActive) as Array<{ code: string; name: string; currency: string }>;
  const selectedDepositCountry = activeDepositCountries.find(item => item.code === depositCountry);
  const ashtechConfiguredCountryCodes = ashtechCountriesSetting
    ? ashtechCountriesSetting.split(",").map(c => c.trim().toUpperCase()).filter(Boolean)
    : null;

  useEffect(() => {
    if (!countryPickerOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverscroll = body.style.overscrollBehavior;
    const previousRootOverscroll = root.style.overscrollBehavior;
    const focusFrame = window.requestAnimationFrame(() => countryPickerDialogRef.current?.focus());

    body.style.overflow = "hidden";
    root.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    root.style.overscrollBehavior = "none";

    const handlePickerKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setCountryPickerOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        countryPickerDialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") || [],
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === countryPickerDialogRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handlePickerKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handlePickerKeyDown);
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
      body.style.overscrollBehavior = previousBodyOverscroll;
      root.style.overscrollBehavior = previousRootOverscroll;
      previouslyFocused?.focus();
    };
  }, [countryPickerOpen]);

  const { data: paymentNumbersList = [], isLoading: numbersLoading } = useQuery<PaymentNumber[]>({
    queryKey: ["/api/payment-numbers", country],
    queryFn: async () => {
      const res = await fetch(`/api/payment-numbers?country=${country}`, { credentials: "include" });
      if (!res.ok) throw new Error("Erreur");
      return res.json();
    },
    enabled: !!country,
  });

  // SendavaPay: load operators for selected country
  const { data: svOperatorsData, isLoading: svOperatorsLoading } = useQuery<{ success: boolean; data: SvOperator[] }>({
    queryKey: ["/api/sendavapay/operators", svCountry],
    queryFn: async () => {
      const res = await fetch(`/api/sendavapay/operators/${svCountry}`, { credentials: "include" });
      if (!res.ok) throw new Error("Erreur");
      return res.json();
    },
    enabled: step === "sv-operator" && !!svCountry,
  });
  const svOperators = (svOperatorsData?.data || []).filter(op => op.status === "online");

  const {
    data: ashtechCountries = [],
    isLoading: ashtechCountriesLoading,
    isError: ashtechCountriesFailed,
    refetch: refetchAshtechCountries,
  } = useQuery<AshtechCountry[]>({
    queryKey: ["/api/ashtechpay/countries"],
    queryFn: async () => {
      const res = await fetch("/api/ashtechpay/countries", { credentials: "include" });
      if (!res.ok) throw new Error("Impossible de charger les opérateurs");
      return res.json();
    },
    enabled: step === "ashtech-operator" && ashtechAvailable,
  });
  const availableAshtechCountries = ashtechCountries.filter(c =>
    activeDepositCountries.some(active => active.code.toUpperCase() === c.code.toUpperCase()) &&
    (!ashtechConfiguredCountryCodes || ashtechConfiguredCountryCodes.includes(c.code.toUpperCase()))
  );
  const selectedAshtechCountry = availableAshtechCountries.find(
    c => c.code.trim().toUpperCase() === ashtechCountry.trim().toUpperCase(),
  ) || availableAshtechCountries[0];
  const selectedAshtechCountryCode = selectedAshtechCountry?.code || "";
  const ashtechOperators = selectedAshtechCountry?.operators || [];

  // Poll deposit status
  useEffect(() => {
    if (step !== "sv-waiting" || !svDepositId || !svPolling) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/deposits/${svDepositId}/sendavapay-status`, { credentials: "include" });
        const data = await res.json();
        setSvStatus(data.status);
        if (data.status === "approved") {
          clearInterval(interval);
          setSvPolling(false);
          toast({ title: "Paiement confirmé !", description: "Votre solde a été crédité." });
          refreshUser();
          queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
          // reset
          setStep("amount");
          setAmount("");
          setSvOperator(null);
          setSvDepositId(null);
          setSvPaymentToken("");
          setSvOtpToken("");
          setSvOtp("");
          setSvStatus("");
        } else if (data.status === "rejected") {
          clearInterval(interval);
          setSvPolling(false);
          toast({ title: "Paiement échoué", description: "Le paiement a été refusé ou annulé.", variant: "destructive" });
          setStep("sv-operator");
        }
      } catch (e) {
        // ignore polling errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [step, svDepositId, svPolling]);

  useEffect(() => {
    if (step !== "ashtech-waiting" || !ashtechDepositId || !ashtechPolling) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/deposits/${ashtechDepositId}/ashtechpay-status`, { credentials: "include" });
        const data = await res.json();
        setAshtechStatus(data.status);
        if (data.status === "approved") {
          clearInterval(interval);
          setAshtechPolling(false);
          toast({ title: "Paiement confirmé !", description: "Votre solde a été crédité." });
          refreshUser();
          queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
          setStep("amount");
          setAmount("");
          setAshtechDepositId(null);
          setAshtechStatus("");
        } else if (data.status === "rejected") {
          clearInterval(interval);
          setAshtechPolling(false);
          toast({ title: "Paiement échoué", description: "Le paiement a été refusé ou annulé.", variant: "destructive" });
          setStep("ashtech-operator");
        }
      } catch {
        // Keep polling; a transient provider error must not lose the payment flow.
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [step, ashtechDepositId, ashtechPolling]);

  // ── Mutations ───────────────────────────────────────────────────────────────

  const copyPhone = async (number: PaymentNumber) => {
    const value = number.paymentLink || number.phone || "";
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(number.id);
      setTimeout(() => setCopiedId(null), 2000);
      toast({
        title: number.paymentLink ? "Lien copié" : "Numéro copié",
        description: number.paymentLink
          ? "Le lien de paiement a été copié."
          : `Le numéro ${number.phone} a été copié.`,
      });
    } catch {
      toast({
        title: "Copie impossible",
        description: number.paymentLink
          ? "Impossible de copier le lien. Ouvrez-le pour effectuer le paiement."
          : `Impossible de copier le numéro ${number.phone}. Copiez-le manuellement.`,
        variant: "destructive",
      });
    }
  };

  const depositMutation = useMutation({
    mutationFn: async () => {
      if (!selectedNumber) throw new Error("Aucun numéro sélectionné");
      const res = await apiRequest("POST", "/api/deposits", {
        amount: Number(amount),
        accountName: user?.fullName || "",
        accountNumber: senderPhone,
        paymentMethod: selectedNumber.operatorName,
        country,
        paymentNumberId: selectedNumber.id,
        channelName: selectedNumber.paymentLink
          ? `${selectedNumber.operatorName} - Lien de paiement`
          : `${selectedNumber.operatorName} - ${selectedNumber.phone}`,
        paymentMessage: paymentMessage || null,
        reference: reference || null,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur");
      }
      return res.json();
    },
    onSuccess: (data) => {
      toast(data.telegramNotificationSent === false
        ? {
            title: "Dépôt enregistré",
            description: "La notification à l’administration n’a pas abouti. Ne relancez pas le paiement ; contactez l’administration avec votre référence.",
            variant: "destructive",
          }
        : {
            title: "Demande envoyée !",
            description: "Votre dépôt est en attente de validation",
          });
      queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
      refreshUser();
      setStep("amount");
      setSelectedNumber(null);
      setAmount("");
      setSenderPhone(user?.phone || "");
      setPaymentMessage("");
      setReference("");
    },
    onError: (e: any) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  // WestPay: create deposit + get redirect URL
  const [wpDepositId, setWpDepositId] = useState<number | null>(null);
  const [wpStatus, setWpStatus] = useState<string>("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("wp_status");
    const did = params.get("wp_depositId");
    if (s) {
      setWpStatus(s);
      if (did) setWpDepositId(parseInt(did));
      // clean URL
      window.history.replaceState({}, "", "/deposit");
      if (s === "success") {
        toast({ title: "Paiement en cours de confirmation", description: "Votre dépôt sera crédité dès confirmation WestPay." });
        queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
      }
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("ppaypros_status") !== "returned") return;

    window.history.replaceState({}, "", "/deposit");
    toast({
      title: "Retour du paiement reçu",
      description: "Le solde sera crédité uniquement après confirmation du paiement.",
    });
    queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
  }, []);

  const wpInitiateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/deposits", {
        amount: Number(amount),
        accountName: user?.fullName || "",
        accountNumber: user?.phone || "",
        paymentMethod: "WestPay",
        country,
        useWestpay: true,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur WestPay");
      }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.westpayUrl) {
        window.location.href = data.westpayUrl;
      }
    },
    onError: (e: any) => toast({ title: "Erreur WestPay", description: e.message, variant: "destructive" }),
  });

  const ppayprosInitiateMutation = useMutation({
    mutationFn: async () => {
      const paymentCountry = country.trim().toUpperCase();
      if (user?.country?.trim().toUpperCase() !== paymentCountry) {
        throw new Error("Le pays choisi doit correspondre au pays enregistré sur votre compte.");
      }
      const customerPhone = normalizePpayProsPhone(user?.phone, paymentCountry);
      if (!customerPhone) {
        const phoneMessages: Record<string, string> = {
          BJ: "Le numéro béninois enregistré sur votre compte est invalide. Les 8 chiffres locaux sont complétés avec 01.",
          TG: "Le numéro togolais enregistré sur votre compte doit contenir 8 chiffres.",
          CI: "Le numéro ivoirien enregistré sur votre compte doit commencer par 0 et contenir 10 chiffres.",
          CM: "Le numéro camerounais enregistré sur votre compte doit contenir 9 ou 10 chiffres.",
          BF: "Le numéro burkinabè enregistré sur votre compte est invalide.",
        };
        throw new Error(phoneMessages[paymentCountry] || "Le numéro enregistré sur votre compte est invalide.");
      }
      const res = await apiRequest("POST", "/api/deposits", {
        amount: Number(amount),
        accountName: user?.fullName || "",
        accountNumber: customerPhone,
        paymentMethod: "PPayPros",
        country,
        usePpaypros: true,
      });
      if (!res.ok) {
        const data = await res.json();
        const message = String(data.message || "");
        throw new Error(
          /ppaypros/i.test(message)
            ? "Impossible de préparer le paiement. Réessayez ou contactez le service client."
            : message || "Impossible de préparer le paiement."
        );
      }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.ppayprosUrl) {
        window.location.assign(data.ppayprosUrl);
      } else {
      toast({ title: "Lien de paiement indisponible", description: "Impossible de récupérer le lien de paiement. Réessayez ou contactez le service client.", variant: "destructive" });
      }
    },
    onError: (error: any) => {
      const signatureRejected = /signature verification failed/i.test(String(error.message || ""));
      const providerNamedError = /ppaypros/i.test(String(error.message || ""));
      toast({
        title: signatureRejected ? "Paiement refusé" : "Erreur de paiement",
        description: signatureRejected
          ? "Une erreur de configuration a empêché le paiement. Réessayez plus tard ou contactez le service client."
          : providerNamedError
            ? "Impossible de préparer le paiement. Réessayez ou contactez le service client."
            : error.message,
        variant: "destructive",
      });
    },
  });

  const inpayInitiateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/deposits", {
        amount: Number(amount),
        accountName: user?.fullName || "",
        accountNumber: user?.phone || "",
        paymentMethod: "InPay",
        country,
        useInpay: true,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur InPay");
      }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.inpayUrl) {
        window.location.href = data.inpayUrl;
      }
    },
    onError: (e: any) => toast({ title: `Erreur ${inpayChannelName}`, description: e.message, variant: "destructive" }),
  });

  const ashtechCollectMutation = useMutation({
    mutationFn: async (otp?: string) => {
      if (!ashtechOperator || !ashtechPhone.trim()) throw new Error("Sélectionnez un opérateur et saisissez votre numéro");
      const res = await apiRequest("POST", "/api/ashtechpay/collect", {
        amount: Number(amount),
        country: selectedAshtechCountryCode,
        operator: ashtechOperator,
        phone: ashtechPhone.trim(),
        depositId: ashtechDepositId || undefined,
        otp: otp || undefined,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur AshtechPay");
      }
      return res.json();
    },
    onSuccess: (data: any) => {
      setAshtechDepositId(data.depositId);
      setAshtechMessage(data.message || "");
      setAshtechUssdCode(data.ussdCode || "");
      if (data.waveUrl) {
        setAshtechWaveUrl(data.waveUrl);
        setStep("ashtech-redirect");
      } else if (data.requiresOtp) {
        setStep("ashtech-otp");
      } else {
        setAshtechPolling(true);
        setAshtechStatus(data.status || "pending");
        setStep("ashtech-waiting");
      }
    },
    onError: (e: any) => {
      if (e.data?.requiresOtp) {
        setAshtechDepositId(e.data.depositId || ashtechDepositId);
        setAshtechUssdCode(e.data.ussdCode || "");
        setAshtechMessage(e.message || "Composez le code indiqué puis saisissez le code OTP.");
        setAshtechOtp("");
        setStep("ashtech-otp");
        return;
      }
      toast({ title: `Erreur ${ashtechChannelName}`, description: e.message, variant: "destructive" });
    },
  });

  // SendavaPay: create + initiate
  const svInitiateMutation = useMutation({
    mutationFn: async () => {
      if (!svOperator) throw new Error("Sélectionnez un opérateur");
      // Step 1: create payment on backend
      const createRes = await apiRequest("POST", "/api/sendavapay/create", {
        amount: Number(amount),
        country: svCountry,
        operatorId: svOperator.id,
        operatorName: svOperator.name,
        payerPhone: svPhone,
      });
      if (!createRes.ok) {
        const d = await createRes.json();
        throw new Error(d.message || "Erreur création paiement");
      }
      const createData = await createRes.json();
      setSvDepositId(createData.depositId);
      setSvPaymentToken(createData.paymentToken);

      // Step 2: initiate payment
      const initRes = await apiRequest("POST", "/api/sendavapay/initiate", {
        paymentToken: createData.paymentToken,
        payerCountry: svCountry,
        operatorId: svOperator.id,
        depositId: createData.depositId,
        payerPhone: svPhone,
      });
      if (!initRes.ok) {
        const d = await initRes.json();
        throw new Error(d.message || "Erreur initiation paiement");
      }
      return initRes.json();
    },
    onSuccess: (data: any) => {
      const isWave = svOperator?.name?.toLowerCase().includes("wave");
      if (data.requiresRedirect && data.redirectUrl && isWave) {
        // Seul Wave nécessite une redirection vers une page externe
        setSvRedirectUrl(data.redirectUrl);
        setStep("sv-redirect");
      } else if (data.requiresRedirect && !isWave) {
        // Les autres opérateurs (MTN, Moov, etc.) envoient un push USSD directement
        // sur le téléphone — pas besoin de redirection, on attend juste le webhook
        setSvPolling(true);
        setStep("sv-waiting");
      } else if (data.requiresOtp && data.otpToken) {
        // Orange Money (BF, CI, GN, ML, SN) — user must dial USSD then enter OTP
        setSvOtpToken(data.otpToken);
        setSvUssdCode(data.ussdCode || "");
        setSvOtpMessage(data.message || "");
        setStep("sv-otp");
      } else if (data.success) {
        // Standard push: invite sent directly to phone — wait for webhook
        setSvPolling(true);
        setStep("sv-waiting");
      } else {
        toast({ title: "Erreur", description: data.error || data.message || "Erreur paiement", variant: "destructive" });
      }
    },
    onError: (e: any) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  // SendavaPay: retry failed payment
  const svRetryMutation = useMutation({
    mutationFn: async () => {
      if (!svPaymentToken) throw new Error("Token de paiement manquant");
      const res = await apiRequest("POST", "/api/sendavapay/retry", {
        paymentToken: svPaymentToken,
        depositId: svDepositId,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur retry");
      }
      return res.json();
    },
    onSuccess: () => {
      // Reset to operator selection to re-initiate
      setSvOtp("");
      setSvOtpToken("");
      setSvStatus("");
      setSvPolling(false);
      setStep("sv-operator");
      toast({ title: "Prêt à réessayer", description: "Sélectionnez un opérateur et relancez le paiement." });
    },
    onError: (e: any) => toast({ title: "Erreur retry", description: e.message, variant: "destructive" }),
  });

  // SendavaPay: submit OTP
  const svOtpMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sendavapay/submit-otp", {
        otpToken: svOtpToken,
        otp: svOtp,
        depositId: svDepositId,
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "Erreur OTP");
      }
      return res.json();
    },
    onSuccess: () => {
      setSvPolling(true);
      setStep("sv-waiting");
    },
    onError: (e: any) => toast({ title: "Erreur OTP", description: e.message, variant: "destructive" }),
  });

  const handleAmountNext = () => {
    if (!amount || Number(amount) < MIN_DEPOSIT) {
      toast({
        title: "Montant invalide",
        description: `Le montant minimum est de ${MIN_DEPOSIT.toLocaleString()} ${currency}.`,
        variant: "destructive",
      });
      return;
    }
    if (
      inpayAvailable &&
      (!Number.isInteger(Number(amount)) || Number(amount) % 5 !== 0)
    ) {
      toast({
        title: "Montant InPay invalide",
        description: "Saisissez un montant entier, par exemple 300, 305 ou 310 FCFA.",
        variant: "destructive",
      });
      return;
    }
    if (ppayprosAvailable && !Number.isInteger(Number(amount))) {
      toast({
        title: "Montant invalide",
        description: "Pour ce paiement, saisissez un montant entier en FCFA.",
        variant: "destructive",
      });
      return;
    }

    openRobotPay();
  };

  const openRobotPay = () => {
    if (!depositCountry) {
      toast({ title: "Pays requis", description: "Sélectionnez le pays depuis lequel vous effectuez le paiement.", variant: "destructive" });
      return;
    }
    if (ppayprosAvailable) {
      if (user?.country?.toUpperCase() !== country.toUpperCase()) {
        toast({
          title: "Pays du compte différent",
          description: "Le pays du paiement doit correspondre au pays enregistré sur votre compte.",
          variant: "destructive",
        });
        return;
      }
      if (!normalizePpayProsPhone(user?.phone, country)) {
        toast({
          title: "Numéro du compte invalide",
          description: "Le numéro enregistré ne correspond pas au format attendu pour ce pays. Vérifiez-le dans votre compte.",
          variant: "destructive",
        });
        return;
      }
      ppayprosInitiateMutation.mutate();
      return;
    }
    if (inpayAvailable) {
      inpayInitiateMutation.mutate();
      return;
    }
    if (westpayAvailable) {
      wpInitiateMutation.mutate();
      return;
    }
    setOpeningRobotPay(true);
  };

  const getOperatorIcon = (name: string): string | null => {
    const n = name.toLowerCase();
    if (n.includes("tmoney") || n.includes("t-money")) return "/operators/tmoney.png";
    if (n.includes("moov")) return "/operators/moov.jpg";
    if (n.includes("orange")) return "/operators/orange.png";
    if (n.includes("mtn")) return "/operators/mtn.png";
    if (n.includes("airtel")) return "/operators/airtel.png";
    if (n.includes("wave")) return "/operators/wave.png";
    return null;
  };

  const handleSubmit = () => {
    if (!senderPhone.trim()) {
      toast({ title: "Numéro requis", description: "Entrez le numéro depuis lequel vous avez payé", variant: "destructive" });
      return;
    }
    if (!reference.trim()) {
      toast({ title: "Référence requise", description: "Saisissez la référence ou l’identifiant de la transaction.", variant: "destructive" });
      return;
    }
    depositMutation.mutate();
  };

  if (!user) return null;

  if (openingRobotPay) return (
    <div
      className="fixed inset-0 z-[100] flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#eeeeee]"
      role="status"
      aria-label="Chargement du paiement"
    >
      <svg viewBox="0 0 48 48" className="h-11 w-11 animate-spin" aria-hidden="true">
        <g stroke="#173956" strokeWidth="4" strokeLinecap="round">
          <path d="M24 5v7" opacity=".35" />
          <path d="M37.4 10.6l-5 5" opacity=".45" />
          <path d="M43 24h-7" opacity=".55" />
          <path d="M37.4 37.4l-5-5" opacity=".65" />
          <path d="M24 43v-7" opacity=".75" />
          <path d="M10.6 37.4l5-5" opacity=".85" />
          <path d="M5 24h7" opacity=".95" />
          <path d="M10.6 10.6l5 5" />
        </g>
      </svg>
      <span className="sr-only">Chargement…</span>
    </div>
  );

  // ── STEP 1: Amount ─────────────────────────────────────────────────────────
  if (step === "amount") return (
    <>
    <main className="recharge-reference min-h-screen bg-[#f7f6f3]">
      <style>{`
        .recharge-reference {
          color: #202124;
          font-family: Inter, Arial, sans-serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 500px;
          min-height: 100vh;
          margin: 0 auto;
          overflow: hidden;
          padding-bottom: 28px;
          background: #f7f6f3;
        }
        .recharge-reference .recharge-topbar {
          position: relative;
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: flex-start;
          background: transparent;
          color: white;
        }
        .recharge-reference .recharge-back {
          position: absolute;
          top: 2px;
          left: 15px;
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          padding: 0;
          border: 0;
          background: transparent;
          color: white;
        }
        .recharge-reference .recharge-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 20px;
          font-weight: 500;
        }
        .recharge-reference .brand-mark {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          object-fit: cover;
        }
        .recharge-reference .history-button {
          position: absolute;
          top: 8px;
          right: 14px;
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          border: 0;
          border-radius: 50%;
          background: rgba(255,255,255,.15);
        }
        .recharge-reference .recharge-hero {
          position: relative;
          display: flex;
          height: 124px;
          align-items: center;
          margin: 16px 18px 0;
          padding: 0 18px;
          overflow: hidden;
          border: 2px solid rgba(255,255,255,.8);
          border-radius: 24px 24px 0 0;
          background: ${TON_GRADIENT};
          color: white;
        }
        .recharge-reference .minimum-label {
          position: relative;
          z-index: 1;
          max-width: 75%;
          font-size: 16px;
          font-weight: 500;
          line-height: 1.4;
        }
        .recharge-reference .gift-illustration {
          position: absolute;
          right: 12px;
          bottom: -8px;
          font-size: 76px;
          line-height: 1;
          filter: drop-shadow(0 3px 2px rgba(0,0,0,.18));
          pointer-events: none;
        }
        .recharge-reference .balance-card {
          position: relative;
          z-index: 1;
          display: flex;
          min-height: 96px;
          align-items: center;
          justify-content: center;
          margin: -23px 18px 20px;
          border-radius: 24px;
          background: white;
          box-shadow: 0 2px 8px rgba(24,37,49,.04);
          color: #777;
          font-size: 17px;
        }
        .recharge-reference .balance-value {
          margin-left: 7px;
          color: #df8a12;
          font-size: 22px;
          font-weight: 700;
        }
        .recharge-reference .amount-panel {
          margin: 0 18px 18px;
          padding: 12px 14px;
          border-radius: 15px;
          background: white;
        }
        .recharge-reference .amount-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 2px 0 8px;
          border-bottom: 1px solid #dedede;
          color: #292929;
          font-size: 17px;
          font-weight: 500;
        }
        .recharge-reference .amount-heading-icon {
          display: block;
          flex: 0 0 auto;
          width: 28px;
          height: 28px;
          object-fit: contain;
          filter: invert(1) grayscale(1) contrast(1.2);
        }
        .recharge-reference .preset-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 6px 8px;
          margin-top: 10px;
        }
        .recharge-reference .preset {
          min-width: 0;
          height: 46px;
          border: 1px solid #a8a8a8;
          border-radius: 7px;
          background: white;
          color: #343434;
          font-size: 18px;
          font-weight: 500;
        }
        .recharge-reference .preset.active {
          border-color: ${TON_GREEN};
          background: ${TON_GRADIENT};
          color: white;
          box-shadow: 0 2px 4px rgba(0,84,145,.15);
        }
        .recharge-reference .amount-input {
          display: flex;
          height: 48px;
          align-items: center;
          overflow: hidden;
          margin-top: 10px;
          border: 1px solid #c9c9c9;
          border-radius: 5px;
          background: white;
        }
        .recharge-reference .amount-input input {
          width: 100%;
          height: 100%;
          min-width: 0;
          padding: 0 12px;
          border: 0;
          outline: 0;
          color: #30323b;
          background: transparent;
          font-size: 17px;
        }
        .recharge-reference .amount-input input::placeholder { color: #777; opacity: 1; }
        .recharge-reference .currency-prefix {
          flex: 0 0 auto;
          padding: 0 10px 0 13px;
          color: #30323b;
          font-size: 18px;
        }
        .recharge-reference .country-panel {
          margin: 0 18px 16px;
          padding: 14px;
          border-radius: 15px;
          background: white;
        }
        .recharge-reference .country-label {
          display: block;
          margin-bottom: 8px;
          color: #292929;
          font-size: 15px;
          font-weight: 600;
        }
        .recharge-reference .country-select {
          width: 100%;
          height: 48px;
          padding: 0 12px;
          border: 1px solid #c9c9c9;
          border-radius: 6px;
          background: white;
          color: #30323b;
          font-size: 15px;
        }
        .recharge-reference .continue {
          display: flex;
          width: calc(100% - 36px);
          height: 60px;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px;
          border: 0;
          border-radius: 32px;
          background: ${TON_GRADIENT};
          color: white;
          font-size: 21px;
          font-weight: 500;
          box-shadow: 0 3px 5px rgba(233,168,0,.35);
        }
        .recharge-reference .continue:disabled {
          cursor: not-allowed;
          opacity: .55;
        }
        .recharge-reference .instructions {
          margin: 0 18px;
          padding: 17px 14px 14px;
          border-radius: 15px;
          background: white;
          color: #292929;
        }
        .recharge-reference .instructions-title {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          font-size: 16px;
          font-weight: 700;
        }
        .recharge-reference .instruction {
          margin: 0 0 10px;
          font-size: 15px;
          font-weight: 400;
          line-height: 1.45;
        }
        .recharge-reference .instruction:last-child { margin-bottom: 0; }
        .recharge-reference .instruction-number { font-weight: 500; }
        @media (max-width: 380px) {
          .recharge-reference .amount-panel,
          .recharge-reference .country-panel,
          .recharge-reference .instructions { margin-right: 14px; margin-left: 14px; }
          .recharge-reference .preset-grid { gap: 6px; }
          .recharge-reference .preset { height: 44px; font-size: 17px; }
          .recharge-reference .continue { width: calc(100% - 28px); }
          .recharge-reference .instructions { padding: 15px 12px; }
        }

        .recharge-reference {
          color: #f5f0e3;
          background: #111111;
          font-family: Georgia, "Times New Roman", serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 512px;
          min-height: 100vh;
          padding: 24px 0 28px;
          overflow-x: hidden;
          background: #111111;
        }
        .recharge-reference .recharge-top-row {
          display: grid;
          grid-template-columns: 34.5% 57.5%;
          column-gap: 4%;
          align-items: start;
          width: 100%;
          margin: 0 0 26px 4%;
        }
        .recharge-reference .balance-summary {
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: flex-start;
          padding-top: 16px;
        }
        .recharge-reference .balance-label {
          color: #d7d4d0;
          font-size: clamp(15px, 3.2vw, 17px);
          line-height: 1.2;
        }
        .recharge-reference .balance-summary .balance-value {
          margin: 7px 0 0;
          color: #f4f0e9;
          font-size: clamp(17px, 3.6vw, 19px);
          line-height: 1.2;
          font-weight: 700;
        }
        .recharge-reference .wallet-link {
          display: flex;
          width: 132px;
          max-width: 100%;
          min-height: 46px;
          align-items: center;
          margin-top: 24px;
          padding: 6px 12px;
          border-radius: 24px;
          background: #24232f;
          color: #f4f0e3;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 700;
          line-height: 1;
          text-decoration: none;
        }
        .recharge-reference .amount-panel {
          margin: 0 4% 18px;
          padding: 26px 2.75% 20px;
          border-radius: 24px;
          background: #24232f;
          color: #f7f0dc;
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 25px 7.5%;
          margin-top: 0;
        }
        .recharge-reference .preset {
          height: clamp(46px, 10.55vw, 54px);
          border: 0;
          border-radius: 999px;
          background: #fff0c8;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 400;
        }
        .recharge-reference .preset.active {
          border: 0;
          background: #e9c45e;
          color: #302b24;
          box-shadow: none;
        }
        .recharge-reference .amount-input {
          height: clamp(58px, 12.9vw, 66px);
          margin-top: 25px;
          border: 0;
          border-radius: 999px;
          background: #fff0c8;
        }
        .recharge-reference .amount-input input {
          padding: 0 16px 0 4px;
          color: #292722;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
        }
        .recharge-reference .amount-input input::placeholder {
          color: #817b70;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          padding: 0 12px 0 20px;
          color: #292722;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 3.3vw, 18px);
          font-weight: 700;
        }
        .recharge-reference .country-panel {
          margin: 22px 0 0;
          padding: 0;
          border-radius: 0;
          background: transparent;
        }
        .recharge-reference .country-label {
          margin-bottom: 12px;
          color: #f5f0e3;
          font-size: clamp(16px, 3.5vw, 18px);
          font-weight: 400;
        }
        .recharge-reference .country-select {
          height: 48px;
          padding: 0 42px 0 18px;
          appearance: none;
          border: 0;
          border-radius: 999px;
          background-color: #fff0c8;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23302b24' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 18px center;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(15px, 3.2vw, 17px);
        }
        .recharge-reference .continue {
          width: 100%;
          height: clamp(58px, 12.9vw, 66px);
          margin: 58px 0 0;
          border: 0;
          border-radius: 999px;
          background: #e9c45e;
          color: #302b24;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(18px, 3.7vw, 20px);
          font-weight: 700;
          box-shadow: none;
        }
        .recharge-reference .continue:disabled {
          opacity: .58;
        }
        .recharge-reference .instructions {
          margin: 24px 0 0;
          padding: 0;
          border-radius: 0;
          background: transparent;
          color: #f5f0e3;
        }
        .recharge-reference .instructions-title {
          margin: 0 0 16px;
          color: #f4f0e3;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
          line-height: 1.3;
        }
        .recharge-reference .instructions-subtitle {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 0 0 20px;
          color: #f1d11b;
          font-size: clamp(17px, 3.5vw, 19px);
          font-weight: 700;
        }
        .recharge-reference .instructions-subtitle svg {
          width: 20px;
          height: 20px;
          flex: 0 0 auto;
        }
        .recharge-reference .instruction {
          margin: 0 0 14px;
          color: #f3f0ed;
          font-size: clamp(15px, 3.5vw, 18px);
          line-height: 1.48;
        }
        .recharge-reference .instruction-number {
          color: #f1d11b;
          font-weight: 700;
        }
        .recharge-reference .instruction strong {
          color: #f1d11b;
          font-weight: 700;
        }
        @media (max-width: 380px) {
          .recharge-reference .amount-panel {
            margin-right: 4%;
            margin-left: 4%;
            padding-right: 2.75%;
            padding-left: 2.75%;
          }
          .recharge-reference .preset-grid {
            gap: 20px 6%;
          }
          .recharge-reference .continue {
            width: 100%;
          }
        }

        .recharge-reference {
          min-height: 100vh;
          overflow-x: hidden;
          background: #000;
          color: #f4f0e8;
          font-family: Georgia, "Times New Roman", serif;
        }
        .recharge-reference .recharge-screen {
          position: relative;
          isolation: isolate;
          width: 100%;
          max-width: 432px;
          min-height: 100vh;
          margin: 0 auto;
          overflow: hidden;
          padding: 0 0 28px;
          background:
            radial-gradient(ellipse at 100% 78%, rgba(108, 75, 26, .18), transparent 34%),
            #000;
        }
        .recharge-reference .recharge-screen::before {
          position: absolute;
          z-index: 0;
          top: 0;
          right: 0;
          left: 0;
          height: 250px;
          background:
            repeating-linear-gradient(90deg, transparent 0 28px, rgba(231, 209, 170, .08) 29px 30px, transparent 31px 57px),
            repeating-linear-gradient(90deg, transparent 0 8px, rgba(231, 209, 170, .13) 9px, transparent 10px 16px),
            linear-gradient(151deg, transparent 0 40%, rgba(203, 171, 111, .08) 40.2%, transparent 41%),
            radial-gradient(ellipse at 76% 0%, rgba(124, 87, 41, .42), transparent 47%),
            linear-gradient(180deg, #191309 0%, #090806 79%, transparent 100%);
          pointer-events: none;
          content: "";
        }
        .recharge-reference .recharge-screen > * {
          position: relative;
          z-index: 1;
        }
        .recharge-reference .recharge-topbar {
          position: relative;
          display: flex;
          height: 44px;
          align-items: center;
          justify-content: center;
          background: transparent;
          color: #fff;
        }
        .recharge-reference .recharge-back {
          top: 2px;
          left: 6px;
          width: 38px;
          height: 40px;
          color: #fff;
          cursor: pointer;
        }
        .recharge-reference .recharge-back svg {
          width: 25px;
          height: 25px;
          stroke-width: 1.7;
        }
        .recharge-reference .recharge-page-title {
          margin: 0;
          color: #f7f4ee;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 1;
        }
        .recharge-reference .balance-card {
          position: relative;
          display: flex;
          min-height: 85px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          margin: 16px 3% 13px;
          border: 0;
          border-radius: 11px;
          padding: 8px 12px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          box-shadow: none;
          color: #17130b;
        }
        .recharge-reference .balance-card .balance-value {
          margin: 0;
          color: #15120d;
          font-size: clamp(21px, 5.3vw, 24px);
          font-weight: 700;
          line-height: 1.1;
        }
        .recharge-reference .balance-card .balance-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #332917;
          font-size: clamp(14px, 3.6vw, 16px);
          line-height: 1.1;
        }
        .recharge-reference .balance-label img {
          display: block;
          width: 18px;
          height: 18px;
          object-fit: contain;
        }
        .recharge-reference .amount-panel {
          margin: 0 8px;
          border: 0;
          border-radius: 0;
          padding: 0 0 2px;
          background: transparent;
          color: #f4f0e8;
        }
        .recharge-reference .amount-heading {
          display: flex;
          min-height: 28px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 5px;
          border: 0;
          color: #e0bb50;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4.35vw, 19px);
          font-weight: 400;
          line-height: 1.15;
        }
        .recharge-reference .amount-heading-balance {
          flex: 0 0 auto;
          font-size: clamp(14px, 3.9vw, 17px);
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px 5%;
          margin-top: 15px;
        }
        .recharge-reference .preset {
          min-width: 0;
          height: 42px;
          overflow: hidden;
          border: 1px solid #33312c;
          border-radius: 7px;
          padding: 0 3px;
          background: rgba(0, 0, 0, .68);
          color: #e1e1e1;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(13px, 3.45vw, 15px);
          font-weight: 400;
          line-height: 1;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color 120ms ease, border-color 120ms ease;
        }
        .recharge-reference .preset.active {
          border-color: #f1cd68;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          color: #211a0d;
          box-shadow: none;
          font-weight: 700;
        }
        .recharge-reference .amount-input {
          height: 49px;
          margin-top: 22px;
          border: 0;
          border-radius: 12px;
          background: #f4f3f1;
        }
        .recharge-reference .amount-input input {
          min-width: 0;
          padding: 0 12px 0 4px;
          color: #211e18;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4vw, 18px);
          font-weight: 700;
        }
        .recharge-reference .amount-input input::placeholder {
          color: #77736c;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          padding: 0 10px 0 17px;
          color: #d5a938;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(15px, 3.8vw, 17px);
          font-weight: 700;
          white-space: nowrap;
        }
        .recharge-reference .country-panel {
          margin: 12px 0 0;
          border: 0;
          border-radius: 0;
          padding: 0;
          background: transparent;
        }
        .recharge-reference .country-select-button {
          display: flex;
          width: 100%;
          min-height: 48px;
          align-items: center;
          gap: 11px;
          border: 1px solid rgba(221, 185, 79, .48);
          border-radius: 10px;
          padding: 6px 13px;
          background: rgba(29, 25, 19, .8);
          color: #f4efe4;
          text-align: left;
          cursor: pointer;
          transition: border-color 120ms ease, background-color 120ms ease;
        }
        .recharge-reference .country-select-button:hover {
          border-color: #e0bb50;
          background: rgba(43, 36, 24, .92);
        }
        .recharge-reference .country-select-icon {
          width: 21px;
          height: 21px;
          flex: 0 0 auto;
          color: #dfbb58;
          stroke-width: 1.8;
        }
        .recharge-reference .country-select-copy {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          gap: 2px;
        }
        .recharge-reference .country-label {
          display: block;
          margin: 0;
          color: #a9a39a;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 12px;
          font-weight: 400;
          line-height: 1.1;
        }
        .recharge-reference .country-selected-value {
          overflow: hidden;
          color: #f3eee4;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 15px;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .recharge-reference .country-select-chevron {
          width: 19px;
          height: 19px;
          flex: 0 0 auto;
          color: #dfbb58;
        }
        .recharge-reference .continue {
          display: flex;
          width: 100%;
          height: 48px;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin: 16px 0 0;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(105deg, #dfb332 0%, #ffdc79 100%);
          color: #17130b;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 4.3vw, 18px);
          font-weight: 700;
          box-shadow: none;
          cursor: pointer;
          transition: filter 120ms ease, transform 120ms ease;
        }
        .recharge-reference .continue:hover:not(:disabled) {
          filter: brightness(1.05);
        }
        .recharge-reference .continue:active:not(:disabled) {
          transform: translateY(1px);
        }
        .recharge-reference .continue:disabled {
          cursor: not-allowed;
          opacity: .82;
        }
        .recharge-reference .continue-loader {
          width: 17px;
          height: 17px;
          animation: deposit-button-spin .9s linear infinite;
        }
        .recharge-reference .instructions {
          margin: 44px 10px 0;
          border: 0;
          border-radius: 12px;
          padding: 16px 16px 14px;
          background: #414143;
          color: #e8e6e1;
        }
        .recharge-reference .instruction {
          margin: 0 0 16px;
          color: #e8e6e1;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(14px, 3.85vw, 16px);
          font-weight: 400;
          line-height: 1.25;
        }
        .recharge-reference .instruction:last-child {
          margin-bottom: 0;
        }
        .recharge-reference .instruction-number {
          color: inherit;
          font-weight: 400;
        }
        .recharge-reference .instruction strong {
          color: #f2d370;
          font-weight: 700;
        }
        .recharge-reference :is(button, input):focus-visible {
          outline: 2px solid #e3c362;
          outline-offset: 2px;
        }
        .deposit-country-overlay {
          position: fixed;
          z-index: 9999;
          inset: 0;
          display: grid;
          align-items: center;
          justify-items: center;
          padding: 16px 20px;
          background: rgba(1, 4, 11, .76);
          backdrop-filter: blur(2px);
        }
        .deposit-country-dialog {
          display: flex;
          width: min(84vw, 360px);
          height: auto;
          min-height: 0;
          max-height: calc(100dvh - 32px);
          flex: 0 1 auto;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #28364f;
          border-radius: 10px;
          outline: 0;
          padding: 8px;
          background: #111a2d;
          box-shadow: 0 22px 60px rgba(0, 0, 0, .55);
          color: #f3f5fa;
          transform: rotate(-1deg);
        }
        .deposit-country-dialog-header {
          display: flex;
          min-height: 38px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 2px 7px;
        }
        .deposit-country-dialog-header h2 {
          margin: 0;
          color: #c3cbd8;
          font-size: 14px;
          font-weight: 600;
        }
        .deposit-country-close {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 auto;
          place-items: center;
          border: 1px solid rgba(141, 157, 183, .16);
          border-radius: 8px;
          background: #1d293d;
          color: #c3cbd8;
          cursor: pointer;
          transition: background-color 140ms ease;
        }
        .deposit-country-close:hover {
          background: #26344b;
        }
        .deposit-country-close svg {
          width: 17px;
          height: 17px;
        }
        .deposit-country-list {
          display: flex;
          min-height: 0;
          max-height: min(70dvh, 420px);
          flex-direction: column;
          gap: 6px;
          overflow-y: auto;
          padding: 0;
          overscroll-behavior-y: contain;
          scrollbar-width: none;
        }
        .deposit-country-list::-webkit-scrollbar {
          display: none;
        }
        .deposit-country-option {
          position: relative;
          display: flex;
          width: 100%;
          height: 50px;
          min-height: 50px;
          flex: 0 0 50px;
          align-items: center;
          gap: 10px;
          border: 1px solid rgba(141, 157, 183, .12);
          border-radius: 8px;
          padding: 0 12px;
          background: #1d293d;
          color: #c3cbd8;
          font-family: inherit;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.2;
          text-align: left;
          cursor: pointer;
          transition: background-color 140ms ease, border-color 140ms ease;
        }
        .deposit-country-option:hover {
          background: #26344b;
        }
        .deposit-country-option.is-selected {
          border-color: #d5c27b;
          background: #b49b52;
          color: #0b1733;
          font-weight: 700;
        }
        .deposit-country-flag {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, .32);
          border-radius: 50%;
          background: rgba(255, 255, 255, .08);
        }
        .deposit-country-flag img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .deposit-country-name {
          min-width: 0;
          flex: 1;
          font-size: 15px;
          font-weight: inherit;
        }
        .deposit-country-currency {
          margin-left: auto;
          color: inherit;
          font-size: 13px;
          font-weight: 600;
        }
        .deposit-country-check {
          width: 18px;
          height: 18px;
          flex: 0 0 18px;
          color: inherit;
          stroke-width: 3;
        }
        .deposit-country-empty {
          margin: 0;
          padding: 24px 12px;
          color: #c3cbd8;
          font-size: 14px;
          text-align: center;
        }
        .deposit-country-option:focus-visible,
        .deposit-country-close:focus-visible {
          outline: 2px solid #d5c27b;
          outline-offset: 2px;
        }
        @media (max-width: 380px) {
          .deposit-country-overlay {
            padding-right: 16px;
            padding-left: 16px;
          }
          .deposit-country-dialog {
            width: min(84vw, 360px);
          }
          .deposit-country-list {
            max-height: min(70dvh, 420px);
          }
        }
        @keyframes deposit-button-spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 380px) {
          .recharge-reference .recharge-screen {
            padding-bottom: 20px;
          }
          .recharge-reference .preset-grid {
            column-gap: 4%;
            row-gap: 12px;
          }
          .recharge-reference .preset {
            height: 40px;
            font-size: 12px;
          }
          .recharge-reference .amount-heading {
            font-size: 16px;
          }
          .recharge-reference .amount-heading-balance {
            font-size: 13px;
          }
          .recharge-reference .instructions {
            margin-right: 8px;
            margin-left: 8px;
            padding: 14px 13px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .recharge-reference .continue,
          .recharge-reference .preset {
            transition: none;
          }
        }

        .recharge-reference {
          min-height: 100vh;
          overflow-x: hidden;
          background: #fff;
          color: #242424;
          font-family: Inter, Arial, sans-serif;
        }
        .recharge-reference .recharge-screen {
          width: 100%;
          max-width: 512px;
          min-height: 100vh;
          padding: 48px 0 calc(96px + env(safe-area-inset-bottom, 0px));
          overflow-x: hidden;
          background: #fff;
        }
        .recharge-reference .recharge-screen::before {
          display: none;
        }
        .recharge-reference .recharge-topbar {
          position: fixed;
          z-index: 50;
          top: 0;
          left: 50%;
          width: min(100%, 512px);
          height: 48px;
          justify-content: center;
          transform: translateX(-50%);
          background: #15975a;
          color: #fff;
        }
        .recharge-reference .recharge-back {
          top: 0;
          left: 12px;
          display: flex;
          width: auto;
          height: 100%;
          align-items: center;
          gap: 2px;
          color: #fff;
        }
        .recharge-reference .recharge-back svg {
          width: 21px;
          height: 21px;
          stroke-width: 2;
        }
        .recharge-reference .recharge-back-label {
          color: #fff;
          font-size: 14px;
          font-weight: 400;
        }
        .recharge-reference .recharge-page-title {
          color: #fff;
          font-family: Inter, Arial, sans-serif;
          font-size: 20px;
          font-weight: 500;
        }
        .recharge-reference .balance-card {
          min-height: 124px;
          align-items: flex-start;
          justify-content: center;
          gap: 10px;
          margin: 28px 18px 20px;
          border: 0;
          border-radius: 20px;
          padding: 18px 20px;
          background: #15975a;
          color: #fff;
        }
        .recharge-reference .balance-card .balance-label {
          color: rgba(255, 255, 255, .92);
          font-size: 16px;
          line-height: 1.2;
        }
        .recharge-reference .balance-card .balance-value {
          margin: 0;
          color: #fff;
          font-size: clamp(25px, 6vw, 32px);
          font-weight: 700;
          line-height: 1.1;
        }
        .recharge-reference .amount-panel {
          margin: 0 18px;
          border: 0;
          border-radius: 0;
          padding: 0;
          background: transparent;
          color: #242424;
        }
        .recharge-reference .amount-heading {
          display: none;
        }
        .recharge-reference .amount-input {
          height: 55px;
          margin-top: 0;
          border: 1px solid #9ab99f;
          border-radius: 11px;
          background: #fff;
        }
        .recharge-reference .amount-input input {
          padding: 0 13px;
          color: #343434;
          font-family: Inter, Arial, sans-serif;
          font-size: 22px;
          font-weight: 400;
        }
        .recharge-reference .currency-prefix {
          display: none;
        }
        .recharge-reference .preset-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px 14px;
          margin-top: 18px;
        }
        .recharge-reference .preset {
          height: 50px;
          border: 1px solid #aaa;
          border-radius: 7px;
          padding: 0 4px;
          background: #fff;
          color: #858585;
          font-family: Inter, Arial, sans-serif;
          font-size: clamp(13px, 3.6vw, 16px);
          font-weight: 400;
          white-space: nowrap;
        }
        .recharge-reference .preset.active {
          border-color: #15975a;
          background: #15975a;
          color: #fff;
          box-shadow: none;
          font-weight: 600;
        }
        .recharge-reference .country-panel {
          margin: 20px 0 0;
          padding: 0;
          background: transparent;
        }
        .recharge-reference .country-select-button {
          min-height: 54px;
          gap: 10px;
          border: 1px solid #15975a;
          border-radius: 8px;
          padding: 7px 12px;
          background: #fff;
          color: #3c3c3c;
        }
        .recharge-reference .country-select-button:hover {
          border-color: #117944;
          background: #f7fbf8;
        }
        .recharge-reference .country-select-icon {
          width: 20px;
          height: 20px;
          color: #15975a;
          stroke-width: 1.9;
        }
        .recharge-reference .country-select-copy {
          flex-direction: row;
          align-items: center;
          gap: 6px;
        }
        .recharge-reference .country-label {
          margin: 0;
          color: #454545;
          font-family: Inter, Arial, sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.2;
          white-space: nowrap;
        }
        .recharge-reference .country-selected-value {
          min-width: 0;
          color: #252525;
          font-family: Inter, Arial, sans-serif;
          font-size: 14px;
          font-weight: 600;
        }
        .recharge-reference .country-select-chevron {
          width: 19px;
          height: 19px;
          color: #15975a;
        }
        .recharge-reference .continue {
          height: 58px;
          margin: 10px 0 0;
          border: 0;
          border-radius: 9px;
          background: #15975a;
          color: #fff;
          font-family: Inter, Arial, sans-serif;
          font-size: 19px;
          font-weight: 600;
          box-shadow: none;
        }
        .recharge-reference .continue:hover:not(:disabled) {
          filter: brightness(.96);
        }
        .recharge-reference .continue:disabled {
          opacity: .55;
        }
        .recharge-reference .instructions {
          margin: 34px 0 0;
          padding: 0;
          background: transparent;
          color: #8b8b8b;
        }
        .recharge-reference .instruction {
          margin: 0 0 12px;
          color: #8b8b8b;
          font-family: Inter, Arial, sans-serif;
          font-size: 15px;
          line-height: 1.3;
        }
        .recharge-reference .instruction-number {
          color: inherit;
          font-weight: 400;
        }
        .recharge-reference .instruction strong {
          color: #15975a;
          font-weight: 600;
        }
        .recharge-reference :is(button, input):focus-visible {
          outline: 2px solid #15975a;
          outline-offset: 2px;
        }
        .deposit-country-overlay {
          background: rgba(0, 0, 0, .5);
          backdrop-filter: blur(2px);
        }
        .deposit-country-dialog {
          width: min(90vw, 360px);
          max-height: calc(100dvh - 32px);
          border: 1px solid #dce7df;
          border-radius: 16px;
          padding: 12px;
          background: #fff;
          box-shadow: 0 20px 50px rgba(20, 57, 34, .2);
          color: #252525;
          transform: none;
        }
        .deposit-country-dialog-header {
          min-height: 42px;
          padding: 0 2px 8px;
        }
        .deposit-country-dialog-header h2 {
          color: #252525;
          font-size: 17px;
        }
        .deposit-country-close {
          border-color: #dce7df;
          background: #f5faf6;
          color: #15975a;
        }
        .deposit-country-close:hover {
          background: #eaf5ee;
        }
        .deposit-country-option {
          border-color: #e0e8e2;
          border-radius: 10px;
          background: #fff;
          color: #303030;
        }
        .deposit-country-option:hover {
          background: #f5faf6;
        }
        .deposit-country-option.is-selected {
          border-color: #15975a;
          background: #15975a;
          color: #fff;
        }
        .deposit-country-currency {
          font-size: 13px;
        }
        .deposit-country-empty {
          color: #737373;
        }
        .deposit-country-option:focus-visible,
        .deposit-country-close:focus-visible {
          outline-color: #15975a;
        }
        @media (max-width: 380px) {
          .recharge-reference .balance-card {
            margin-right: 14px;
            margin-left: 14px;
          }
          .recharge-reference .amount-panel {
            margin-right: 14px;
            margin-left: 14px;
          }
          .recharge-reference .preset-grid {
            gap: 14px 8px;
          }
          .recharge-reference .preset {
            height: 46px;
            font-size: 12px;
          }
        }
        .recharge-reference .amount-input input {
          appearance: textfield;
          -moz-appearance: textfield;
          border: 0 !important;
          outline: 0;
        }
        .recharge-reference .amount-input input::-webkit-inner-spin-button,
        .recharge-reference .amount-input input::-webkit-outer-spin-button {
          margin: 0;
          -webkit-appearance: none;
        }
      `}</style>

      <div className="recharge-screen">
        <header className="recharge-topbar">
          <button
            type="button"
            className="recharge-back"
            onClick={() => navigate("/account")}
            aria-label="Retour"
            data-testid="button-back-deposit"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            <span className="recharge-back-label">Retour</span>
          </button>
          <h1 className="recharge-page-title">Paiement</h1>
        </header>
        <section className="balance-card" aria-label="Solde actuel">
          <span className="balance-label">Solde actuel</span>
          <strong className="balance-value">
            {Number.parseFloat(user.balance || "0").toLocaleString("fr-FR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} {currency}
          </strong>
        </section>

        <section className="amount-panel" aria-label="Montant de recharge">
          <div className="amount-heading">
            <span>Montant de la recharge</span>
            <span className="amount-heading-balance">Actifs totaux</span>
          </div>
          <label className="amount-input">
            <span className="currency-prefix">{currency}</span>
            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value ? Number(event.target.value) : "")}
              placeholder="Saisir un autre montant"
              aria-label="Montant de recharge"
            />
          </label>

          <div className="preset-grid">
            {depositPresetAmounts.map((preset) => (
              <button
                key={preset}
                className={`preset ${amount === preset ? "active" : ""}`}
                type="button"
                onClick={() => setAmount(preset)}
                aria-pressed={amount === preset}
              >
                {preset.toLocaleString("fr-FR")} {currency}
              </button>
            ))}
          </div>

          <section className="country-panel" aria-label="Pays du paiement">
            <button
              ref={countryPickerTriggerRef}
              type="button"
              className="country-select-button"
              onClick={() => setCountryPickerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={countryPickerOpen}
              aria-label={`Sélectionner le pays du paiement${selectedDepositCountry ? `, actuellement ${selectedDepositCountry.name}` : ""}`}
              data-testid="button-deposit-country"
            >
              <Globe2 aria-hidden="true" className="country-select-icon" />
              <span className="country-select-copy">
                <span className="country-label">Pays du paiement :</span>
                <span className="country-selected-value">
                  {selectedDepositCountry
                    ? `${selectedDepositCountry.name} · ${selectedDepositCountry.currency}`
                    : "Sélectionner un pays"}
                </span>
              </span>
              <ChevronDown aria-hidden="true" className="country-select-chevron" />
            </button>
          </section>

          <button
            type="button"
            className="continue"
            onClick={handleAmountNext}
            disabled={!depositCountry || inpayInitiateMutation.isPending || wpInitiateMutation.isPending || ppayprosInitiateMutation.isPending}
          >
            {(inpayInitiateMutation.isPending || wpInitiateMutation.isPending || ppayprosInitiateMutation.isPending)
              ? <><Loader2 aria-hidden="true" className="continue-loader" /> Chargement…</>
              : "Déposez maintenant"}
          </button>

          <section className="instructions" aria-label="Instructions de recharge">
            <p className="instruction"><span className="instruction-number">1.</span> Montant minimum de recharge : <strong>{MIN_DEPOSIT.toLocaleString("fr-FR")} {currency}</strong>.</p>
            <p className="instruction"><span className="instruction-number">2.</span> Le service de recharge est disponible 24h/24 et 7j/7. Vous pouvez soumettre une demande de recharge à tout moment.</p>
            <p className="instruction"><span className="instruction-number">3.</span> Avant chaque recharge, vérifiez les dernières informations du compte de réception affichées sur la plateforme.</p>
            <p className="instruction"><span className="instruction-number">4.</span> Après le paiement, le système traite généralement la transaction dans un délai <strong>de 10 à 30 minutes</strong>.</p>
            <p className="instruction"><span className="instruction-number">5.</span> Effectuez vos rechargements et transactions uniquement via l’application officielle de la plateforme.</p>
          </section>
        </section>
      </div>
      {countryPickerOpen && createPortal(
        <div
          className="deposit-country-overlay"
          role="presentation"
          onClick={() => setCountryPickerOpen(false)}
        >
          <section
            ref={countryPickerDialogRef}
            className="deposit-country-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="deposit-country-title"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="deposit-country-dialog-header">
              <h2 id="deposit-country-title">Sélectionner un pays</h2>
              <button
                type="button"
                className="deposit-country-close"
                onClick={() => setCountryPickerOpen(false)}
                aria-label="Fermer la sélection du pays"
              >
                <X aria-hidden="true" />
              </button>
            </header>
            <div className="deposit-country-list" aria-label="Pays disponibles">
              {countriesLoading ? (
                <p className="deposit-country-empty" role="status">Chargement des pays…</p>
              ) : activeDepositCountries.length ? (
                activeDepositCountries
                  .slice()
                  .sort((first, second) => first.name.localeCompare(second.name, "fr"))
                  .map((item) => {
                    const selected = item.code === depositCountry;
                    return (
                      <button
                        type="button"
                        key={item.code}
                        className={`deposit-country-option${selected ? " is-selected" : ""}`}
                        onClick={() => {
                          setDepositCountry(item.code);
                          setCountryPickerOpen(false);
                        }}
                        aria-pressed={selected}
                        data-testid={`deposit-country-option-${item.code}`}
                      >
                        <span className="deposit-country-flag" aria-hidden="true">
                          <img
                            src={`https://flagcdn.com/${item.code.toLowerCase()}.svg`}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        </span>
                        <span className="deposit-country-name">{item.name}</span>
                        <span className="deposit-country-currency">{item.currency}</span>
                        {selected && <Check aria-hidden="true" className="deposit-country-check" />}
                      </button>
                    );
                  })
              ) : (
                <EmptyState size="compact" className="deposit-country-empty">
                  Aucun pays de dépôt actif.
                </EmptyState>
              )}
            </div>
          </section>
        </div>,
        document.body,
      )}
    </main>
    <BottomNav />
    <FloatingPageActions showGift={false} />
    </>
  );

  // ── Compatibility redirect for old in-app navigation ──────────────────────
  if (step === "select") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-4">
        <button className="flex items-center gap-1 text-gray-800" onClick={() => setStep("amount")}>
          <ChevronLeft className="h-5 w-5" /><span className="font-semibold text-base">Choisir le pays</span>
        </button>
        <Link href="/history"><button className="rounded-full border border-[#00CC2C] px-3 py-1.5 text-xs font-semibold text-[#00CC2C]">Historique</button></Link>
      </header>
      <div className="mx-4 mt-4 flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50 p-4">
        <div><p className="text-xs text-gray-500">Montant à déposer</p><p className="text-xl font-bold text-[#00CC2C]">{Number(amount).toLocaleString()} FCFA</p></div>
        <button onClick={() => setStep("amount")} className="text-xs text-[#00CC2C] underline">Modifier</button>
      </div>
      <div className="p-4">
        <div className="rounded-2xl border-2 border-[#00CC2C] bg-green-50 p-4">
          <p className="mb-2 text-sm font-bold text-gray-900">Pays du paiement</p>
          <select value={depositCountry} onChange={e => setDepositCountry(e.target.value)} className="w-full appearance-none rounded-xl border border-gray-300 bg-white px-4 py-4 text-sm text-gray-700 outline-none">
            <option value="">Sélectionnez un pays</option>
            {activeDepositCountries.map(c => <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>)}
          </select>
          <p className="mt-2 text-xs text-gray-500">Seuls les pays activés par l’administration sont affichés.</p>
        </div>
        <button onClick={openRobotPay} disabled={!depositCountry} className="mt-5 w-full rounded-xl bg-[#00CC2C] py-3 font-semibold text-white disabled:opacity-50">Recharger maintenant</button>
      </div>
    </div>
  );

  // ── STEP 3: Manual deposit form ────────────────────────────────────────────
  if (step === "form" && selectedNumber) return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100">
        <button className="flex items-center gap-1 text-gray-800" onClick={() => setStep("select")}>
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">Confirmer le paiement</span>
        </button>
      </header>

      <div className="p-4 space-y-4 pb-10">
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4 flex items-center gap-3">
          {selectedNumber.logoUrl ? (
            <img src={selectedNumber.logoUrl} alt={selectedNumber.operatorName} className="w-10 h-10 rounded-lg object-contain" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center border border-orange-100">
              <Phone className="w-5 h-5 text-[#00CC2C]" />
            </div>
          )}
          <div className="flex-1">
            <p className="text-xs text-gray-500">{selectedNumber.paymentLink ? "Lien de paiement" : "Numéro destinataire"}</p>
            {selectedNumber.paymentLink ? (
              <a
                href={selectedNumber.paymentLink}
                target="_blank"
                rel="noreferrer"
                className="mt-1 flex items-center gap-1 text-sm font-bold text-[#00CC2C] underline"
              >
                <ExternalLink className="h-4 w-4" /> Ouvrir le lien de paiement
              </a>
            ) : (
              <p className="font-bold text-[#00CC2C] text-sm">{selectedNumber.operatorName} — {selectedNumber.phone}</p>
            )}
            <p className="text-xs text-gray-500">{selectedNumber.ownerName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Montant</p>
            <p className="font-bold text-gray-800">{Number(amount).toLocaleString()} {currency}</p>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Votre numéro payeur</p>
          <div className="border border-gray-300 rounded-md flex items-center overflow-hidden bg-white">
            <Phone className="w-4 h-4 text-gray-400 ml-4" />
            <input
              type="tel"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Numéro depuis lequel vous avez payé"
              className="flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"
            />
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Référence / ID transaction <span className="text-red-500">*</span></p>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Numéro de référence de la transaction"
            required
            className="w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white"
          />
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Message reçu après paiement <span className="text-gray-400 font-normal">(optionnel)</span></p>
          <textarea
            value={paymentMessage}
            onChange={(e) => setPaymentMessage(e.target.value)}
            placeholder="Collez ici le SMS ou message de confirmation reçu..."
            rows={3}
            className="w-full border border-gray-300 rounded-md px-4 py-3 text-sm text-gray-700 outline-none bg-white resize-none"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={depositMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-50"
          style={{ background: TON_GRADIENT }}
        >
          {depositMutation.isPending ? (
            <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Envoi en cours...</span>
          ) : (
            <span className="flex items-center justify-center gap-2"><Upload className="w-5 h-5" /> Soumettre ma demande</span>
          )}
        </button>
      </div>
    </div>
  );

  // ── WESTPAY: Confirm + redirect ────────────────────────────────────────────
  if (step === "westpay") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100">
        <button className="flex items-center gap-1 text-gray-800" onClick={() => setStep("select")}>
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">{westpayChannelName}</span>
        </button>
      </header>

      <div className="p-4 space-y-5 pb-10">
        {/* Amount recap */}
        <div className="mx-0 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Montant à déposer</p>
            <p className="text-xl font-bold text-[#00CC2C]">{Number(amount).toLocaleString()} {currency}</p>
          </div>
          <button onClick={() => setStep("amount")} className="text-xs text-[#00CC2C] underline">Modifier</button>
        </div>

        {/* Info card */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#00CC2C]" />
            <p className="font-semibold text-gray-900 text-sm">Comment ça marche ?</p>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            1. Cliquez <strong>Payer avec {westpayChannelName}</strong> — vous serez redirigé vers la page de paiement sécurisée.
          </p>
          <p className="text-xs text-gray-600 leading-relaxed">
            2. Entrez votre numéro Mobile Money et validez le paiement USSD depuis votre téléphone.
          </p>
          <p className="text-xs text-gray-600 leading-relaxed">
            3. Après paiement, vous serez automatiquement redirigé ici. Votre solde est crédité après confirmation.
          </p>
        </div>

        <button
          onClick={() => wpInitiateMutation.mutate()}
          disabled={wpInitiateMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40 flex items-center justify-center gap-2"
          style={{ background: TON_GRADIENT }}
        >
          {wpInitiateMutation.isPending ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Redirection en cours...</>
          ) : (
            <><ExternalLink className="w-5 h-5" /> Payer avec {westpayChannelName}</>
          )}
        </button>

        <p className="text-xs text-center text-gray-400">
          Paiement sécurisé via {westpayChannelName} — USSD Mobile Money
        </p>
      </div>
    </div>
  );

  // ── ASHTECHPAY: Select country + operator ─────────────────────────────────
  if (step === "ashtech-operator") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100">
        <button className="flex items-center gap-1 text-gray-800" onClick={() => setStep("select")}>
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">{ashtechChannelName}</span>
        </button>
        <Link href="/history"><button className="text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]">Historique</button></Link>
      </header>
      <div className="mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between">
        <div><p className="text-xs text-gray-500">Montant à déposer</p><p className="text-xl font-bold text-[#00CC2C]">{Number(amount).toLocaleString()} {currency}</p></div>
        <button onClick={() => setStep("amount")} className="text-xs text-[#00CC2C] underline">Modifier</button>
      </div>
      <div className="p-4 space-y-4 pb-10">
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Pays</p>
          {ashtechCountriesLoading ? <Loader2 className="w-6 h-6 animate-spin text-[#00CC2C] mx-auto" /> : ashtechCountriesFailed ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
              <p>Impossible de charger les pays et opérateurs AshtechPay.</p>
              <button type="button" onClick={() => void refetchAshtechCountries()} className="mt-2 font-semibold underline">
                Réessayer
              </button>
            </div>
          ) : availableAshtechCountries.length === 0 ? (
            <EmptyState size="compact" className="text-sm text-gray-400 text-center py-5">
              Aucun pays AshtechPay actif n’est disponible.
            </EmptyState>
          ) : (
            <select value={selectedAshtechCountryCode} onChange={(e) => { setAshtechCountry(e.target.value); setAshtechOperator(""); }}
              className="w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none">
              {availableAshtechCountries.map(c => <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>)}
            </select>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Numéro Mobile Money</p>
          <div className="border border-gray-300 rounded-md flex items-center overflow-hidden bg-white">
            <Phone className="w-4 h-4 text-gray-400 ml-4 flex-shrink-0" />
            <input type="tel" inputMode="numeric" value={ashtechPhone} onChange={(e) => setAshtechPhone(e.target.value)}
              placeholder="Votre numéro Mobile Money" className="flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent" />
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Opérateur Mobile Money</p>
          {ashtechCountriesFailed ? null : ashtechOperators.length === 0 ? <EmptyState size="compact" className="text-sm text-gray-400 text-center py-5">Aucun opérateur disponible pour ce pays</EmptyState> : (
            <div className="space-y-2">
              {ashtechOperators.map((operator, index) => {
                const name = typeof operator === "string" ? operator : (operator.name || operator.code || `Opérateur ${index + 1}`);
                return <button key={`${name}-${index}`} onClick={() => setAshtechOperator(name)}
                  className={`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 ${ashtechOperator === name ? "border-[#00CC2C] bg-green-50" : "border-gray-200 bg-white"}`}>
                  <span className="font-semibold text-gray-900 text-sm">{name}</span>
                  {ashtechOperator === name && <CheckCircle className="w-5 h-5 text-[#00CC2C]" />}
                </button>;
              })}
            </div>
          )}
        </div>
        <button onClick={() => ashtechCollectMutation.mutate(undefined)} disabled={!ashtechOperator || !ashtechPhone.trim() || ashtechCollectMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40" style={{ background: TON_GRADIENT }}>
          {ashtechCollectMutation.isPending ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Initiation en cours...</span> : "Initier le paiement"}
        </button>
      </div>
    </div>
  );

  // ── ASHTECHPAY: OTP screen ────────────────────────────────────────────────
  if (step === "ashtech-otp") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100">
        <button onClick={() => setStep("ashtech-operator")} className="flex items-center gap-1 text-gray-800"><ChevronLeft className="w-5 h-5" /><span className="font-semibold text-base">Code OTP</span></button>
      </header>
      <div className="p-4 space-y-5 pb-10">
        <div className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-4">
          <p className="font-bold text-gray-900 text-sm mb-2">Code à composer</p>
          {ashtechUssdCode && <p className="bg-white rounded-xl border border-orange-200 px-4 py-3 text-center font-mono font-black text-2xl text-[#00CC2C] tracking-widest">{ashtechUssdCode}</p>}
          <p className="text-sm text-gray-600 mt-3">
            {ashtechUssdCode
              ? "Composez ce code sur votre téléphone pour obtenir le code OTP, puis saisissez-le ci-dessous."
              : "Un code OTP vous a été envoyé. Saisissez-le ci-dessous."}
          </p>
        </div>
        <input type="text" inputMode="numeric" value={ashtechOtp} onChange={(e) => setAshtechOtp(e.target.value)} maxLength={8}
          placeholder="Code OTP reçu par SMS" className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]" />
        <button onClick={() => ashtechCollectMutation.mutate(ashtechOtp)} disabled={!ashtechOtp.trim() || ashtechCollectMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40" style={{ background: TON_GRADIENT }}>
          {ashtechCollectMutation.isPending ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Vérification...</span> : "Valider le code OTP"}
        </button>
      </div>
    </div>
  );

  // ── ASHTECHPAY: Wave redirect ─────────────────────────────────────────────
  if (step === "ashtech-redirect") return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100">
        <button onClick={() => setStep("ashtech-operator")} className="flex items-center gap-1 text-gray-800"><ChevronLeft className="w-5 h-5" /><span className="font-semibold text-base">Finaliser le paiement</span></button>
      </header>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center"><ExternalLink className="w-10 h-10 text-[#00CC2C]" /></div>
        <div><p className="font-bold text-gray-900 text-xl mb-2">Finaliser avec Wave</p><p className="text-sm text-gray-500">Ouvrez la page Wave pour confirmer votre dépôt de <strong>{Number(amount).toLocaleString()} {currency}</strong>.</p></div>
        <a href={ashtechWaveUrl} target="_blank" rel="noopener noreferrer" onClick={() => { setAshtechPolling(true); setStep("ashtech-waiting"); }}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2" style={{ background: TON_GRADIENT }}>
          <ExternalLink className="w-5 h-5" /> Ouvrir Wave
        </a>
      </div>
    </div>
  );

  // ── ASHTECHPAY: Waiting / polling ─────────────────────────────────────────
  if (step === "ashtech-waiting") return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100"><span className="font-semibold text-base text-gray-800">Paiement en cours</span></header>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center"><RefreshCw className="w-10 h-10 text-[#00CC2C] animate-spin" style={{ animationDuration: "2s" }} /></div>
        <div><p className="font-bold text-gray-900 text-xl">En attente de confirmation</p><p className="text-sm text-gray-500 mt-2">Validez le paiement sur votre téléphone. Cette page se met à jour automatiquement.</p></div>
        <div className="flex gap-3 w-full"><Link href="/history" className="flex-1"><button className="w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm">Voir l'historique</button></Link>
          <button onClick={() => { setStep("amount"); setAmount(""); setAshtechDepositId(null); setAshtechPolling(false); setAshtechStatus(""); }} className="flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm">Nouvelle recharge</button>
        </div>
      </div>
    </div>
  );

  // ── SENDAVAPAY: Select country + operator ──────────────────────────────────
  if (step === "sv-operator") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between px-4 py-4 bg-white border-b border-gray-100">
        <button className="flex items-center gap-1 text-gray-800" onClick={() => setStep("amount")}>
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">Top up</span>
        </button>
        <Link href="/history">
          <button className="text-xs text-[#00CC2C] font-semibold px-3 py-1.5 rounded-full border border-[#00CC2C]">Historique</button>
        </Link>
      </header>

      {/* Amount recap */}
      <div className="mx-4 mt-4 rounded-xl p-4 border border-orange-100 bg-orange-50 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Montant à déposer</p>
          <p className="text-xl font-bold text-[#00CC2C]">{Number(amount).toLocaleString()} {currency}</p>
        </div>
        <button onClick={() => setStep("amount")} className="text-xs text-[#00CC2C] underline">Modifier</button>
      </div>

      <div className="p-4 space-y-4 pb-10">
        {/* Country selector */}
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Pays</p>
          <select
            value={svCountry}
            onChange={(e) => { setSvCountry(e.target.value); setSvOperator(null); }}
            className="w-full border border-gray-300 rounded-md px-4 py-4 text-sm text-gray-700 outline-none bg-white appearance-none"
          >
            {activeDepositCountries.map((c: any) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Phone number */}
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Numéro Mobile Money</p>
          <div className="border border-gray-300 rounded-md flex items-center overflow-hidden bg-white">
            <Phone className="w-4 h-4 text-gray-400 ml-4 flex-shrink-0" />
            <input
              type="tel"
              inputMode="numeric"
              value={svPhone}
              onChange={(e) => setSvPhone(e.target.value)}
              placeholder="Numéro sur lequel envoyer la demande"
              className="flex-1 px-3 py-4 text-sm text-gray-700 outline-none bg-transparent"
            />
          </div>
        </div>

        {/* Operator selector */}
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Opérateur Mobile Money</p>
          {svOperatorsLoading ? (
            <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-[#00CC2C]" />
            </div>
          ) : svOperators.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <EmptyState size="compact" className="text-sm">Aucun opérateur disponible pour ce pays</EmptyState>
            </div>
          ) : (
            <div className="space-y-2">
              {svOperators.map((op) => {
                const icon = getOperatorIcon(op.name);
                return (
                  <button
                    key={op.id}
                    onClick={() => setSvOperator(op)}
                    className={`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 transition-all ${
                      svOperator?.id === op.id
                        ? "border-[#00CC2C] bg-green-50"
                        : "border-gray-200 bg-white hover:border-green-200"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {icon ? (
                        <img src={icon} alt={op.name} className="w-10 h-10 rounded-full object-cover border border-gray-100" />
                      ) : (
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                          svOperator?.id === op.id ? "bg-[#00CC2C] text-white" : "bg-gray-100 text-gray-600"
                        }`}>
                          {op.name.charAt(0)}
                        </div>
                      )}
                      <div className="text-left">
                        <p className="font-semibold text-gray-900 text-sm">{op.name}</p>
                        {op.requiresOtp && <p className="text-xs text-[#00CC2C]">Code OTP requis</p>}
                      </div>
                    </div>
                    {svOperator?.id === op.id && <CheckCircle className="w-5 h-5 text-[#00CC2C]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={() => svInitiateMutation.mutate()}
          disabled={!svOperator || svInitiateMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40"
            style={{ background: TON_GRADIENT }}
        >
          {svInitiateMutation.isPending ? (
            <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Initiation en cours...</span>
          ) : (
            <span className="flex items-center justify-center gap-2"><img src="/topup-icon.png" className="w-6 h-6 object-contain" alt="topup" /> Initier le paiement</span>
          )}
        </button>
      </div>
    </div>
  );

  // ── SENDAVAPAY: OTP screen ─────────────────────────────────────────────────
  if (step === "sv-otp") return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100">
        <button onClick={() => setStep("sv-operator")} className="flex items-center gap-1 text-gray-800">
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">Code OTP</span>
        </button>
      </header>

      <div className="p-4 space-y-5 pb-10">

        {/* Step 1 — Dial USSD code */}
        <div className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs">1</span>
            </div>
            <p className="font-bold text-gray-900 text-sm">Composez ce code sur votre téléphone</p>
          </div>
          {svUssdCode ? (
            <div className="bg-white rounded-xl border border-orange-200 px-4 py-3 text-center">
              <p className="font-mono font-black text-2xl text-[#00CC2C] tracking-widest">{svUssdCode}</p>
              <p className="text-xs text-gray-400 mt-1">Composez ce code USSD sur votre téléphone</p>
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              Composez le code USSD de votre opérateur (ex&nbsp;: <span className="font-mono font-bold text-[#00CC2C]">*144#</span>) sur votre téléphone pour recevoir le code OTP par SMS.
            </p>
          )}
        </div>

        {/* Step 2 — Enter OTP */}
        <div className="rounded-2xl border-2 border-orange-100 bg-orange-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-full bg-[#00CC2C] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs">2</span>
            </div>
            <p className="font-bold text-gray-900 text-sm">Entrez le code OTP reçu par SMS</p>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Après avoir composé le code, vous recevrez un SMS avec un code OTP. Saisissez-le ci-dessous pour confirmer le paiement de <strong>{Number(amount).toLocaleString()} {currency}</strong>.
          </p>
          <input
            type="text"
            inputMode="numeric"
            value={svOtp}
            onChange={(e) => setSvOtp(e.target.value)}
            placeholder="Code OTP reçu par SMS"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-center text-2xl tracking-widest font-black text-gray-800 outline-none bg-white focus:border-[#00CC2C]"
            maxLength={8}
          />
        </div>

        <button
          onClick={() => svOtpMutation.mutate()}
          disabled={!svOtp.trim() || svOtpMutation.isPending}
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg disabled:opacity-40"
          style={{ background: TON_GRADIENT }}
        >
          {svOtpMutation.isPending ? (
            <span className="flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Vérification...</span>
          ) : "Valider le code OTP"}
        </button>
      </div>
    </div>
  );

  // ── SENDAVAPAY: Redirect screen (Wave, etc.) ──────────────────────────────
  if (step === "sv-redirect") return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100">
        <button onClick={() => setStep("sv-operator")} className="flex items-center gap-1 text-gray-800">
          <ChevronLeft className="w-5 h-5" />
          <span className="font-semibold text-base">Finaliser le paiement</span>
        </button>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
          <ExternalLink className="w-10 h-10 text-[#00CC2C]" />
        </div>
        <div>
          <p className="font-bold text-gray-900 text-xl mb-2">Finaliser sur l'application</p>
          <p className="text-sm text-gray-500">
            Appuyez sur le bouton ci-dessous pour ouvrir la page de paiement de l'opérateur
            et confirmer votre dépôt de <strong>{Number(amount).toLocaleString()} {currency}</strong>.
          </p>
        </div>
        <a
          href={svRedirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-5 rounded-full text-white font-bold text-base shadow-lg flex items-center justify-center gap-2"
           style={{ background: TON_GRADIENT }}
          onClick={() => { setSvPolling(true); setStep("sv-waiting"); }}
        >
          <ExternalLink className="w-5 h-5" /> Ouvrir la page de paiement
        </a>
      </div>
    </div>
  );

  // ── SENDAVAPAY: Waiting / polling screen ────────────────────────────────────
  if (step === "sv-waiting") return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="flex items-center gap-2 px-4 py-4 bg-white border-b border-gray-100">
        <span className="font-semibold text-base text-gray-800">Paiement en cours</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
        {svStatus === "approved" ? (
          <>
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-xl">Paiement confirmé !</p>
              <p className="text-sm text-gray-500 mt-1">Votre solde a été crédité de <strong>{Number(amount).toLocaleString()} {currency}</strong></p>
            </div>
          </>
        ) : svStatus === "rejected" ? (
          <>
            <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center">
              <RefreshCw className="w-10 h-10 text-red-400" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-xl">Paiement échoué</p>
              <p className="text-sm text-gray-500 mt-1">Le paiement a été refusé ou annulé.</p>
            </div>
            <div className="flex gap-3 w-full">
              {svPaymentToken && (
                <button
                  onClick={() => svRetryMutation.mutate()}
                  disabled={svRetryMutation.isPending}
                  className="flex-1 py-3 rounded-full text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                   style={{ background: TON_GRADIENT }}
                >
                  {svRetryMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Réessayer
                </button>
              )}
              <button
                onClick={() => { setStep("amount"); setAmount(""); setSvOperator(null); setSvDepositId(null); setSvPaymentToken(""); setSvPolling(false); setSvStatus(""); }}
                className="flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm"
              >
                Nouvelle recharge
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
              <RefreshCw className="w-10 h-10 text-[#00CC2C] animate-spin" style={{ animationDuration: "2s" }} />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-xl">En attente de confirmation</p>
              <p className="text-sm text-gray-500 mt-2">
                Une demande de paiement de <strong>{Number(amount).toLocaleString()} {currency}</strong> a été envoyée sur votre téléphone.<br />
                Acceptez-la sur votre téléphone. Cette page se met à jour automatiquement.
              </p>
            </div>
            <div className="flex gap-3 w-full">
              <Link href="/history" className="flex-1">
                <button className="w-full py-3 rounded-full border border-[#00CC2C] text-[#00CC2C] font-semibold text-sm">
                  Voir l'historique
                </button>
              </Link>
              <button
                onClick={() => { setStep("amount"); setAmount(""); setSvOperator(null); setSvDepositId(null); setSvPaymentToken(""); setSvPolling(false); setSvStatus(""); }}
                className="flex-1 py-3 rounded-full bg-gray-100 text-gray-600 font-semibold text-sm"
              >
                Nouvelle recharge
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return null;
}

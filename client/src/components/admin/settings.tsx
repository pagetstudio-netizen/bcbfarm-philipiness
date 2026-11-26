import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import EmptyState from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Save, Link, Clock, Users, Zap, CalendarDays, Coins } from "lucide-react";
import AdminAuditLog from "./audit-log";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getWeeklyTeamBonusWeekday, type WeeklyTeamBonusDay } from "@shared/weekly-team-bonus";
import {
  DEFAULT_HOME_POPUP_BUTTON_LABEL,
  DEFAULT_HOME_POPUP_IMAGE_PATH,
} from "@shared/home-popup-content";

const NETWORKS = [
  { value: "telegram", label: "Telegram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
];
const INPAY_COUNTRIES = [
  { code: "SN", name: "Sénégal" },
  { code: "ML", name: "Mali" },
  { code: "CI", name: "Côte d'Ivoire" },
  { code: "BF", name: "Burkina Faso" },
  { code: "TG", name: "Togo" },
  { code: "BJ", name: "Bénin" },
  { code: "GH", name: "Ghana" },
  { code: "CM", name: "Cameroun" },
  { code: "CG", name: "Congo" },
  { code: "KE", name: "Kenya" },
  { code: "TZ", name: "Tanzanie" },
  { code: "UG", name: "Ouganda" },
  { code: "ZA", name: "Afrique du Sud" },
] as const;
const DRIMPAY_COUNTRIES = [
  { code: "TG", name: "Togo" },
  { code: "BJ", name: "Bénin" },
  { code: "BF", name: "Burkina Faso" },
  { code: "ML", name: "Mali" },
  { code: "SN", name: "Sénégal" },
  { code: "CI", name: "Côte d'Ivoire" },
  { code: "CM", name: "Cameroun" },
] as const;
const DEPOSIT_BONUS_DAYS = [
  { value: "monday", label: "Lundi" },
  { value: "tuesday", label: "Mardi" },
  { value: "wednesday", label: "Mercredi" },
  { value: "thursday", label: "Jeudi" },
  { value: "friday", label: "Vendredi" },
  { value: "saturday", label: "Samedi" },
  { value: "sunday", label: "Dimanche" },
] as const;

const MAX_HOME_POPUP_IMAGE_BYTES = 2 * 1024 * 1024;

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Impossible de lire cette image."));
    };
    reader.onerror = () => reject(new Error("Impossible de lire cette image."));
    reader.readAsDataURL(file);
  });
}

const settingsSchema = z.object({
  supportLink: z.string().min(5, "Lien requis"),
  supportType: z.string().min(1, "Réseau requis"),
  supportLabel: z.string().min(1, "Label requis"),
  support2Link: z.string().min(5, "Lien requis"),
  support2Type: z.string().min(1, "Réseau requis"),
  support2Label: z.string().min(1, "Label requis"),
  channelLink: z.string().min(5, "Lien requis"),
  channelType: z.string().min(1, "Réseau requis"),
  channelLabel: z.string().min(1, "Label requis"),
  groupLink: z.string().min(5, "Lien requis"),
  groupType: z.string().min(1, "Réseau requis"),
  groupLabel: z.string().min(1, "Label requis"),
  popupButtonLabel: z.string().min(1, "Label requis"),
  popupMessage: z.string().max(3000, "Le texte ne peut pas dépasser 3 000 caractères."),
  popupImage: z.string().max(3_000_000, "L’image est trop volumineuse."),
  supportEnabled: z.boolean(),
  support2Enabled: z.boolean(),
  channelEnabled: z.boolean(),
  groupEnabled: z.boolean(),
  signupBonus: z.string().min(1, "Bonus requis"),
  minDeposit: z.string().min(1, "Montant requis"),
  minWithdrawal: z.string().min(1, "Montant requis"),
  withdrawalFees: z.string().min(1, "Frais requis"),
  maxWithdrawalsPerDay: z.string().min(1, "Requis"),
  withdrawalStartHour: z.string().min(1, "Heure requise"),
  withdrawalEndHour: z.string().min(1, "Heure requise"),
  disableSundayWithdrawals: z.boolean(),
  disableAllWithdrawals: z.boolean(),
  withdrawalBlockReason: z.string().max(300, "Le motif ne peut pas dépasser 300 caractères."),
  level1Commission: z.string().min(1, "Commission requise"),
  level2Commission: z.string().min(1, "Commission requise"),
  level3Commission: z.string().min(1, "Commission requise"),
  depositBonusEnabled: z.boolean(),
  depositBonusDay: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]),
  depositBonusPercent: z.string().refine((value) => {
    const percent = Number(value);
    return Number.isFinite(percent) && percent >= 0.01 && percent <= 100;
  }, "Choisissez un pourcentage compris entre 0,01 % et 100 %"),
  teamBonusDay: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]),
  teamBonusPercent: z.string().refine((value) => {
    const percent = Number(value);
    return Number.isFinite(percent) && percent >= 0.01 && percent <= 100;
  }, "Choisissez un pourcentage compris entre 0,01 % et 100 %"),
  sendavapayEnabled: z.boolean(),
  sendavapayChannelName: z.string().min(1, "Nom requis"),
  sendavapayWebhookSecret: z.string(),
  westpayEnabled: z.boolean(),
  westpayChannelName: z.string().min(1, "Nom requis"),
  westpayCountries: z.string(),
  westpayWebhookSecret: z.string(),
  ppayprosPayinEnabled: z.boolean(),
  ppayprosPayinCountries: z.string(),
  ppayprosPayinCiConfirmed: z.boolean(),
  ppayprosPayoutEnabled: z.boolean(),
  ppayprosPayoutTgConfirmed: z.boolean(),
  ppayprosPayoutCiConfirmed: z.boolean(),
  ashtechEnabled: z.boolean(),
  ashtechChannelName: z.string().min(1, "Nom requis"),
  ashtechCountries: z.string(),
  drimpayPayinEnabled: z.boolean(),
  drimpayPayoutEnabled: z.boolean(),
  drimpayPayinCountries: z.string(),
  drimpayPayoutCountries: z.string(),
  clapayPayinEnabled: z.boolean(),
  clapayPayinCountries: z.string(),
  clapayPayoutEnabled: z.boolean(),
  clapayPayoutCountries: z.string(),
  inpayEnabled: z.boolean(),
  inpayChannelName: z.string().min(1, "Nom requis"),
  inpayCountries: z.string(),
  inpayMerchantId_SN: z.string(),
  inpayMerchantId_ML: z.string(),
  inpayMerchantId_CI: z.string(),
  inpayMerchantId_BF: z.string(),
  inpayMerchantId_TG: z.string(),
  inpayMerchantId_BJ: z.string(),
  inpayMerchantId_GH: z.string(),
  inpayMerchantId_CM: z.string(),
  inpayMerchantId_CG: z.string(),
  inpayMerchantId_KE: z.string(),
  inpayMerchantId_TZ: z.string(),
  inpayMerchantId_UG: z.string(),
  inpayMerchantId_ZA: z.string(),
}).superRefine((values, context) => {
  if (values.disableAllWithdrawals && !values.withdrawalBlockReason.trim()) {
    context.addIssue({
      code: "custom",
      path: ["withdrawalBlockReason"],
      message: "Saisissez le motif qui sera affiché aux utilisateurs.",
    });
  }
});

type SettingsForm = z.infer<typeof settingsSchema>;

interface AdminSettingsProps {
  isSuperAdmin: boolean;
}

interface TeamBonusPreview {
  periodStart: string;
  periodEnd: string;
  day: WeeklyTeamBonusDay;
  percent: number;
  recipientCount: number;
  totalInvestment: number;
  totalBonus: number;
  snapshotHash: string;
  recipients: Array<{
    userId: number;
    fullName: string;
    investmentAmount: number;
    bonusAmount: number;
  }>;
}

export default function AdminSettings({ isSuperAdmin }: AdminSettingsProps) {
  const { toast } = useToast();
  const [teamBonusPreview, setTeamBonusPreview] = useState<TeamBonusPreview | null>(null);

  const { data: settings, isLoading } = useQuery<Record<string, string>>({
    queryKey: ["/api/admin/settings"],
  });

  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      supportLink: "https://t.me/sybotx",
      supportType: "telegram",
      supportLabel: "Service client",
      support2Link: "https://t.me/sybotx",
      support2Type: "telegram",
      support2Label: "Service client 2",
      channelLink: "https://t.me/sybotx",
      channelType: "telegram",
      channelLabel: "Chaîne officielle",
      groupLink: "https://t.me/sybotx",
      groupType: "telegram",
      groupLabel: "Groupe de discussion",
      popupButtonLabel: DEFAULT_HOME_POPUP_BUTTON_LABEL,
      popupMessage: "",
      popupImage: DEFAULT_HOME_POPUP_IMAGE_PATH,
      supportEnabled: true,
      support2Enabled: true,
      channelEnabled: true,
      groupEnabled: true,
      signupBonus: "500",
      minDeposit: "4000",
      minWithdrawal: "1500",
      withdrawalFees: "18",
      maxWithdrawalsPerDay: "1",
      withdrawalStartHour: "9",
      withdrawalEndHour: "17",
      disableSundayWithdrawals: false,
      disableAllWithdrawals: false,
      withdrawalBlockReason: "",
      level1Commission: "15",
      level2Commission: "2",
      level3Commission: "1",
      depositBonusEnabled: false,
      depositBonusDay: "monday",
      depositBonusPercent: "5",
      teamBonusDay: "tuesday",
      teamBonusPercent: "5",
      sendavapayEnabled: false,
      sendavapayChannelName: "SendavaPay",
      sendavapayWebhookSecret: "",
      westpayEnabled: false,
      westpayChannelName: "WestPay",
      westpayCountries: "",
      westpayWebhookSecret: "",
      ppayprosPayinEnabled: false,
      ppayprosPayinCountries: "BJ",
      ppayprosPayinCiConfirmed: false,
      ppayprosPayoutEnabled: false,
      ppayprosPayoutTgConfirmed: false,
      ppayprosPayoutCiConfirmed: false,
      ashtechEnabled: true,
      ashtechChannelName: "AshtechPay",
      ashtechCountries: "BF,TG,CM,BJ",
      drimpayPayinEnabled: false,
      drimpayPayoutEnabled: false,
      drimpayPayinCountries: "",
      drimpayPayoutCountries: "",
      clapayPayinEnabled: false,
      clapayPayinCountries: "",
      clapayPayoutEnabled: false,
      clapayPayoutCountries: "",
      inpayEnabled: false,
      inpayChannelName: "InPay",
      inpayCountries: "",
      ...Object.fromEntries(INPAY_COUNTRIES.map(({ code }) => [`inpayMerchantId_${code}`, ""])),
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        supportLink: settings.supportLink || "https://t.me/sybotx",
        supportType: settings.supportType || "telegram",
        supportLabel: settings.supportLabel || "Service client",
        support2Link: settings.support2Link || "https://t.me/sybotx",
        support2Type: settings.support2Type || "telegram",
        support2Label: settings.support2Label || "Service client 2",
        channelLink: settings.channelLink || "https://t.me/sybotx",
        channelType: settings.channelType || "telegram",
        channelLabel: settings.channelLabel || "Chaîne officielle",
        groupLink: settings.groupLink || "https://t.me/sybotx",
        groupType: settings.groupType || "telegram",
        groupLabel: settings.groupLabel || "Groupe de discussion",
        popupButtonLabel: settings.popupButtonLabel || DEFAULT_HOME_POPUP_BUTTON_LABEL,
        popupMessage: settings.popupMessage || "",
        popupImage: settings.popupImage ?? DEFAULT_HOME_POPUP_IMAGE_PATH,
        supportEnabled: settings.supportEnabled !== "false",
        support2Enabled: settings.support2Enabled !== "false",
        channelEnabled: settings.channelEnabled !== "false",
        groupEnabled: settings.groupEnabled !== "false",
        signupBonus: settings.signupBonus || "500",
        minDeposit: settings.minDeposit || "4000",
        minWithdrawal: settings.minWithdrawal || "1500",
        withdrawalFees: settings.withdrawalFees || "18",
        maxWithdrawalsPerDay: settings.maxWithdrawalsPerDay || "1",
        withdrawalStartHour: settings.withdrawalStartHour || "9",
        withdrawalEndHour: settings.withdrawalEndHour || "17",
        disableSundayWithdrawals: settings.disableSundayWithdrawals === "true",
        disableAllWithdrawals: settings.disableAllWithdrawals === "true",
        withdrawalBlockReason: settings.withdrawalBlockReason || "",
        level1Commission: settings.level1Commission || "15",
        level2Commission: settings.level2Commission || "2",
        level3Commission: settings.level3Commission || "1",
        depositBonusEnabled: settings.depositBonusEnabled === "true",
        depositBonusDay: (settings.depositBonusDay || "monday") as SettingsForm["depositBonusDay"],
        depositBonusPercent: settings.depositBonusPercent || "5",
        teamBonusDay: (settings.teamBonusDay || "tuesday") as SettingsForm["teamBonusDay"],
        teamBonusPercent: settings.teamBonusPercent || "5",
        westpayEnabled: settings.westpayEnabled === "true",
        westpayChannelName: settings.westpayChannelName || "WestPay",
        westpayCountries: settings.westpayCountries || "",
        westpayWebhookSecret: settings.westpayWebhookSecret || "",
        ppayprosPayinEnabled: settings.ppayprosPayinEnabled === "true",
        ppayprosPayinCountries: settings.ppayprosPayinCountries ?? "BJ",
        ppayprosPayinCiConfirmed: settings.ppayprosPayinCiConfirmed === "true",
        ppayprosPayoutEnabled: settings.ppayprosPayoutEnabled === "true",
        ppayprosPayoutTgConfirmed: settings.ppayprosPayoutTgConfirmed === "true",
        ppayprosPayoutCiConfirmed: settings.ppayprosPayoutCiConfirmed === "true",
        sendavapayEnabled: settings.sendavapayEnabled === "true",
        sendavapayChannelName: settings.sendavapayChannelName || "SendavaPay",
        sendavapayWebhookSecret: settings.sendavapayWebhookSecret || "",
        ashtechEnabled: settings.ashtechEnabled === "true",
        ashtechChannelName: settings.ashtechChannelName || "AshtechPay",
        ashtechCountries: settings.ashtechCountries || "",
        drimpayPayinEnabled: settings.drimpayPayinEnabled === "true",
        drimpayPayoutEnabled: settings.drimpayPayoutEnabled === "true",
        drimpayPayinCountries: settings.drimpayPayinCountries || "",
        drimpayPayoutCountries: settings.drimpayPayoutCountries || "",
        clapayPayinEnabled: settings.clapayPayinEnabled === "true",
        clapayPayinCountries: settings.clapayPayinCountries || "",
        clapayPayoutEnabled: settings.clapayPayoutEnabled === "true",
        clapayPayoutCountries: settings.clapayPayoutCountries || "",
        inpayEnabled: settings.inpayEnabled === "true",
        inpayChannelName: settings.inpayChannelName || "InPay",
        inpayCountries: settings.inpayCountries || "",
        ...Object.fromEntries(INPAY_COUNTRIES.map(({ code }) => [
          `inpayMerchantId_${code}`,
          settings[`inpayMerchantId_${code}`] || "",
        ])),
      });
    }
  }, [settings, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: SettingsForm) => {
      const serialized: Record<string, unknown> = {
        ...data,
        supportEnabled: String(data.supportEnabled),
        support2Enabled: String(data.support2Enabled),
        channelEnabled: String(data.channelEnabled),
        groupEnabled: String(data.groupEnabled),
        disableSundayWithdrawals: String(data.disableSundayWithdrawals),
        disableAllWithdrawals: String(data.disableAllWithdrawals),
        depositBonusEnabled: String(data.depositBonusEnabled),
        sendavapayEnabled: String(data.sendavapayEnabled),
        westpayEnabled: String(data.westpayEnabled),
        ppayprosPayinEnabled: String(data.ppayprosPayinEnabled),
        ppayprosPayinCountries: data.ppayprosPayinCountries,
        ppayprosPayinCiConfirmed: String(data.ppayprosPayinCiConfirmed),
        ppayprosPayoutEnabled: String(data.ppayprosPayoutEnabled),
        ppayprosPayoutTgConfirmed: String(data.ppayprosPayoutTgConfirmed),
        ppayprosPayoutCiConfirmed: String(data.ppayprosPayoutCiConfirmed),
        ashtechEnabled: String(data.ashtechEnabled),
        drimpayPayinEnabled: String(data.drimpayPayinEnabled),
        drimpayPayoutEnabled: String(data.drimpayPayoutEnabled),
        clapayPayinEnabled: String(data.clapayPayinEnabled),
        clapayPayoutEnabled: String(data.clapayPayoutEnabled),
        inpayEnabled: String(data.inpayEnabled),
      };
      if (!isSuperAdmin) {
        delete serialized.disableAllWithdrawals;
        delete serialized.withdrawalBlockReason;
        delete serialized.popupMessage;
        delete serialized.popupImage;
        delete serialized.depositBonusEnabled;
        delete serialized.depositBonusDay;
        delete serialized.depositBonusPercent;
        delete serialized.teamBonusDay;
        delete serialized.teamBonusPercent;
      }
      const response = await apiRequest("POST", "/api/admin/settings", serialized);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Erreur");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/withdrawal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/links"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/home-popup"] });
      toast({ title: "Paramètres enregistrés !" });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const previewTeamBonusMutation = useMutation({
    mutationFn: async ({ day, percent }: { day: WeeklyTeamBonusDay; percent: string }) => {
      const saveResponse = await apiRequest("POST", "/api/admin/settings", {
        teamBonusDay: day,
        teamBonusPercent: percent,
      });
      if (!saveResponse.ok) {
        const result = await saveResponse.json();
        throw new Error(result.message || "Impossible d’enregistrer les paramètres du bonus.");
      }
      const response = await apiRequest("POST", "/api/admin/team-bonus/preview", {});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Impossible de préparer l’aperçu du bonus.");
      return result as TeamBonusPreview;
    },
    onSuccess: (preview) => {
      setTeamBonusPreview(preview);
    },
    onError: (error: Error) => {
      toast({ title: "Aperçu impossible", description: error.message, variant: "destructive" });
    },
  });

  const confirmTeamBonusMutation = useMutation({
    mutationFn: async (preview: TeamBonusPreview) => {
      const response = await apiRequest("POST", "/api/admin/team-bonus/confirm", {
        periodStart: preview.periodStart,
        periodEnd: preview.periodEnd,
        snapshotHash: preview.snapshotHash,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Le versement du bonus a échoué.");
      return result as { recipientCount: number; totalBonus: number };
    },
    onSuccess: (result) => {
      setTeamBonusPreview(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Bonus versé",
        description: `${result.recipientCount} parrain(s) crédité(s) de ${Number(result.totalBonus).toLocaleString("fr-FR")} FCFA au total.`,
      });
    },
    onError: (error: Error) => {
      setTeamBonusPreview(null);
      toast({ title: "Versement impossible", description: error.message, variant: "destructive" });
    },
  });

  const previewTeamBonus = async () => {
    const valid = await form.trigger(["teamBonusDay", "teamBonusPercent"]);
    if (!valid) return;
    previewTeamBonusMutation.mutate({
      day: form.getValues("teamBonusDay"),
      percent: form.getValues("teamBonusPercent"),
    });
  };

  const currentTeamBonusDay = getWeeklyTeamBonusWeekday(new Date());
  const getTeamBonusDayLabel = (day: WeeklyTeamBonusDay) =>
    DEPOSIT_BONUS_DAYS.find(({ value }) => value === day)?.label || day;
  const formatBonusMoney = (amount: number) => `${Number(amount).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} FCFA`;
  const formatBonusDate = (date: string) => new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Ndjamena",
  }).format(new Date(date));

  const [inpayBalances, setInpayBalances] = useState<Record<string, string>>({});
  const [drimpayBalances, setDrimpayBalances] = useState<Record<string, string>>({});
  const [clapayBalances, setClapayBalances] = useState<Record<string, string>>({});
  const clapayBalanceCountries = Array.from(new Set([
    ...form.watch("clapayPayinCountries").split(","),
    ...form.watch("clapayPayoutCountries").split(","),
  ].map((code) => code.trim().toUpperCase()).filter((code) => /^[A-Z]{2}$/.test(code))));
  const drimpayBalanceMutation = useMutation({
    mutationFn: async (country: string) => {
      const response = await apiRequest("GET", `/api/admin/drimpay/balance/${country}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Solde DrimPay indisponible");
      return { country, balance: String(data.balance), currency: String(data.currency || "") };
    },
    onSuccess: ({ country, balance, currency }) => {
      setDrimpayBalances((current) => ({ ...current, [country]: `${balance} ${currency}`.trim() }));
    },
    onError: (error: any) => {
      toast({ title: "Erreur DrimPay", description: error.message, variant: "destructive" });
    },
  });
  const inpayBalanceMutation = useMutation({
    mutationFn: async (country: string) => {
      const response = await apiRequest("GET", `/api/admin/inpay/balance/${country}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Solde InPay indisponible");
      return { country, balance: data.balance as string };
    },
    onSuccess: ({ country, balance }) => {
      setInpayBalances((current) => ({ ...current, [country]: balance }));
    },
    onError: (error: any) => {
      toast({ title: "Erreur InPay", description: error.message, variant: "destructive" });
    },
  });
  const clapayBalanceMutation = useMutation({
    mutationFn: async (country: string) => {
      const response = await apiRequest("GET", `/api/admin/clapay/balance/${country}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Solde Clapay indisponible");
      return { country, balance: String(data.balance), currency: String(data.currency || "") };
    },
    onSuccess: ({ country, balance, currency }) => {
      setClapayBalances((current) => ({ ...current, [country]: `${balance} ${currency}`.trim() }));
    },
    onError: (error: any) => {
      toast({ title: "Erreur Clapay", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return <Skeleton className="h-96" />;
  }

  return (
    <Tabs defaultValue="settings" className="space-y-4">
      <TabsList className="grid w-full max-w-lg grid-cols-2">
        <TabsTrigger value="settings" data-testid="tab-admin-settings">Paramètres</TabsTrigger>
        {isSuperAdmin && (
          <TabsTrigger value="audit-log" data-testid="tab-admin-audit-log">Journal des actions</TabsTrigger>
        )}
      </TabsList>
      <TabsContent value="settings" className="space-y-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => updateMutation.mutate(data))} className="space-y-4">

        {/* ── Liens & Réseaux sociaux ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Link className="w-5 h-5 text-primary" />
              Liens & Réseaux sociaux
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Support 1 */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lien 1 — Service client</p>
                <FormField control={form.control} name="supportEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="supportLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Libellé affiché</FormLabel>
                    <FormControl><Input {...field} placeholder="Service client" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="supportType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Réseau social</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Réseau..." /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {NETWORKS.map(n => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="supportLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lien URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Support 2 */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lien 2 — Service client</p>
                <FormField control={form.control} name="support2Enabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="support2Label" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Libellé affiché</FormLabel>
                    <FormControl><Input {...field} placeholder="Service client 2" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="support2Type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Réseau social</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Réseau..." /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {NETWORKS.map(n => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="support2Link" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lien URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Channel */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lien 3 — Chaîne officielle</p>
                <FormField control={form.control} name="channelEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="channelLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Libellé affiché</FormLabel>
                    <FormControl><Input {...field} placeholder="Chaîne officielle" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="channelType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Réseau social</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Réseau..." /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {NETWORKS.map(n => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="channelLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lien URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Group */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lien 4 — Groupe de discussion</p>
                <FormField control={form.control} name="groupEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="groupLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Libellé affiché</FormLabel>
                    <FormControl><Input {...field} placeholder="Groupe de discussion" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="groupType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Réseau social</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Réseau..." /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {NETWORKS.map(n => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="groupLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lien URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Home welcome popup content; separate from its WhatsApp action */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Contenu du popup d’accueil</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  L’image facultative s’affiche au-dessus du texte et peut être remplacée ou supprimée. Ces réglages ne changent ni le bouton WhatsApp ni son lien.
                </p>
                <FormField control={form.control} name="popupMessage" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Texte personnalisé</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={3000}
                        rows={5}
                        placeholder="Laissez vide pour rétablir le texte par défaut du popup."
                      />
                    </FormControl>
                    <FormDescription>
                      {field.value.length}/3 000 caractères. Effacez le champ pour rétablir le texte par défaut.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="popupImage" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image du popup (facultative)</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={async (event) => {
                          const input = event.currentTarget;
                          const file = input.files?.[0];
                          if (!file) return;
                          if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
                            input.value = "";
                            toast({ title: "Format non pris en charge", description: "Choisissez une image PNG, JPEG ou WebP.", variant: "destructive" });
                            return;
                          }
                          if (file.size > MAX_HOME_POPUP_IMAGE_BYTES) {
                            input.value = "";
                            toast({ title: "Image trop volumineuse", description: "La taille maximale est de 2 Mo.", variant: "destructive" });
                            return;
                          }
                          try {
                            field.onChange(await readImageAsDataUrl(file));
                          } catch (error) {
                            input.value = "";
                            toast({
                              title: "Import impossible",
                              description: error instanceof Error ? error.message : "Impossible de lire cette image.",
                              variant: "destructive",
                            });
                          }
                        }}
                      />
                    </FormControl>
                    <FormDescription>Formats PNG, JPEG ou WebP, jusqu’à 2 Mo. Supprimez l’image pour afficher le popup sans photo.</FormDescription>
                    {field.value && (
                      <div className="space-y-2 rounded-lg border p-3">
                        <img
                          src={field.value}
                          alt="Aperçu de l’image du popup"
                          className="max-h-56 max-w-full rounded object-contain"
                        />
                        <Button type="button" size="sm" variant="outline" onClick={() => field.onChange("")}>
                          Supprimer l’image
                        </Button>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      form.setValue("popupMessage", "", { shouldDirty: true, shouldValidate: true });
                      form.setValue("popupImage", DEFAULT_HOME_POPUP_IMAGE_PATH, { shouldDirty: true, shouldValidate: true });
                      toast({
                        title: "Contenu par défaut rétabli",
                        description: "Le bouton WhatsApp et son lien n’ont pas été modifiés.",
                      });
                    }}
                  >
                    Rétablir le contenu par défaut
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Popup dashboard button */}
            <div className="border border-red-500 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                <p className="text-sm font-semibold text-red-600">Bouton du popup sur le tableau de bord</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Ce bouton apparaît dans la fenêtre d'avertissement qui s'ouvre automatiquement sur l'accueil.
              </p>
              <FormField control={form.control} name="popupButtonLabel" render={({ field }) => (
                <FormItem>
                  <FormLabel>Texte du bouton <span className="text-red-500">(popup dashboard)</span></FormLabel>
                  <FormControl><Input {...field} placeholder={`Ex: ${DEFAULT_HOME_POPUP_BUTTON_LABEL}`} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="groupLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lien du bouton <span className="text-red-500">(popup dashboard)</span></FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormDescription>Ce lien est aussi utilisé dans le popup de bienvenue du tableau de bord.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

          </CardContent>
        </Card>

        {/* ── Retraits & Bonus ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Retraits & Bonus
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField control={form.control} name="signupBonus" render={({ field }) => (
              <FormItem>
                <FormLabel>Bonus d'inscription (FCFA)</FormLabel>
                <FormControl><Input {...field} type="number" min="0" /></FormControl>
                <FormDescription>Montant offert à chaque nouvel utilisateur à l'inscription.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="minDeposit" render={({ field }) => (
                <FormItem>
                  <FormLabel>Dépôt minimum (FCFA)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="minWithdrawal" render={({ field }) => (
                <FormItem>
                  <FormLabel>Retrait minimum (FCFA)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="withdrawalFees" render={({ field }) => (
                <FormItem>
                  <FormLabel>Frais de retrait (%)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="100" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="maxWithdrawalsPerDay" render={({ field }) => (
                <FormItem>
                  <FormLabel>Max retraits / jour</FormLabel>
                  <FormControl><Input {...field} type="number" min="1" max="10" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="withdrawalStartHour" render={({ field }) => (
                <FormItem>
                  <FormLabel>Heure début retraits</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="23" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="withdrawalEndHour" render={({ field }) => (
                <FormItem>
                  <FormLabel>Heure fin retraits</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="23" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="disableSundayWithdrawals" render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-xl border p-3">
                <div className="space-y-1">
                  <FormLabel>Désactiver les retraits le dimanche</FormLabel>
                  <FormDescription>
                    Si activé, les demandes du dimanche sont bloquées et les utilisateurs voient un message sur le traitement bancaire.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )} />
            {isSuperAdmin && (
              <div className="space-y-3 rounded-xl border border-destructive/30 p-3">
                <FormField control={form.control} name="disableAllWithdrawals" render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <FormLabel>Suspendre tous les retraits</FormLabel>
                      <FormDescription>
                        La page reste accessible. Le motif ci-dessous s’affiche lorsque l’utilisateur demande un retrait.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="withdrawalBlockReason" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Motif affiché aux utilisateurs</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={300}
                        rows={3}
                        placeholder="Ex. Les retraits sont temporairement suspendus pour l’anniversaire de la plateforme."
                      />
                    </FormControl>
                    <FormDescription>{field.value.length}/300 caractères</FormDescription>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            )}
          </CardContent>
        </Card>

        {isSuperAdmin && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                Bonus de recharge
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="depositBonusEnabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-xl border p-3">
                  <div className="space-y-1">
                    <FormLabel>Activer le bonus de recharge</FormLabel>
                    <FormDescription>
                      Le bonus est crédité après validation du dépôt, une seule fois.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="depositBonusDay" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jour de la semaine</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Choisir un jour" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DEPOSIT_BONUS_DAYS.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="depositBonusPercent" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pourcentage du bonus</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input {...field} type="number" min="0.01" max="100" step="0.01" />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <p className="text-xs text-muted-foreground">
                Le jour est déterminé selon la date du dépôt et l’heure locale du pays associé au compte.
                Le bonus est calculé sur le montant du dépôt validé.
              </p>
            </CardContent>
          </Card>
        )}

        {isSuperAdmin && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-5 h-5 text-primary" />
                Bonus hebdomadaire d’équipe
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="teamBonusDay" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jour autorisé pour le versement</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Choisir un jour" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DEPOSIT_BONUS_DAYS.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="teamBonusPercent" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pourcentage du bonus d’équipe</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input {...field} type="number" min="0.01" max="100" step="0.01" />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="rounded-xl border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
                <p>Le super administrateur consulte l’aperçu n’importe quel jour et déclenche lui-même le versement depuis ce panneau.</p>
                <p>Le crédit est possible uniquement le jour choisi, selon l’heure du Tchad. Il porte sur les achats payés de tous les produits des filleuls directs, depuis le versement précédent.</p>
                <p>Avant le premier versement, l’aperçu porte sur les 7 jours précédents. Ensuite, chaque période reprend à la date du versement précédent. Une période confirmée ne peut pas être payée deux fois.</p>
              </div>
              <Button
                type="button"
                onClick={previewTeamBonus}
                disabled={previewTeamBonusMutation.isPending || confirmTeamBonusMutation.isPending}
                className="w-full sm:w-auto"
              >
                {previewTeamBonusMutation.isPending
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Calcul de l’aperçu…</>
                  : "Voir l’aperçu du versement"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ── Commissions ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Commissions de parrainage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <FormField control={form.control} name="level1Commission" render={({ field }) => (
                <FormItem>
                  <FormLabel>Niveau 1 (%)</FormLabel>
                  <FormControl><Input {...field} type="number" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="level2Commission" render={({ field }) => (
                <FormItem>
                  <FormLabel>Niveau 2 (%)</FormLabel>
                  <FormControl><Input {...field} type="number" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="level3Commission" render={({ field }) => (
                <FormItem>
                  <FormLabel>Niveau 3 (%)</FormLabel>
                  <FormControl><Input {...field} type="number" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
          </CardContent>
        </Card>

        {/* ── WestPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-500" />
              WestPay — Page de paiement hébergée
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer WestPay</p>
                <p className="text-xs text-gray-500">Affiche l'option de paiement WestPay (Mobile Money par redirection)</p>
              </div>
              <FormField control={form.control} name="westpayEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="westpayChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom du canal affiché</FormLabel>
                <FormControl><Input {...field} placeholder="WestPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="westpayCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays activés (codes séparés par virgule)</FormLabel>
                <FormControl><Input {...field} placeholder="TG,CM,BJ,BF,SN,CI — vide = tous les pays" /></FormControl>
                <FormDescription className="text-xs">Laissez vide pour afficher WestPay dans tous les pays. Chaque pays peut avoir sa propre clé API pour les retraits (WESTPAY_API_KEY_TG, etc.).</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="westpayWebhookSecret" render={({ field }) => (
              <FormItem>
                <FormLabel>Webhook Secret</FormLabel>
                <FormControl><Input {...field} type="password" placeholder="Secret webhook WestPay..." /></FormControl>
                 <FormDescription className="text-xs">Configurez WESTPAY_WEBHOOK_SECRET dans les Secrets du serveur. Cette variable est prioritaire et obligatoire pour accepter les webhooks.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="rounded-xl bg-orange-50 border border-orange-100 p-3 text-xs text-orange-700 space-y-1">
              <p className="font-semibold">Variables d'environnement à définir sur le serveur (Plesk, VPS…) :</p>
              <p>• <code className="bg-orange-100 px-1 rounded">WESTPAY_MERCHANT_SLUG</code> — votre identifiant marchand WestPay</p>
              <p>• <code className="bg-orange-100 px-1 rounded">WESTPAY_API_KEY_TG</code>, <code className="bg-orange-100 px-1 rounded">WESTPAY_API_KEY_BF</code>… — clé API par pays</p>
              <p>• URL webhook à configurer dans votre compte WestPay : <code className="bg-orange-100 px-1 rounded">/api/webhooks/westpay</code></p>
              <p className="font-semibold text-red-600 mt-1">⚠ Ne jamais saisir ces clés dans un formulaire ou les stocker en base de données.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── PPayPros ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-600" />
              PPayPros — dépôts et retraits par pays
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer les dépôts PPayPros</p>
                <p className="text-xs text-gray-500">Affiche PPayPros dans les pays activés et redirige le client vers le lien de paiement retourné par l’API.</p>
              </div>
              <FormField control={form.control} name="ppayprosPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="ppayprosPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays autorisés pour les dépôts PPayPros</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="BJ,TG,CI,BF,CM" />
                </FormControl>
                <FormDescription className="text-xs">
                  Codes ISO séparés par des virgules. Le Pay-in Côte d’Ivoire utilise le code 837. Chaque pays utilise ses propres identifiants dans les Secrets.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div>
                <p className="text-sm font-semibold text-amber-900">Autoriser les dépôts PPayPros en Côte d’Ivoire</p>
                <p className="text-xs text-amber-800">
                  Code Pay-in documenté : 837. À activer seulement après confirmation de l’échelle des montants XOF.
                </p>
              </div>
              <FormField control={form.control} name="ppayprosPayinCiConfirmed" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-amber-800">
                    {!isSuperAdmin ? "Super admin uniquement" : field.value ? "Confirmé" : "Bloqué"}
                  </FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!isSuperAdmin}
                    />
                  </FormControl>
                </FormItem>
              )} />
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer les retraits PPayPros</p>
                <p className="text-xs text-gray-500">Ajoute l’envoi manuel à PPayPros pour les retraits des pays autorisés.</p>
              </div>
              <FormField control={form.control} name="ppayprosPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div>
                <p className="text-sm font-semibold text-amber-900">Autoriser les retraits PPayPros au Togo</p>
                <p className="text-xs text-amber-800">
                  À activer uniquement après confirmation PPayPros du Mobile Money Togo, du routage BANK_CARD/Bank et de l’échelle XOF.
                </p>
              </div>
              <FormField control={form.control} name="ppayprosPayoutTgConfirmed" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-amber-800">
                    {!isSuperAdmin ? "Super admin uniquement" : field.value ? "Confirmé" : "Bloqué"}
                  </FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!isSuperAdmin}
                    />
                  </FormControl>
                </FormItem>
              )} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div>
                <p className="text-sm font-semibold text-amber-900">Autoriser les retraits PPayPros en Côte d’Ivoire</p>
                <p className="text-xs text-amber-800">
                  Codes documentés : 1 Orange, 2 MTN, 3 Moov, 6 Wave. À activer seulement après confirmation du montant XOF et validation du compte de payout.
                </p>
              </div>
              <FormField control={form.control} name="ppayprosPayoutCiConfirmed" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-amber-800">
                    {!isSuperAdmin ? "Super admin uniquement" : field.value ? "Confirmé" : "Bloqué"}
                  </FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!isSuperAdmin}
                    />
                  </FormControl>
                </FormItem>
              )} />
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-800 space-y-1">
              <p className="font-semibold">Identifiants séparés à définir dans les Secrets :</p>
              <p>• Bénin : <code className="bg-emerald-100 px-1 rounded">PPAYPROS_MCH_NO_BJ</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_APP_ID_BJ</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_PRIVATE_KEY_BJ</code></p>
              <p>• Togo : <code className="bg-emerald-100 px-1 rounded">PPAYPROS_MCH_NO_TG</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_APP_ID_TG</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_PRIVATE_KEY_TG</code></p>
              <p>• Côte d’Ivoire : <code className="bg-emerald-100 px-1 rounded">PPAYPROS_MCH_NO_CI</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_APP_ID_CI</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_PRIVATE_KEY_CI</code></p>
              <p>• Burkina Faso : <code className="bg-emerald-100 px-1 rounded">PPAYPROS_MCH_NO_BF</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_APP_ID_BF</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_PRIVATE_KEY_BF</code></p>
              <p>• Cameroun : <code className="bg-emerald-100 px-1 rounded">PPAYPROS_MCH_NO_CM</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_APP_ID_CM</code>, <code className="bg-emerald-100 px-1 rounded">PPAYPROS_PRIVATE_KEY_CM</code></p>
              <p>La documentation ne donne pas de code de paiement Burkina : le code est omis si le compte n’a qu’un canal.</p>
              <p className="font-semibold text-amber-700">Avant les dépôts réels, confirmez avec PPayPros que les montants XOF doivent être multipliés par 100.</p>
              <p>Callbacks à configurer côté PPayPros :</p>
              <p>• <code className="bg-emerald-100 px-1 rounded">/api/webhooks/ppaypros/payin</code></p>
              <p>• <code className="bg-emerald-100 px-1 rounded">/api/webhooks/ppaypros/payout</code></p>
              <p className="font-semibold text-red-600 mt-1">Ne saisissez jamais les identifiants dans le panel ou la base de données. Les dépôts Côte d’Ivoire et les retraits Togo/Côte d’Ivoire restent bloqués tant que leur confirmation respective n’est pas activée.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── DrimPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-600" />
              DrimPay — Dépôts et retraits Mobile Money
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer les dépôts DrimPay</p>
                <p className="text-xs text-gray-500">Ajoute DrimPay comme canal de paiement RobotPay pour les pays sélectionnés.</p>
              </div>
              <FormField control={form.control} name="drimpayPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="drimpayPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays autorisés pour les dépôts</FormLabel>
                <FormControl><Input {...field} placeholder="TG,BJ,BF,ML,SN,CI,CM" /></FormControl>
                <FormDescription className="text-xs">Codes pays séparés par des virgules. Le pays doit aussi être actif et avoir un opérateur compatible configuré.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer les retraits DrimPay</p>
                <p className="text-xs text-gray-500">Ajoute l’envoi et la vérification des retraits en attente.</p>
              </div>
              <FormField control={form.control} name="drimpayPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="drimpayPayoutCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays autorisés pour les retraits</FormLabel>
                <FormControl><Input {...field} placeholder="TG,BJ,BF,ML,SN,CI,CM" /></FormControl>
                <FormDescription className="text-xs">Les opérateurs de retrait sont limités au catalogue déjà configuré pour chaque pays.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">Soldes des wallets par pays</p>
              {DRIMPAY_COUNTRIES.map(({ code, name }) => (
                <div key={code} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{name} ({code})</p>
                    {drimpayBalances[code] !== undefined && (
                      <p className="text-xs text-cyan-700">Solde DrimPay : {drimpayBalances[code]}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => drimpayBalanceMutation.mutate(code)}
                    disabled={drimpayBalanceMutation.isPending}
                  >
                    {drimpayBalanceMutation.isPending && drimpayBalanceMutation.variables === code
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : "Solde"}
                  </Button>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-3 text-xs text-cyan-900 space-y-1">
              <p className="font-semibold">Secrets serveur requis pour les dépôts et retraits :</p>
              <p>• <code className="rounded bg-cyan-100 px-1">DRIMPAY_API_KEY</code> — clé sandbox ou live DrimPay</p>
              <p>• <code className="rounded bg-cyan-100 px-1">DRIMPAY_WEBHOOK_SECRET</code> — secret de signature des notifications</p>
              <p>Configurez l’URL webhook DrimPay : <code className="rounded bg-cyan-100 px-1">/api/webhooks/drimpay</code></p>
              <p className="font-semibold text-red-600">Ne saisissez jamais ces clés dans ce formulaire. Les activations restent sans effet tant que les Secrets serveur ne sont pas configurés.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              ClaPay — Dépôts, retraits et soldes par pays
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer les dépôts ClaPay</p>
                <p className="text-xs text-gray-500">Ouvre le parcours sécurisé ClaPay, dont la redirection Wave et les paiements Niger.</p>
              </div>
              <FormField control={form.control} name="clapayPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="clapayPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays autorisés pour les dépôts ClaPay</FormLabel>
                <FormControl><Input {...field} placeholder="TG,CI,BF,CM,NE" /></FormControl>
                <FormDescription className="text-xs">Codes pays séparés par des virgules. Le pays et ses opérateurs doivent aussi être actifs dans l’application et dans ClaPay.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer l’envoi des retraits ClaPay</p>
                <p className="text-xs text-gray-500">Les retraits restent envoyés par un administrateur et sont vérifiés par référence ClaPay.</p>
              </div>
              <FormField control={form.control} name="clapayPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="clapayPayoutCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays autorisés pour les retraits ClaPay</FormLabel>
                <FormControl><Input {...field} placeholder="TG,CI,BF,CM,NE" /></FormControl>
                <FormDescription className="text-xs">Seuls les opérateurs configurés et sans OTP opérateur requis sont proposés aux retraits automatiques.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">Soldes ClaPay par pays autorisé</p>
              {clapayBalanceCountries.length ? clapayBalanceCountries.map((code) => (
                <div key={code} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{code}</p>
                    {clapayBalances[code] !== undefined && (
                      <p className="text-xs text-blue-700">Solde ClaPay : {clapayBalances[code]}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => clapayBalanceMutation.mutate(code)}
                    disabled={clapayBalanceMutation.isPending}
                  >
                    {clapayBalanceMutation.isPending && clapayBalanceMutation.variables === code
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : "Solde"}
                  </Button>
                </div>
              )) : <p className="text-xs text-gray-500">Ajoutez d’abord les codes pays dans les listes autorisées.</p>}
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-950 space-y-1">
              <p className="font-semibold">Secrets serveur requis (ne pas les saisir ici) :</p>
              <p>• <code className="rounded bg-blue-100 px-1">CLAPAY_API_TOKEN</code> — jeton API</p>
              <p>• <code className="rounded bg-blue-100 px-1">CLAPAY_WEBHOOK_SECRET</code> et <code className="rounded bg-blue-100 px-1">CLAPAY_WEBHOOK_UNIQUE_KEY</code> — signature des notifications</p>
              <p>URL à enregistrer chez ClaPay : <code className="rounded bg-blue-100 px-1">/api/webhooks/clapay</code></p>
              <p className="font-semibold text-red-700">Les fonctionnalités restent désactivées par défaut et nécessitent ces secrets avant activation.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── AshtechPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              InPay — Paiements et retraits par pays
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer InPay</p>
                <p className="text-xs text-gray-500">Redirection de paiement et envoi des retraits vers InPay</p>
              </div>
              <FormField control={form.control} name="inpayEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="inpayChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom du canal affiché</FormLabel>
                <FormControl><Input {...field} placeholder="InPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="inpayCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays InPay activés</FormLabel>
                <FormControl><Input {...field} placeholder="TG,CI,BJ — codes séparés par virgule" /></FormControl>
                <FormDescription className="text-xs">Seuls ces pays afficheront InPay. Les identifiants marchands ci-dessous sont séparés par pays.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">Comptes marchands et soldes</p>
              {INPAY_COUNTRIES.map(({ code, name }) => (
                <FormField
                  key={code}
                  control={form.control}
                  name={`inpayMerchantId_${code}` as keyof SettingsForm}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{name} ({code})</FormLabel>
                      <div className="flex gap-2">
                        <FormControl><Input {...field} value={String(field.value ?? "")} placeholder={`Merchant ID ${code}`} /></FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => inpayBalanceMutation.mutate(code)}
                          disabled={!field.value || inpayBalanceMutation.isPending}
                        >
                          {inpayBalanceMutation.isPending && inpayBalanceMutation.variables === code
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : "Solde"}
                        </Button>
                      </div>
                      {inpayBalances[code] !== undefined && (
                        <FormDescription className="text-xs text-blue-700">
                          Solde InPay : {inpayBalances[code]}
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-800 space-y-1">
              <p className="font-semibold">Configuration serveur à faire après l'intégration :</p>
              <p>• <code className="bg-blue-100 px-1 rounded">INPAY_API_BASE_URL</code> — URL de base fournie par InPay</p>
              <p>• <code className="bg-blue-100 px-1 rounded">INPAY_API_KEY_TG</code>, <code className="bg-blue-100 px-1 rounded">INPAY_API_KEY_CI</code>… — une clé API par pays activé</p>
              <p>• URL webhook InPay : <code className="bg-blue-100 px-1 rounded">/api/webhooks/inpay</code></p>
              <p className="font-semibold text-red-600">Ne saisissez jamais les clés API dans ce formulaire : elles restent dans les secrets serveur.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── AshtechPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-green-600" />
              AshtechPay — Mobile Money, OTP & Wave
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Activer AshtechPay</p>
                <p className="text-xs text-gray-500">Affiche le paiement direct par USSD, OTP SMS et Wave</p>
              </div>
              <FormField control={form.control} name="ashtechEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Actif" : "Désactivé"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="ashtechChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom du canal affiché</FormLabel>
                <FormControl><Input {...field} placeholder="AshtechPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="ashtechCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Pays activés (codes séparés par virgule)</FormLabel>
                <FormControl><Input {...field} placeholder="TG,CI,BJ,SN — vide = tous les pays" /></FormControl>
                <FormDescription className="text-xs">Les codes doivent correspondre aux pays AshtechPay. Laissez vide pour tous les pays.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="rounded-xl bg-green-50 border border-green-100 p-3 text-xs text-green-800 space-y-1">
              <p className="font-semibold">Configuration requise :</p>
              <p>Ajoutez <code className="bg-green-100 px-1 rounded">ASHTECHPAY_API_KEY</code> dans les Secrets du serveur.</p>
              <p>La clé API n'est jamais enregistrée dans les paramètres ni affichée dans ce formulaire.</p>
              <p>URL de notification à configurer chez AshtechPay : <code className="bg-green-100 px-1 rounded">/api/webhooks/ashtechpay</code>. Le statut est confirmé par interrogation sécurisée de l'API.</p>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Enregistrer les paramètres
            </>
          )}
        </Button>
          </form>
        </Form>
        <Dialog
          open={Boolean(teamBonusPreview)}
          onOpenChange={(open) => {
            if (!open && !confirmTeamBonusMutation.isPending) setTeamBonusPreview(null);
          }}
        >
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Aperçu du bonus hebdomadaire</DialogTitle>
              <DialogDescription>
                Vérifiez les bénéficiaires et le montant avant que le super administrateur déclenche le paiement.
              </DialogDescription>
            </DialogHeader>
            {teamBonusPreview && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Comptes parrains</p>
                    <p className="text-lg font-semibold">{teamBonusPreview.recipientCount}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Investissement compté</p>
                    <p className="text-lg font-semibold">{formatBonusMoney(teamBonusPreview.totalInvestment)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Total à créditer ({teamBonusPreview.percent} %)</p>
                    <p className="text-lg font-semibold text-primary">{formatBonusMoney(teamBonusPreview.totalBonus)}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Période : {formatBonusDate(teamBonusPreview.periodStart)} – {formatBonusDate(teamBonusPreview.periodEnd)}
                </p>
                <div className="max-h-56 overflow-y-auto rounded-lg border">
                  {teamBonusPreview.recipients.length === 0 ? (
                    <EmptyState size="compact" className="p-3 text-sm text-muted-foreground">
                      Aucun parrain n’a de bonus à recevoir pour cette période.
                    </EmptyState>
                  ) : (
                    <div className="divide-y">
                      {teamBonusPreview.recipients.map((recipient) => (
                        <div key={recipient.userId} className="flex items-center justify-between gap-3 p-3 text-sm">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{recipient.fullName}</p>
                            <p className="text-xs text-muted-foreground">
                              Achats directs : {formatBonusMoney(recipient.investmentAmount)}
                            </p>
                          </div>
                          <p className="shrink-0 font-semibold">{formatBonusMoney(recipient.bonusAmount)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {teamBonusPreview.day !== currentTeamBonusDay && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    L’aperçu est disponible, mais le versement ne peut être confirmé que le jour choisi ({getTeamBonusDayLabel(teamBonusPreview.day)}) selon l’heure du Tchad.
                  </p>
                )}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTeamBonusPreview(null)}
                    disabled={confirmTeamBonusMutation.isPending}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="button"
                    onClick={() => confirmTeamBonusMutation.mutate(teamBonusPreview)}
                    disabled={
                      teamBonusPreview.day !== currentTeamBonusDay ||
                      teamBonusPreview.recipientCount === 0 ||
                      confirmTeamBonusMutation.isPending
                    }
                  >
                    {confirmTeamBonusMutation.isPending
                      ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Versement en cours…</>
                      : "Confirmer le versement"}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </TabsContent>
      {isSuperAdmin && (
        <TabsContent value="audit-log">
          <AdminAuditLog />
        </TabsContent>
      )}
    </Tabs>
  );
}

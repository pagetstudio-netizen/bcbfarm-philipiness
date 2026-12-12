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
  { code: "PH", name: "Philippines" },
] as const;
const DRIMPAY_COUNTRIES = [
  { code: "PH", name: "Philippines" },
] as const;
const DEPOSIT_BONUS_DAYS = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
] as const;

const MAX_HOME_POPUP_IMAGE_BYTES = 2 * 1024 * 1024;

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read this image."));
    };
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

const settingsSchema = z.object({
  supportLink: z.string().min(5, "Link is required"),
  supportType: z.string().min(1, "Network is required"),
  supportLabel: z.string().min(1, "Label required"),
  support2Link: z.string().min(5, "Link is required"),
  support2Type: z.string().min(1, "Network required"),
  support2Label: z.string().min(1, "Label required"),
  channelLink: z.string().min(5, "Link required"),
  channelType: z.string().min(1, "Network required"),
  channelLabel: z.string().min(1, "Label required"),
  groupLink: z.string().min(5, "Link required"),
  groupType: z.string().min(1, "Network required"),
  groupLabel: z.string().min(1, "Label required"),
  popupButtonLabel: z.string().min(1, "Label required"),
  popupMessage: z.string().max(3000, "Text cannot exceed 3,000 characters."),
  popupImage: z.string().max(3_000_000, "Image is too large."),
  supportEnabled: z.boolean(),
  support2Enabled: z.boolean(),
  channelEnabled: z.boolean(),
  groupEnabled: z.boolean(),
  signupBonus: z.string().min(1, "Bonus required"),
  minDeposit: z.string().min(1, "Amount required"),
  minWithdrawal: z.string().min(1, "Amount required"),
  withdrawalFees: z.string().min(1, "Fee required"),
  maxWithdrawalsPerDay: z.string().min(1, "Required"),
  withdrawalStartHour: z.string().min(1, "Time required"),
  withdrawalEndHour: z.string().min(1, "Time required"),
  disableSundayWithdrawals: z.boolean(),
  disableAllWithdrawals: z.boolean(),
  withdrawalBlockReason: z.string().max(300, "The reason cannot exceed 300 characters."),
  level1Commission: z.string().min(1, "Commission required"),
  level2Commission: z.string().min(1, "Commission required"),
  level3Commission: z.string().min(1, "Commission required"),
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
  sendavapayChannelName: z.string().min(1, "Name required"),
  sendavapayWebhookSecret: z.string(),
  westpayEnabled: z.boolean(),
  westpayChannelName: z.string().min(1, "Name required"),
  westpayCountries: z.string(),
  westpayWebhookSecret: z.string(),
  ppayprosPayinEnabled: z.boolean(),
  ppayprosPayinCountries: z.string(),
  ppayprosPayinCiConfirmed: z.boolean(),
  ppayprosPayoutEnabled: z.boolean(),
  ppayprosPayoutTgConfirmed: z.boolean(),
  ppayprosPayoutCiConfirmed: z.boolean(),
  ashtechEnabled: z.boolean(),
  ashtechChannelName: z.string().min(1, "Name required"),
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
  inpayChannelName: z.string().min(1, "Name required"),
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
  inpayMerchantId_PH: z.string(),
}).superRefine((values, context) => {
  if (values.disableAllWithdrawals && !values.withdrawalBlockReason.trim()) {
    context.addIssue({
      code: "custom",
      path: ["withdrawalBlockReason"],
      message: "Enter the reason that will be shown to users.",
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
      supportLabel: "Customer support",
      support2Link: "https://t.me/sybotx",
      support2Type: "telegram",
      support2Label: "Customer support 2",
      channelLink: "https://t.me/sybotx",
      channelType: "telegram",
      channelLabel: "Official channel",
      groupLink: "https://t.me/sybotx",
      groupType: "telegram",
      groupLabel: "Discussion group",
      popupButtonLabel: DEFAULT_HOME_POPUP_BUTTON_LABEL,
      popupMessage: "",
      popupImage: DEFAULT_HOME_POPUP_IMAGE_PATH,
      supportEnabled: true,
      support2Enabled: true,
      channelEnabled: true,
      groupEnabled: true,
      signupBonus: "20",
      minDeposit: "4000",
      minWithdrawal: "30",
      withdrawalFees: "0",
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
      ppayprosPayinCountries: "",
      ppayprosPayinCiConfirmed: false,
      ppayprosPayoutEnabled: false,
      ppayprosPayoutTgConfirmed: false,
      ppayprosPayoutCiConfirmed: false,
      ashtechEnabled: false,
      ashtechChannelName: "AshtechPay",
      ashtechCountries: "",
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
        supportLabel: settings.supportLabel || "Customer support",
        support2Link: settings.support2Link || "https://t.me/sybotx",
        support2Type: settings.support2Type || "telegram",
        support2Label: settings.support2Label || "Customer support 2",
        channelLink: settings.channelLink || "https://t.me/sybotx",
        channelType: settings.channelType || "telegram",
        channelLabel: settings.channelLabel || "Official channel",
        groupLink: settings.groupLink || "https://t.me/sybotx",
        groupType: settings.groupType || "telegram",
        groupLabel: settings.groupLabel || "Discussion group",
        popupButtonLabel: settings.popupButtonLabel || DEFAULT_HOME_POPUP_BUTTON_LABEL,
        popupMessage: settings.popupMessage || "",
        popupImage: settings.popupImage ?? DEFAULT_HOME_POPUP_IMAGE_PATH,
        supportEnabled: settings.supportEnabled !== "false",
        support2Enabled: settings.support2Enabled !== "false",
        channelEnabled: settings.channelEnabled !== "false",
        groupEnabled: settings.groupEnabled !== "false",
        signupBonus: settings.signupBonus || "20",
        minDeposit: settings.minDeposit || "4000",
        minWithdrawal: settings.minWithdrawal || "30",
        withdrawalFees: settings.withdrawalFees || "0",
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
        ppayprosPayinCountries: settings.ppayprosPayinCountries ?? "",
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
        throw new Error(result.message || "Error");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/withdrawal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/links"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/home-popup"] });
      toast({ title: "Settings saved" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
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
        throw new Error(result.message || "Could not save bonus settings.");
      }
      const response = await apiRequest("POST", "/api/admin/team-bonus/preview", {});
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not prepare the bonus preview.");
      return result as TeamBonusPreview;
    },
    onSuccess: (preview) => {
      setTeamBonusPreview(preview);
    },
    onError: (error: Error) => {
      toast({ title: "Preview unavailable", description: error.message, variant: "destructive" });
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
      if (!response.ok) throw new Error(result.message || "The bonus payout failed.");
      return result as { recipientCount: number; totalBonus: number };
    },
    onSuccess: (result) => {
      setTeamBonusPreview(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Bonus paid",
        description: `${result.recipientCount} referrer(s) received PHP ${Number(result.totalBonus).toLocaleString("en-PH")} in total.`,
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
  const formatBonusMoney = (amount: number) => `PHP ${Number(amount).toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
  const formatBonusDate = (date: string) => new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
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
      if (!response.ok) throw new Error(data.message || "DrimPay balance unavailable.");
      return { country, balance: String(data.balance), currency: String(data.currency || "") };
    },
    onSuccess: ({ country, balance, currency }) => {
      setDrimpayBalances((current) => ({ ...current, [country]: `${balance} ${currency}`.trim() }));
    },
    onError: (error: any) => {
      toast({ title: "DrimPay error", description: error.message, variant: "destructive" });
    },
  });
  const inpayBalanceMutation = useMutation({
    mutationFn: async (country: string) => {
      const response = await apiRequest("GET", `/api/admin/inpay/balance/${country}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "InPay balance unavailable.");
      return { country, balance: data.balance as string };
    },
    onSuccess: ({ country, balance }) => {
      setInpayBalances((current) => ({ ...current, [country]: balance }));
    },
    onError: (error: any) => {
      toast({ title: "InPay error", description: error.message, variant: "destructive" });
    },
  });
  const clapayBalanceMutation = useMutation({
    mutationFn: async (country: string) => {
      const response = await apiRequest("GET", `/api/admin/clapay/balance/${country}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ClaPay balance unavailable.");
      return { country, balance: String(data.balance), currency: String(data.currency || "") };
    },
    onSuccess: ({ country, balance, currency }) => {
      setClapayBalances((current) => ({ ...current, [country]: `${balance} ${currency}`.trim() }));
    },
    onError: (error: any) => {
      toast({ title: "ClaPay error", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return <Skeleton className="h-96" />;
  }

  return (
    <Tabs defaultValue="settings" className="space-y-4">
      <TabsList className="grid w-full max-w-lg grid-cols-2">
        <TabsTrigger value="settings" data-testid="tab-admin-settings">Settings</TabsTrigger>
        {isSuperAdmin && (
          <TabsTrigger value="audit-log" data-testid="tab-admin-audit-log">Action log</TabsTrigger>
        )}
      </TabsList>
      <TabsContent value="settings" className="space-y-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => updateMutation.mutate(data))} className="space-y-4">

        {/* ── Links and social media ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Link className="w-5 h-5 text-primary" />
              Links & Social Media
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Support 1 */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Link 1 — Customer support</p>
                <FormField control={form.control} name="supportEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="supportLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display label</FormLabel>
                    <FormControl><Input {...field} placeholder="Service client" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="supportType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Social network</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a network..." /></SelectTrigger>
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
                  <FormLabel>URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Support 2 */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Link 2 — Customer support</p>
                <FormField control={form.control} name="support2Enabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="support2Label" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display label</FormLabel>
                    <FormControl><Input {...field} placeholder="Service client 2" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="support2Type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Social network</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a network..." /></SelectTrigger>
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
                  <FormLabel>URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Channel */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Link 3 — Official channel</p>
                <FormField control={form.control} name="channelEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="channelLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display label</FormLabel>
                    <FormControl><Input {...field} placeholder="Official channel" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="channelType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Social network</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a network..." /></SelectTrigger>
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
                  <FormLabel>URL</FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Group */}
            <div className="space-y-2 border rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Link 4 — Discussion group</p>
                <FormField control={form.control} name="groupEnabled" render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <FormField control={form.control} name="groupLabel" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display label</FormLabel>
                    <FormControl><Input {...field} placeholder="Groupe de discussion" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="groupType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Social network</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a network..." /></SelectTrigger>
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
                  The optional image appears above the text and can be replaced or removed. These settings do not change the WhatsApp button or its link.
                </p>
                <FormField control={form.control} name="popupMessage" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custom text</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={3000}
                        rows={5}
                        placeholder="Leave blank to restore the default popup text."
                      />
                    </FormControl>
                    <FormDescription>
                      {field.value.length}/3,000 characters. Clear the field to restore the default text.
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
                              description: error instanceof Error ? error.message : "Could not read this image.",
                              variant: "destructive",
                            });
                          }
                        }}
                      />
                    </FormControl>
                    <FormDescription>PNG, JPEG, or WebP, up to 2 MB. Remove the image to show the popup without a photo.</FormDescription>
                    {field.value && (
                      <div className="space-y-2 rounded-lg border p-3">
                        <img
                          src={field.value}
                          alt="Popup image preview"
                          className="max-h-56 max-w-full rounded object-contain"
                        />
                        <Button type="button" size="sm" variant="outline" onClick={() => field.onChange("")}>
                          Remove image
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
                        title: "Default content restored",
                        description: "The WhatsApp button and its link were not changed.",
                      });
                    }}
                  >
                    Restore default content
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
                This button appears in the welcome notice that opens automatically on the home page.
              </p>
              <FormField control={form.control} name="popupButtonLabel" render={({ field }) => (
                <FormItem>
                  <FormLabel>Button label <span className="text-red-500">(home popup)</span></FormLabel>
                  <FormControl><Input {...field} placeholder={`Ex: ${DEFAULT_HOME_POPUP_BUTTON_LABEL}`} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="groupLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Button link <span className="text-red-500">(home popup)</span></FormLabel>
                  <FormControl><Input {...field} placeholder="https://t.me/..." /></FormControl>
                  <FormDescription>This link is also used in the dashboard welcome popup.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

          </CardContent>
        </Card>

        {/* ── Withdrawals and bonuses ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Withdrawals & Bonuses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField control={form.control} name="signupBonus" render={({ field }) => (
              <FormItem>
                <FormLabel>Sign-up bonus (PHP)</FormLabel>
                <FormControl><Input {...field} type="number" min="0" /></FormControl>
                <FormDescription>Amount given to each new user at signup.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="minDeposit" render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum deposit (PHP)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="minWithdrawal" render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum withdrawal (PHP)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="withdrawalFees" render={({ field }) => (
                <FormItem>
                  <FormLabel>Withdrawal fee (%)</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="100" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="maxWithdrawalsPerDay" render={({ field }) => (
                <FormItem>
                  <FormLabel>Maximum withdrawals per day</FormLabel>
                  <FormControl><Input {...field} type="number" min="1" max="10" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="withdrawalStartHour" render={({ field }) => (
                <FormItem>
                  <FormLabel>Withdrawal start time</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="23" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="withdrawalEndHour" render={({ field }) => (
                <FormItem>
                  <FormLabel>Withdrawal end time</FormLabel>
                  <FormControl><Input {...field} type="number" min="0" max="23" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="disableSundayWithdrawals" render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-xl border p-3">
                <div className="space-y-1">
                  <FormLabel>Disable withdrawals on Sundays</FormLabel>
                  <FormDescription>
                    When enabled, Sunday requests are blocked and users see a notice about bank processing.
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
                      <FormLabel>Suspend all withdrawals</FormLabel>
                      <FormDescription>
                        The page stays accessible. The reason below appears when a user requests a withdrawal.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="withdrawalBlockReason" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason shown to users</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        maxLength={300}
                        rows={3}
                        placeholder="Example: Withdrawals are temporarily suspended for platform maintenance."
                      />
                    </FormControl>
                    <FormDescription>{field.value.length}/300 characters</FormDescription>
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
                Deposit bonus
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="depositBonusEnabled" render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-xl border p-3">
                  <div className="space-y-1">
                    <FormLabel>Enable deposit bonus</FormLabel>
                    <FormDescription>
                      The bonus is credited once after the deposit is approved.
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
                    <FormLabel>Day of the week</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a day" /></SelectTrigger>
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
                    <FormLabel>Bonus percentage</FormLabel>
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
                The day is based on the deposit date and the account country's local time.
                The bonus is calculated from the approved deposit amount.
              </p>
            </CardContent>
          </Card>
        )}

        {isSuperAdmin && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-5 h-5 text-primary" />
                Weekly team bonus
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="teamBonusDay" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scheduled payout day</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a day" /></SelectTrigger>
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
                    <FormLabel>Team bonus percentage</FormLabel>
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
                <p>The super administrator can preview the bonus at any time and trigger the payout from this panel.</p>
                <p>The bonus can only be paid on the selected day, Philippines time. It is based on paid purchases across all products by direct referrals since the previous payout.</p>
                <p>Before the first payout, the preview covers the previous 7 days. Later periods start from the last payout date. A confirmed period cannot be paid twice.</p>
              </div>
              <Button
                type="button"
                onClick={previewTeamBonus}
                disabled={previewTeamBonusMutation.isPending || confirmTeamBonusMutation.isPending}
                className="w-full sm:w-auto"
              >
                {previewTeamBonusMutation.isPending
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Loading preview…</>
                  : "Preview payout"}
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
              WestPay — Hosted checkout
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable WestPay</p>
                <p className="text-xs text-gray-500">Show WestPay as a redirected Mobile Money payment option.</p>
              </div>
              <FormField control={form.control} name="westpayEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="westpayChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Displayed channel name</FormLabel>
                <FormControl><Input {...field} placeholder="WestPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="westpayCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Enabled countries (comma-separated codes)</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Use PH to enable WestPay for the Philippines. Configure provider credentials in server secrets.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="westpayWebhookSecret" render={({ field }) => (
              <FormItem>
                <FormLabel>Webhook Secret</FormLabel>
                <FormControl><Input {...field} type="password" placeholder="WestPay webhook secret..." /></FormControl>
                 <FormDescription className="text-xs">Set WESTPAY_WEBHOOK_SECRET in server secrets. This value is required to accept webhooks.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="rounded-xl bg-orange-50 border border-orange-100 p-3 text-xs text-orange-700 space-y-1">
              <p className="font-semibold">Environment variables to set on the server:</p>
              <p>• <code className="bg-orange-100 px-1 rounded">WESTPAY_MERCHANT_SLUG</code> — votre identifiant marchand WestPay</p>
              <p>• Configure country-specific API keys in server secrets.</p>
              <p>• Set this webhook URL in your WestPay account: <code className="bg-orange-100 px-1 rounded">/api/webhooks/westpay</code></p>
              <p className="font-semibold text-red-600 mt-1">⚠ Never enter API keys in a form or store them in the database.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── PPayPros ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-600" />
              PPayPros — Deposits and withdrawals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable PPayPros deposits</p>
                <p className="text-xs text-gray-500">Show PPayPros in enabled countries and redirect customers to the payment link returned by the API.</p>
              </div>
              <FormField control={form.control} name="ppayprosPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="ppayprosPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for PPayPros deposits</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="PH" />
                </FormControl>
                <FormDescription className="text-xs">
                  Enter ISO country codes separated by commas. Do not enable PH until PPayPros confirms Philippine payment support and PHP amount handling.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Keep deposits disabled until PPayPros confirms Philippine payment support and PHP amount handling.
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable PPayPros withdrawals</p>
                <p className="text-xs text-gray-500">Adds manual PPayPros payouts for enabled countries.</p>
              </div>
              <FormField control={form.control} name="ppayprosPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Keep withdrawals disabled until PPayPros confirms supported Philippine payout methods and PHP amounts.
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-800 space-y-1">
              <p className="font-semibold">Store provider credentials in server secrets.</p>
              <p className="font-semibold text-amber-700">Before enabling live payments, confirm Philippine support and the PHP amount scale with PPayPros. Do not assume a conversion or multiplier.</p>
              <p>Configure these callbacks in PPayPros:</p>
              <p>• <code className="bg-emerald-100 px-1 rounded">/api/webhooks/ppaypros/payin</code></p>
              <p>• <code className="bg-emerald-100 px-1 rounded">/api/webhooks/ppaypros/payout</code></p>
              <p className="font-semibold text-red-600 mt-1">Never enter credentials in the admin panel or database. Keep deposits and withdrawals disabled until support is verified.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── DrimPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-600" />
              DrimPay — Mobile Money deposits and withdrawals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable DrimPay deposits</p>
                <p className="text-xs text-gray-500">Add DrimPay as a RobotPay payment channel for selected countries.</p>
              </div>
              <FormField control={form.control} name="drimpayPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="drimpayPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for deposits</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Enter comma-separated country codes. The country must be active and have a compatible operator configured.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable DrimPay withdrawals</p>
                <p className="text-xs text-gray-500">Add payout processing and verification for pending withdrawals.</p>
              </div>
              <FormField control={form.control} name="drimpayPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="drimpayPayoutCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for withdrawals</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Withdrawal operators are limited to the operators configured for each country.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">Wallet balances by country</p>
              {DRIMPAY_COUNTRIES.map(({ code, name }) => (
                <div key={code} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{name} ({code})</p>
                    {drimpayBalances[code] !== undefined && (
                      <p className="text-xs text-cyan-700">DrimPay balance: {drimpayBalances[code]}</p>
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
                      : "Balance"}
                  </Button>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-3 text-xs text-cyan-900 space-y-1">
              <p className="font-semibold">Server secrets required for deposits and withdrawals:</p>
              <p>• <code className="rounded bg-cyan-100 px-1">DRIMPAY_API_KEY</code> — DrimPay sandbox or live API key</p>
              <p>• <code className="rounded bg-cyan-100 px-1">DRIMPAY_WEBHOOK_SECRET</code> — webhook signature secret</p>
              <p>Set the DrimPay webhook URL: <code className="rounded bg-cyan-100 px-1">/api/webhooks/drimpay</code></p>
              <p className="font-semibold text-red-600">Never enter these keys in this form. Features remain inactive until server secrets are configured.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              ClaPay — Deposits, withdrawals, and balances
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable ClaPay deposits</p>
                <p className="text-xs text-gray-500">Open the secure ClaPay payment flow for configured countries.</p>
              </div>
              <FormField control={form.control} name="clapayPayinEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="clapayPayinCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for ClaPay deposits</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Enter comma-separated country codes. The country and its operators must also be active in the app and in ClaPay.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable ClaPay withdrawals</p>
                <p className="text-xs text-gray-500">An administrator sends withdrawals, which are verified using the ClaPay reference.</p>
              </div>
              <FormField control={form.control} name="clapayPayoutEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="clapayPayoutCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for ClaPay withdrawals</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Automatic payouts only offer configured operators that do not require an operator OTP.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">ClaPay balances by enabled country</p>
              {clapayBalanceCountries.length ? clapayBalanceCountries.map((code) => (
                <div key={code} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{code}</p>
                    {clapayBalances[code] !== undefined && (
                      <p className="text-xs text-blue-700">ClaPay balance: {clapayBalances[code]}</p>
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
                      : "Balance"}
                  </Button>
                </div>
              )) : <p className="text-xs text-gray-500">Add country codes to the enabled lists first.</p>}
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-950 space-y-1">
              <p className="font-semibold">Required server secrets (do not enter them here):</p>
              <p>• <code className="rounded bg-blue-100 px-1">CLAPAY_API_TOKEN</code> — API token</p>
              <p>• <code className="rounded bg-blue-100 px-1">CLAPAY_WEBHOOK_SECRET</code> and <code className="rounded bg-blue-100 px-1">CLAPAY_WEBHOOK_UNIQUE_KEY</code> — notification signatures</p>
              <p>Register this URL with ClaPay: <code className="rounded bg-blue-100 px-1">/api/webhooks/clapay</code></p>
              <p className="font-semibold text-red-700">Features are disabled by default and require these secrets before activation.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── AshtechPay ── */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              InPay — Payments and withdrawals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">Enable InPay</p>
                <p className="text-xs text-gray-500">Redirect payments and send withdrawals through InPay.</p>
              </div>
              <FormField control={form.control} name="inpayEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="inpayChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Displayed channel name</FormLabel>
                <FormControl><Input {...field} placeholder="InPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="inpayCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Countries enabled for InPay</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Only these countries will show InPay. Merchant IDs below are configured by country.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">Merchant accounts and balances</p>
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
                            : "Balance"}
                        </Button>
                      </div>
                      {inpayBalances[code] !== undefined && (
                        <FormDescription className="text-xs text-blue-700">
                          InPay balance: {inpayBalances[code]}
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-800 space-y-1">
              <p className="font-semibold">Server configuration required after integration:</p>
              <p>• <code className="bg-blue-100 px-1 rounded">INPAY_API_BASE_URL</code> — base URL provided by InPay</p>
              <p>• Configure an API key for each enabled country in server secrets.</p>
              <p>• InPay webhook URL: <code className="bg-blue-100 px-1 rounded">/api/webhooks/inpay</code></p>
              <p className="font-semibold text-red-600">Never enter API keys in this form. Keep them in server secrets.</p>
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
                <p className="text-sm font-semibold text-gray-800">Enable AshtechPay</p>
                <p className="text-xs text-gray-500">Show direct payments using USSD, SMS OTP, and Wave.</p>
              </div>
              <FormField control={form.control} name="ashtechEnabled" render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs text-gray-500">{field.value ? "Active" : "Disabled"}</FormLabel>
                  <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="ashtechChannelName" render={({ field }) => (
              <FormItem>
                <FormLabel>Displayed channel name</FormLabel>
                <FormControl><Input {...field} placeholder="AshtechPay" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="ashtechCountries" render={({ field }) => (
              <FormItem>
                <FormLabel>Enabled countries (comma-separated codes)</FormLabel>
                <FormControl><Input {...field} placeholder="PH" /></FormControl>
                <FormDescription className="text-xs">Only enable PH after AshtechPay confirms Philippine payment support.</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <div className="rounded-xl bg-green-50 border border-green-100 p-3 text-xs text-green-800 space-y-1">
              <p className="font-semibold">Required configuration:</p>
              <p>Add <code className="bg-green-100 px-1 rounded">ASHTECHPAY_API_KEY</code> to server secrets.</p>
              <p>The API key is never stored in settings or shown in this form.</p>
              <p>Configure this notification URL with AshtechPay: <code className="bg-green-100 px-1 rounded">/api/webhooks/ashtechpay</code>. Payment status is confirmed through a secure API check.</p>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save settings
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
              <DialogTitle>Weekly bonus preview</DialogTitle>
              <DialogDescription>
                Review the recipients and amounts before the super administrator triggers payment.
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
                    <p className="text-xs text-muted-foreground">Qualifying investment</p>
                    <p className="text-lg font-semibold">{formatBonusMoney(teamBonusPreview.totalInvestment)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-muted-foreground">Total to credit ({teamBonusPreview.percent}%)</p>
                    <p className="text-lg font-semibold text-primary">{formatBonusMoney(teamBonusPreview.totalBonus)}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Period: {formatBonusDate(teamBonusPreview.periodStart)} – {formatBonusDate(teamBonusPreview.periodEnd)}
                </p>
                <div className="max-h-56 overflow-y-auto rounded-lg border">
                  {teamBonusPreview.recipients.length === 0 ? (
                    <EmptyState size="compact" className="p-3 text-sm text-muted-foreground">
                      No sponsors qualify for a bonus in this period.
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
                    The preview is available, but payment can only be confirmed on the selected day ({getTeamBonusDayLabel(teamBonusPreview.day)}) in Philippines time.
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

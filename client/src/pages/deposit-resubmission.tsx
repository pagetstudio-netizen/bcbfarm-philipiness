import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useRoute, Link } from "wouter";
import { ChevronLeft, ImagePlus, Loader2, X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { getCountryByCode } from "@/lib/countries";
import { useViewportBackground } from "@/hooks/use-viewport-background";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import {
  canResubmitDeposit,
  MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH,
  MAX_DEPOSIT_RESUBMISSION_FILE_SIZE,
  MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH,
} from "@shared/deposit-resubmission";
import "./deposit-resubmission.css";

interface Deposit {
  id: number;
  amount: string | number;
  status: string;
  createdAt: string;
  country?: string;
  resubmissionSubmitted?: boolean;
}

interface SubmissionResponse {
  telegramNotificationSent: boolean;
}

function formatMoney(value: string | number, currency: string) {
  const amount = Number(value || 0);
  return `${(Number.isFinite(amount) ? amount : 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date indisponible";
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

async function imageFileToDataUrl(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choisissez une image PNG, JPEG ou WebP.");
  }
  if (file.size > MAX_DEPOSIT_RESUBMISSION_FILE_SIZE) {
    throw new Error("La capture ne peut pas dépasser 3 Mo.");
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (
        typeof reader.result !== "string" ||
        reader.result.length > MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH
      ) {
        reject(new Error("La capture dépasse la taille autorisée."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("Impossible de lire cette capture."));
    reader.readAsDataURL(file);
  });
}

function getStatusLabel(status: string) {
  switch (status.toLowerCase()) {
    case "rejected":
      return "Refusé";
    case "failed":
      return "Échoué";
    case "canceled":
    case "cancelled":
      return "Annulé";
    default:
      return status;
  }
}

export default function DepositResubmissionPage() {
  useViewportBackground("#f4f5f4");
  const [, params] = useRoute("/deposit-proof/:depositId");
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState("");
  const [screenshot, setScreenshot] = useState("");
  const [isReadingImage, setIsReadingImage] = useState(false);
  const depositId = Number(params?.depositId);

  const {
    data: deposits = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Deposit[]>({
    queryKey: ["/api/deposits/history"],
    enabled: Number.isSafeInteger(depositId) && depositId > 0,
  });
  const deposit = deposits.find((item) => item.id === depositId);
  const countryInfo = deposit?.country
    ? getCountryByCode(deposit.country)
    : user
      ? getCountryByCode(user.country)
      : null;
  const currency = countryInfo?.currency === "XOF" || countryInfo?.currency === "XAF"
    ? "FCFA"
    : countryInfo?.currency || "FCFA";

  const submitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(
        "POST",
        `/api/deposits/${depositId}/resubmit-proof`,
        { description, screenshot },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Impossible d’envoyer le justificatif.");
      }
      return response.json() as Promise<SubmissionResponse>;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/deposits/history"] });
      if (result.telegramNotificationSent) {
        toast({
          title: "Dépôt soumis",
          description: "Votre justificatif de dépôt a été transmis à notre équipe pour vérification.",
        });
      } else {
        toast({
          title: "Demande enregistrée",
          description: "Le justificatif est enregistré, mais la notification à notre équipe n’a pas pu être confirmée.",
          variant: "destructive",
        });
      }
      navigate("/deposit-history");
    },
    onError: (error: Error) => toast({
      title: "Envoi impossible",
      description: error.message,
      variant: "destructive",
    }),
  });

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setIsReadingImage(true);
    try {
      setScreenshot(await imageFileToDataUrl(file));
    } catch (error) {
      input.value = "";
      toast({
        title: "Capture non ajoutée",
        description: error instanceof Error ? error.message : "Impossible de lire cette capture.",
        variant: "destructive",
      });
    } finally {
      setIsReadingImage(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!description.trim()) {
      toast({
        title: "Description obligatoire",
        description: "Décrivez le paiement avant de l’envoyer.",
        variant: "destructive",
      });
      return;
    }
    if (!screenshot) {
      toast({
        title: "Capture obligatoire",
        description: "Ajoutez la capture du paiement.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate();
  };

  return (
    <main className="deposit-resubmission-page">
      <header className="deposit-resubmission-header">
        <Link href="/deposit-history" className="deposit-resubmission-back" aria-label="Retour à l’historique des dépôts">
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </Link>
        <h1>Ajouter un justificatif</h1>
        <span className="deposit-resubmission-header-spacer" aria-hidden="true" />
      </header>

      <section className="deposit-resubmission-content">
        {isLoading ? (
          <div className="deposit-resubmission-status" role="status" aria-label="Chargement du dépôt">
            <Loader2 className="h-8 w-8 animate-spin text-[#15975a]" />
          </div>
        ) : isError ? (
          <div className="deposit-resubmission-status deposit-resubmission-status--message" role="alert">
            <p>Impossible de charger ce dépôt.</p>
            <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
          </div>
        ) : !deposit ? (
          <div className="deposit-resubmission-status deposit-resubmission-status--message" role="alert">
            <p>Dépôt introuvable dans votre historique.</p>
            <Link href="/deposit-history">Retour à l’historique</Link>
          </div>
        ) : !canResubmitDeposit(deposit.status) ? (
          <div className="deposit-resubmission-status deposit-resubmission-status--message" role="alert">
            <p>Un justificatif peut être envoyé uniquement pour un dépôt échoué ou annulé.</p>
            <Link href="/deposit-history">Retour à l’historique</Link>
          </div>
        ) : deposit.resubmissionSubmitted ? (
          <div className="deposit-resubmission-status deposit-resubmission-status--message">
            <p>Un justificatif a déjà été envoyé pour ce dépôt.</p>
            <Link href="/deposit-history">Retour à l’historique</Link>
          </div>
        ) : (
          <>
            <article className="deposit-resubmission-summary" aria-label="Dépôt sélectionné">
              <div className="deposit-resubmission-order">
                Numéro de commande : {getTransactionOrderNumber("deposit", deposit.id)}
              </div>
              <div className="deposit-resubmission-summary-rows">
                <div>
                  <span>Montant</span>
                  <strong className="deposit-resubmission-amount">{formatMoney(deposit.amount, currency)}</strong>
                </div>
                <div>
                  <span>État</span>
                  <strong className="deposit-resubmission-failure">{getStatusLabel(deposit.status)}</strong>
                </div>
                <div>
                  <span>Date</span>
                  <time dateTime={deposit.createdAt}>{formatDateTime(deposit.createdAt)}</time>
                </div>
              </div>
            </article>

            <form className="deposit-resubmission-form" onSubmit={handleSubmit}>
              <h2>Description du paiement</h2>
              <div className="deposit-resubmission-form-content">
                <label htmlFor="deposit-resubmission-description">Description obligatoire</label>
                <Textarea
                  id="deposit-resubmission-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH}
                  placeholder="Décrivez le paiement effectué…"
                  required
                  data-testid="input-deposit-resubmission-description"
                />
                <div className="deposit-resubmission-count">
                  {description.length}/{MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH}
                </div>

                <label className="deposit-resubmission-capture-label">Capture du paiement obligatoire</label>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => void handleImageChange(event)}
                  data-testid="input-deposit-resubmission-image"
                />
                <div className="deposit-resubmission-upload-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    disabled={isReadingImage}
                    data-testid="button-upload-deposit-resubmission"
                  >
                    {isReadingImage
                      ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      : <ImagePlus className="mr-2 h-4 w-4" />}
                    Choisir une capture
                  </Button>
                  <span>PNG, JPEG ou WebP · 3 Mo maximum</span>
                  {screenshot && (
                    <Button type="button" variant="ghost" onClick={() => {
                      setScreenshot("");
                      if (inputRef.current) inputRef.current.value = "";
                    }}>
                      <X className="mr-2 h-4 w-4" />
                      Retirer
                    </Button>
                  )}
                </div>
                {screenshot && (
                  <img className="deposit-resubmission-preview" src={screenshot} alt="Aperçu de la capture du paiement" />
                )}
              </div>
              <Button
                type="submit"
                className="deposit-resubmission-submit"
                disabled={submitMutation.isPending || isReadingImage}
                data-testid="button-submit-deposit-resubmission"
              >
                {submitMutation.isPending && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                Confirmer la soumission
              </Button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

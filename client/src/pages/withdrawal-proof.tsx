import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRoute, useLocation, Link } from "wouter";
import { ChevronLeft, ImagePlus, Loader2, X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getCountryByCode } from "@/lib/countries";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import {
  MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH,
  MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH,
} from "@shared/withdrawal-proof";
import "./withdrawal-proof.css";

interface Withdrawal {
  id: number;
  amount: string | number;
  netAmount?: string | number;
  status: string;
  createdAt: string;
  proofSubmitted?: boolean;
}

const MAX_IMAGE_FILE_SIZE = 1_000_000;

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
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    throw new Error("La capture ne peut pas dépasser 1 Mo.");
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (
        typeof reader.result !== "string" ||
        reader.result.length > MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH
      ) {
        reject(new Error("La capture est trop volumineuse."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("Impossible de lire cette capture."));
    reader.readAsDataURL(file);
  });
}

export default function WithdrawalProofPage() {
  const [, params] = useRoute("/withdrawal-proof/:withdrawalId");
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [comment, setComment] = useState("");
  const [screenshot, setScreenshot] = useState("");
  const [isReadingImage, setIsReadingImage] = useState(false);
  const withdrawalId = Number(params?.withdrawalId);
  const { data: withdrawals = [], isLoading, isError, refetch } = useQuery<Withdrawal[]>({
    queryKey: ["/api/withdrawals/history"],
    enabled: Number.isSafeInteger(withdrawalId) && withdrawalId > 0,
  });
  const withdrawal = withdrawals.find((item) => item.id === withdrawalId);
  const currencyInfo = user ? getCountryByCode(user.country) : null;
  const currency = currencyInfo?.currency === "XOF" || currencyInfo?.currency === "XAF"
    ? "FCFA"
    : currencyInfo?.currency || "FCFA";

  const submitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/withdrawals/${withdrawalId}/proof`, {
        comment,
        screenshot,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Impossible de publier la preuve.");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawals/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawal-proofs"] });
      toast({ title: "Preuve envoyée", description: "Votre preuve de retrait apparaîtra dans la galerie après validation par l’administration." });
      navigate("/proof");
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
    if (!comment.trim()) {
      toast({ title: "Commentaire requis", description: "Ajoutez un commentaire avant l’envoi.", variant: "destructive" });
      return;
    }
    if (!screenshot) {
      toast({ title: "Capture requise", description: "Ajoutez la capture du retrait reçu.", variant: "destructive" });
      return;
    }
    submitMutation.mutate();
  };

  const title = "Ajouter un commentaire";

  return (
    <main className="withdrawal-proof-page">
      <header className="withdrawal-proof-header">
        <Link href="/withdrawal-history" className="withdrawal-proof-back" aria-label="Retour à l’historique des retraits">
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </Link>
        <h1>{title}</h1>
        <span className="withdrawal-proof-header-spacer" aria-hidden="true" />
      </header>

      <section className="withdrawal-proof-content">
        {isLoading ? (
          <div className="withdrawal-proof-status" role="status" aria-label="Chargement du retrait">
            <Loader2 className="h-8 w-8 animate-spin text-[#15975a]" />
          </div>
        ) : isError ? (
          <div className="withdrawal-proof-status withdrawal-proof-status--message" role="alert">
            <p>Impossible de charger ce retrait.</p>
            <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
          </div>
        ) : !withdrawal ? (
          <div className="withdrawal-proof-status withdrawal-proof-status--message" role="alert">
            <p>Retrait introuvable dans votre historique.</p>
            <Link href="/withdrawal-history">Retour à l’historique</Link>
          </div>
        ) : !["approved", "completed"].includes(withdrawal.status.toLowerCase()) ? (
          <div className="withdrawal-proof-status withdrawal-proof-status--message" role="alert">
            <p>La preuve est disponible uniquement pour un retrait validé.</p>
            <Link href="/withdrawal-history">Retour à l’historique</Link>
          </div>
        ) : withdrawal.proofSubmitted ? (
          <div className="withdrawal-proof-status withdrawal-proof-status--message">
            <p>Une preuve a déjà été publiée pour ce retrait.</p>
            <Link href="/proof">Voir la page Preuve</Link>
          </div>
        ) : (
          <>
            <article className="withdrawal-proof-summary" aria-label="Retrait sélectionné">
              <div className="withdrawal-proof-order">
                Numéro de commande : {getTransactionOrderNumber("withdrawal", withdrawal.id)}
              </div>
              <div className="withdrawal-proof-summary-rows">
                <div><span>Montant</span><strong className="withdrawal-proof-amount">{formatMoney(withdrawal.amount, currency)}</strong></div>
                <div><span>État</span><strong className="withdrawal-proof-success">Réussi</strong></div>
                <div><span>Date</span><time dateTime={withdrawal.createdAt}>{formatDateTime(withdrawal.createdAt)}</time></div>
              </div>
            </article>

            <form className="withdrawal-proof-form" onSubmit={handleSubmit}>
              <h2>Publier un commentaire</h2>
              <div className="withdrawal-proof-form-content">
                <label htmlFor="withdrawal-proof-comment">Votre commentaire</label>
                <Textarea
                  id="withdrawal-proof-comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH}
                  placeholder="Écrivez votre commentaire…"
                  required
                  data-testid="input-withdrawal-proof-comment"
                />
                <div className="withdrawal-proof-count">
                  {comment.length}/{MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH}
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => void handleImageChange(event)}
                  data-testid="input-withdrawal-proof-image"
                />
                <div className="withdrawal-proof-upload-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    disabled={isReadingImage}
                    data-testid="button-upload-withdrawal-proof"
                  >
                    {isReadingImage
                      ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      : <ImagePlus className="mr-2 h-4 w-4" />}
                    Ajouter la capture
                  </Button>
                  <span>PNG, JPEG ou WebP · 1 Mo maximum</span>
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
                  <img className="withdrawal-proof-preview" src={screenshot} alt="Aperçu de la capture du retrait reçu" />
                )}
              </div>
              <Button
                type="submit"
                className="withdrawal-proof-submit"
                disabled={submitMutation.isPending || isReadingImage}
                data-testid="button-submit-withdrawal-proof"
              >
                {submitMutation.isPending && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                Confirmer l’envoi
              </Button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

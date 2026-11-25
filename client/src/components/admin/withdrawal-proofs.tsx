import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, ImageIcon, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

interface PendingWithdrawalProof {
  id: number;
  userId: number;
  userName: string;
  comment: string;
  screenshot: string;
  createdAt: string;
}

export default function AdminWithdrawalProofs() {
  const { toast } = useToast();
  const [rewards, setRewards] = useState<Record<number, string>>({});
  const [processingId, setProcessingId] = useState<number | null>(null);

  const {
    data: proofs = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<PendingWithdrawalProof[]>({
    queryKey: ["/api/admin/withdrawal-proofs"],
    queryFn: async () => {
      const response = await fetch("/api/admin/withdrawal-proofs", { credentials: "include" });
      if (!response.ok) throw new Error("Impossible de charger les preuves en attente.");
      return response.json();
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({
      id,
      decision,
      rewardAmount,
    }: {
      id: number;
      decision: "approve" | "reject";
      rewardAmount?: number;
    }) => {
      setProcessingId(id);
      const response = await apiRequest(
        "POST",
        `/api/admin/withdrawal-proofs/${id}/${decision}`,
        decision === "approve" ? { rewardAmount } : {},
      );
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Impossible de traiter cette preuve.");
      }
      return { decision, data: await response.json() };
    },
    onSuccess: ({ decision }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawal-proofs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: decision === "approve" ? "Preuve validée" : "Preuve rejetée",
        description: decision === "approve"
          ? "La récompense a été créditée au solde de l’utilisateur."
          : "La preuve ne sera pas publiée.",
      });
    },
    onError: (error: Error) => toast({
      title: "Action impossible",
      description: error.message,
      variant: "destructive",
    }),
    onSettled: () => setProcessingId(null),
  });

  const approve = (proof: PendingWithdrawalProof) => {
    const rewardAmount = Number(rewards[proof.id]);
    if (!Number.isSafeInteger(rewardAmount) || rewardAmount < 1 || rewardAmount > 10_000_000) {
      toast({
        title: "Montant invalide",
        description: "Saisissez une récompense entière entre 1 et 10 000 000 FCFA.",
        variant: "destructive",
      });
      return;
    }
    reviewMutation.mutate({ id: proof.id, decision: "approve", rewardAmount });
  };

  const reject = (proof: PendingWithdrawalProof) => {
    if (window.confirm("Rejeter cette capture ? Elle ne sera pas publiée dans la galerie.")) {
      reviewMutation.mutate({ id: proof.id, decision: "reject" });
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="admin-withdrawal-proofs-title">
      <div>
        <h2 id="admin-withdrawal-proofs-title" className="text-lg font-semibold">
          Preuves de retrait à vérifier
        </h2>
        <p className="text-sm text-muted-foreground">
          Validez une capture et définissez la récompense à créditer, ou rejetez-la.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-sm text-muted-foreground">Impossible de charger les preuves en attente.</p>
            <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
          </CardContent>
        </Card>
      ) : proofs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <ImageIcon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">Aucune preuve en attente</p>
            <p className="text-sm text-muted-foreground">Les nouvelles captures envoyées apparaîtront ici.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {proofs.map((proof) => (
            <Card key={proof.id}>
              <CardContent className="space-y-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{proof.userName}</p>
                    <p className="text-xs text-muted-foreground">
                      Compte #{proof.userId} · {new Date(proof.createdAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <Badge variant="secondary">En attente</Badge>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm">{proof.comment}</p>

                <a
                  href={proof.screenshot}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Ouvrir la capture de ${proof.userName}`}
                  className="block overflow-hidden rounded-lg border bg-muted"
                >
                  <img
                    src={proof.screenshot}
                    alt={`Capture de retrait soumise par ${proof.userName}`}
                    className="mx-auto max-h-[520px] w-full object-contain"
                    loading="lazy"
                  />
                </a>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
                  <label className="space-y-1 text-sm font-medium">
                    Récompense à créditer (FCFA)
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={10_000_000}
                      step={1}
                      value={rewards[proof.id] ?? ""}
                      onChange={(event) =>
                        setRewards((current) => ({ ...current, [proof.id]: event.target.value }))
                      }
                      placeholder="Saisir un montant"
                      aria-label={`Récompense pour la preuve de ${proof.userName}`}
                      data-testid={`input-proof-reward-${proof.id}`}
                    />
                  </label>
                  <Button
                    onClick={() => approve(proof)}
                    disabled={processingId !== null}
                    data-testid={`button-approve-proof-${proof.id}`}
                  >
                    {processingId === proof.id && reviewMutation.variables?.decision === "approve"
                      ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      : <Check className="mr-2 h-4 w-4" />}
                    Valider et créditer
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => reject(proof)}
                    disabled={processingId !== null}
                    data-testid={`button-reject-proof-${proof.id}`}
                  >
                    {processingId === proof.id && reviewMutation.variables?.decision === "reject"
                      ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      : <X className="mr-2 h-4 w-4" />}
                    Rejeter
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

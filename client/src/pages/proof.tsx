import { ChevronLeft, Loader2 } from "lucide-react";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import EmptyState from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import "./withdrawal-proof.css";

interface PublishedProof {
  id: number;
  comment: string;
  screenshot: string;
  maskedPhone: string;
  createdAt: string;
}

interface PublishedProofPage {
  items: PublishedProof[];
  hasMore: boolean;
}

function formatProofDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export default function ProofPage() {
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery<PublishedProofPage>({
    queryKey: ["/api/withdrawal-proofs"],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const response = await fetch(`/api/withdrawal-proofs?offset=${pageParam}`, {
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Impossible de charger les preuves.");
      }
      return response.json() as Promise<PublishedProofPage>;
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.reduce((count, page) => count + page.items.length, 0) : undefined,
  });
  const proofs = data?.pages.flatMap((page) => page.items) ?? [];
  const isFixedState = isLoading || isError || proofs.length === 0;

  return (
    <main className={`withdrawal-proof-page proof-feed-page${isFixedState ? " proof-feed-page--fixed" : ""}`}>
      <header className="withdrawal-proof-header">
        <Link href="/" className="withdrawal-proof-back" aria-label="Retour à l’accueil">
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </Link>
        <h1>Preuve</h1>
        <span className="withdrawal-proof-header-spacer" aria-hidden="true" />
      </header>

      <section className="withdrawal-proof-content proof-feed-content" aria-label="Captures et commentaires publiés">
        {isLoading ? (
          <div className="withdrawal-proof-status" role="status" aria-label="Chargement des preuves">
            <Loader2 className="h-8 w-8 animate-spin text-[#15975a]" />
          </div>
        ) : isError ? (
          <div className="withdrawal-proof-status withdrawal-proof-status--message" role="alert">
            <p>Impossible de charger les preuves.</p>
            <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
          </div>
        ) : proofs.length === 0 ? (
          <EmptyState className="proof-feed-empty" fixedPage>
            <p>Aucune preuve publiée pour le moment.</p>
          </EmptyState>
        ) : (
          <div className="proof-feed-list">
            {proofs.map((proof) => (
              <article className="proof-feed-card" key={proof.id}>
                <div className="proof-feed-meta">
                  <img className="proof-feed-logo" src="/bcb-farm-logo.png" alt="" aria-hidden="true" />
                  <span className="proof-feed-phone">{proof.maskedPhone}</span>
                  <time className="proof-feed-date" dateTime={proof.createdAt}>
                    {formatProofDate(proof.createdAt)}
                  </time>
                </div>
                <p className="proof-feed-comment">{proof.comment}</p>
                <button
                  type="button"
                  className="proof-feed-image-trigger"
                  onClick={() => setExpandedImage(proof.screenshot)}
                  aria-label="Afficher la capture d’écran en grand"
                >
                  <img
                    className="proof-feed-image"
                    src={proof.screenshot}
                    alt="Capture d’écran reçue"
                    loading="lazy"
                  />
                </button>
              </article>
            ))}
            {hasNextPage && (
              <Button
                type="button"
                className="proof-feed-more"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                data-testid="button-load-more-proofs"
              >
                {isFetchingNextPage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Afficher les preuves suivantes
              </Button>
            )}
          </div>
        )}
      </section>
      <Dialog
        open={expandedImage !== null}
        onOpenChange={(open) => {
          if (!open) setExpandedImage(null);
        }}
      >
        <DialogContent
          className="proof-feed-lightbox"
          overlayClassName="proof-feed-lightbox-overlay"
          closeLabel="Fermer la capture"
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Capture d’écran agrandie</DialogTitle>
          {expandedImage && (
            <img
              className="proof-feed-lightbox-image"
              src={expandedImage}
              alt="Capture d’écran agrandie"
            />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

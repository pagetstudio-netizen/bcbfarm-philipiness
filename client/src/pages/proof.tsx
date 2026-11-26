import { ChevronLeft, Loader2 } from "lucide-react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import EmptyState from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import "./withdrawal-proof.css";

interface PublishedProof {
  id: number;
  comment: string;
  screenshot: string;
}

interface PublishedProofPage {
  items: PublishedProof[];
  hasMore: boolean;
}

export default function ProofPage() {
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
                <img
                  className="proof-feed-image"
                  src={proof.screenshot}
                  alt="Capture d’écran reçue"
                  loading="lazy"
                />
                <p className="proof-feed-comment">{proof.comment}</p>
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
    </main>
  );
}

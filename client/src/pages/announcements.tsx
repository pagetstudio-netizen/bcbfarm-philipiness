import { ChevronLeft, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import EmptyState from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import type { AnnouncementPost } from "@shared/announcements";
import "./announcements.css";

function formatDate(value: string) {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AnnouncementsPage() {
  const [, navigate] = useLocation();
  const {
    data: announcements = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<AnnouncementPost[]>({
    queryKey: ["/api/announcements"],
  });
  const isFixedState = isLoading || isError || announcements.length === 0;

  return (
    <main className={`announcements-page${isFixedState ? " announcements-page--fixed" : ""}`}>
      <header className="announcements-header">
        <button
          type="button"
          className="announcements-back"
          onClick={() => navigate("/account")}
          aria-label="Retour au compte"
          data-testid="button-back-announcements"
        >
          <ChevronLeft aria-hidden="true" size={25} strokeWidth={2.5} />
        </button>
        <h1>Annonce</h1>
        <span className="announcements-header-spacer" aria-hidden="true" />
      </header>

      <section className="announcements-content" aria-label="Annonces">
        {isLoading ? (
          <div className="announcements-status" role="status" aria-label="Chargement des annonces">
            <Loader2 className="h-8 w-8 animate-spin text-[#16845b]" />
          </div>
        ) : isError ? (
          <div className="announcements-status announcements-status--message" role="alert">
            <p>Impossible de charger les annonces.</p>
            <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
          </div>
        ) : announcements.length === 0 ? (
          <EmptyState className="announcements-empty" fixedPage>
            <p>Aucune annonce pour le moment.</p>
          </EmptyState>
        ) : (
          <div className="announcements-feed">
            {announcements.map((announcement) => (
              <article className="announcement-card" key={announcement.id} data-testid={`announcement-${announcement.id}`}>
                {announcement.image && (
                  <img className="announcement-image" src={announcement.image} alt="" loading="lazy" />
                )}
                <div className="announcement-copy">
                  <div className="announcement-heading">
                    <h2>{announcement.title}</h2>
                    <time dateTime={announcement.updatedAt}>{formatDate(announcement.updatedAt)}</time>
                  </div>
                  <div className="announcement-body">
                    {announcement.body.split(/\n\s*\n/).map((paragraph, index) => (
                      <p key={`${announcement.id}-${index}`}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

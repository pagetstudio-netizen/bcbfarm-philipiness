import { useLocation } from "wouter";
import { ChevronLeft } from "lucide-react";
import { newsArticles, newsFaq, newsFeed } from "@/data/bcb-farm-news";
import "./bcb-farm-news.css";

function NewsHeader({
  title,
  isList,
  onBack,
}: {
  title: string;
  isList: boolean;
  onBack: () => void;
}) {
  return (
    <header className="bcb-news-header">
      <button
        type="button"
        className="bcb-news-back"
        onClick={onBack}
        aria-label={isList ? "Retour à l’accueil" : "Retour aux nouvelles"}
      >
        <ChevronLeft aria-hidden="true" size={25} strokeWidth={2.5} />
      </button>
      <h1>{title}</h1>
      <span className="bcb-news-header-spacer" aria-hidden="true" />
    </header>
  );
}

function formatViews(views: number) {
  return views.toLocaleString("fr-FR");
}

export default function BcbFarmNewsPage() {
  const [location, navigate] = useLocation();
  const currentPath = location.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  const slug = currentPath.startsWith("/news/") ? currentPath.slice("/news/".length) : "";
  const isList = currentPath === "/news";
  const isFaq = slug === "faq";
  const article = newsArticles.find((item) => item.slug === slug);
  const headerTitle = isList
    ? "nouvelles"
    : isFaq
      ? "Questions/Réponses fréquemment posées"
      : article?.headerTitle || "nouvelles";

  const handleBack = () => {
    navigate(isList ? "/" : "/news");
  };

  return (
    <main className={`bcb-news-page ${isList ? "bcb-news-page--list" : "bcb-news-page--reading"}`}>
      <NewsHeader title={headerTitle} isList={isList} onBack={handleBack} />

      {isList ? (
        <section className="bcb-news-feed" aria-label="Toutes les nouvelles">
          {newsFeed.map((item) => (
            <button
              type="button"
              className="bcb-news-card"
              key={item.slug}
              onClick={() => navigate(`/news/${item.slug}`)}
            >
              <img
                src={item.image}
                alt=""
                className="bcb-news-card-image"
                loading="lazy"
              />
              <span className="bcb-news-card-title">{item.title}</span>
              {item.views !== undefined && (
                <span className="bcb-news-card-views">Vue : {formatViews(item.views)}</span>
              )}
            </button>
          ))}
        </section>
      ) : isFaq ? (
        <section className="bcb-news-faq" aria-label="Questions et réponses">
          {newsFaq.map(({ question, answerHeading, answer }) => (
            <article className="bcb-news-faq-item" key={question}>
              <h2>
                <img src="/bcb-farm-logo.png" alt="" aria-hidden="true" />
                <span>{question}</span>
              </h2>
              <div className="bcb-news-faq-answer">
                <h3>{answerHeading || question}</h3>
                <p>{answer}</p>
              </div>
            </article>
          ))}
        </section>
      ) : article ? (
        <article className="bcb-news-article">
          <figure className={`bcb-news-article-cover bcb-news-article-cover--${article.slug}`}>
            <img src={article.image} alt="" />
            <figcaption>{article.headline}</figcaption>
          </figure>
          <div className="bcb-news-article-copy">
            {article.paragraphs.map((paragraph, index) => (
              <p key={`${article.slug}-${index}`}>{paragraph}</p>
            ))}
          </div>
        </article>
      ) : (
        <p className="bcb-news-not-found">Cette nouvelle est introuvable.</p>
      )}
    </main>
  );
}

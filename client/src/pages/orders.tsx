import { useMemo } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import type { Product } from "@shared/schema";
import EmptyState from "@/components/empty-state";
import { getCountryByCode } from "@/lib/countries";
import { getScotgoldProductImage } from "@/lib/john-deere-assets";
import "./orders.css";

interface PurchasedProduct {
  id: number;
  productId: number;
  purchasedAt: string;
  daysRemaining: number;
  totalEarned: string | number;
  totalReturn?: string | number;
  status: "active" | "completed" | string;
  product: Product | null;
}

function amount(value: string | number | null | undefined) {
  const number = Number(value);
  return Math.round(Number.isFinite(number) ? number : 0).toLocaleString("fr-FR");
}

function purchaseDate(value: string | null | undefined) {
  if (!value) return "Date indisponible";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date indisponible";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date).replaceAll("/", "-");
}

function hoursSince(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 3_600_000));
}

function PurchasedProductCard({ item, currencyLabel }: { item: PurchasedProduct; currencyLabel: string }) {
  const product = item.product;
  const name = product?.name?.trim() || "Produit acheté";
  const cycleDays = Math.max(0, Number(product?.cycleDays) || 0);
  const daysRemaining = Math.max(0, Number(item.daysRemaining) || 0);
  const daysCompleted = Math.min(cycleDays, Math.max(0, cycleDays - daysRemaining));
  const dailyEarnings = product?.dailyEarnings ?? 0;
  const totalReturn = item.totalReturn ?? product?.totalReturn ?? 0;
  const purchasePrice = product?.price ?? 0;
  const totalEarned = item.totalEarned ?? 0;
  const isActive = item.status === "active";
  const imageUrl = getScotgoldProductImage(
    product?.imageUrl,
    product?.id ?? item.productId,
    name,
  );

  return (
    <article className="orders-product-card" data-testid={`order-card-${item.id}`}>
      <div className="orders-product-main">
        <time className="orders-purchase-date" dateTime={item.purchasedAt}>
          {purchaseDate(item.purchasedAt)}
        </time>

        <div className="orders-metrics" aria-label="Détails financiers du produit">
          <div className="orders-metric">
            <strong>{amount(dailyEarnings)} <small>{currencyLabel}</small></strong>
            <span>Gain quotidien</span>
          </div>
          <div className="orders-metric">
            <strong>{amount(totalReturn)} <small>{currencyLabel}</small></strong>
            <span>Gain total prévu</span>
          </div>
          <div className="orders-metric">
            <strong>{amount(purchasePrice)} <small>{currencyLabel}</small></strong>
            <span>Prix d’achat</span>
          </div>
        </div>

        <div className="orders-product-details">
          <div className="orders-product-image">
            <img
              src={imageUrl}
              alt={name}
              loading="lazy"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = getScotgoldProductImage(
                  null,
                  product?.id ?? item.productId,
                  name,
                );
              }}
            />
          </div>
          <div className="orders-product-copy">
            <h2>{name}</h2>
            <p className={`orders-status ${isActive ? "is-active" : "is-completed"}`}>
              {isActive ? `En cours depuis ${amount(hoursSince(item.purchasedAt))} heures` : "Cycle terminé"}
            </p>
          </div>
          <span className={`orders-status-badge ${isActive ? "is-active" : "is-completed"}`}>
            {isActive ? "En cours" : "Terminé"}
          </span>
        </div>
      </div>

      <footer className="orders-product-footer">
        <span>Durée : {daysCompleted} / {cycleDays} jours</span>
        <span>Gains cumulés : {amount(totalEarned)} {currencyLabel}</span>
      </footer>
    </article>
  );
}

export default function OrdersPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const {
    data: userProducts,
    isLoading,
    isError,
    refetch,
  } = useQuery<PurchasedProduct[]>({
    queryKey: ["/api/user/products"],
  });

  const purchases = useMemo(
    () => [...(userProducts ?? [])].sort(
      (first, second) => new Date(second.purchasedAt).getTime() - new Date(first.purchasedAt).getTime(),
    ),
    [userProducts],
  );

  if (!user) return null;
  const currency = getCountryByCode(user.country)?.currency || "XOF";
  const currencyLabel = /^(XOF|XAF|FCFA)$/i.test(currency) ? "FCFA" : currency;

  return (
    <main className="orders-page">
      <div className="orders-screen">
        <header className="orders-header">
          <button
            type="button"
            className="orders-back"
            onClick={() => navigate("/")}
            aria-label="Retour à l’accueil"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Mes produits</h1>
          <span aria-hidden="true" />
        </header>

        <section className="orders-product-list" aria-label="Produits achetés">
          {isLoading ? (
            <div className="orders-loading" role="status" aria-label="Chargement des produits achetés">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Chargement de vos produits…</span>
            </div>
          ) : isError ? (
            <div className="orders-error" role="alert">
              <p>Impossible de charger vos produits achetés.</p>
              <button type="button" onClick={() => void refetch()}>Réessayer</button>
            </div>
          ) : purchases.length ? (
            purchases.map((item) => (
              <PurchasedProductCard key={item.id} item={item} currencyLabel={currencyLabel} />
            ))
          ) : (
            <EmptyState className="orders-empty" fixedPage>
              <p>Vous n’avez pas encore acheté de produit.</p>
            </EmptyState>
          )}
        </section>
      </div>
    </main>
  );
}

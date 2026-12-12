import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import EmptyState from "@/components/empty-state";
import { getCountryByCode } from "@/lib/countries";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import type { Product } from "@shared/schema";

import { getScotgoldProductDisplayName, getScotgoldProductImage } from "@/lib/john-deere-assets";
import "./my-products.css";

interface UserProduct {
  id: number;
  purchasedAt: string;
  daysRemaining: number;
  totalEarned: string | number;
  prepaidEarnings?: string | number;
  totalReturn?: string | number;
  status: string;
  product: Product | null;
}

function getPurchasedProductImage(
  imageUrl: string | null | undefined,
  productId: number,
  productName: string,
) {
  return getScotgoldProductImage(imageUrl, productId, productName);
}

export default function MyProductsPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const {
    data: userProducts,
    isLoading: loadingUserProducts,
    isError: productsError,
    refetch: refetchProducts,
  } = useQuery<UserProduct[]>({
    queryKey: ["/api/user/products"],
  });

  if (!user) return null;

  const country = getCountryByCode(user.country);
  const currencyLabel = country?.currency || "PHP";
  const allUserProducts = userProducts || [];
  const formatAmount = (amount: number | string | null | undefined) => {
    const value = Number(amount);
    return Math.round(Number.isFinite(value) ? value : 0).toLocaleString("en-PH");
  };
  const formatCurrency = (amount: number | string | null | undefined) =>
    `${currencyLabel} ${formatAmount(amount)}`;

  const formatPurchaseDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-PH", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(d);
  };

  return (
    <main className="products-reference">
      <div className="products-screen">
        <header className="products-header">
          <button
            type="button"
            className="products-back"
            onClick={() => navigate("/")}
            aria-label="Back to home"
          >
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </button>
          <h1>Gains</h1>
          <span className="products-header-spacer" aria-hidden="true" />
        </header>

        <section className="product-list" aria-label="Purchased products">
          {loadingUserProducts ? (
            <div className="products-loading" role="status" aria-label="Loading products">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : productsError ? (
            <div className="products-error" role="alert">
              <p>Could not load your purchased products.</p>
              <button
                className="products-retry"
                type="button"
                onClick={() => void refetchProducts()}
              >
                Try again
              </button>
            </div>
          ) : allUserProducts.length === 0 ? (
            <EmptyState className="products-empty" fixedPage>
              <p>No more records</p>
            </EmptyState>
          ) : (
            allUserProducts.map((up, index) => {
              const cycleDays = Number(up.product?.cycleDays) || 60;
              const daysRemaining = Number(up.daysRemaining) || 0;
              const daysCompleted = Math.max(0, Math.min(cycleDays, cycleDays - daysRemaining));
              const earnedSoFar = Number(up.totalEarned || 0);
              const prepaidEarnings = Number(up.prepaidEarnings || 0);
              const totalReturn = Number(up.totalReturn ?? up.product?.totalReturn ?? 0);
              const remainingAtMaturity = Math.max(0, totalReturn - prepaidEarnings);
              const productName = up.product
                ? getScotgoldProductDisplayName(up.product.id, up.product.name)
                : "Purchased product";

              return (
                <article
                  key={up.id}
                  className="purchased-product-card"
                  data-testid={`my-product-card-${up.id}`}
                  aria-label={`Revenus du produit ${productName}`}
                >
                  <div className="product-card-main">
                    <time className="purchase-date" dateTime={up.purchasedAt}>
                      {formatPurchaseDate(up.purchasedAt)}
                    </time>

                    <div className="product-metrics">
                      <div className="product-metric">
                        <strong>{formatCurrency(up.product?.dailyEarnings || 0)}</strong>
                        <span>Calculated daily earnings</span>
                      </div>
                      <div className="product-metric">
                        <strong>{formatCurrency(earnedSoFar)}</strong>
                        <span>Accumulated earnings</span>
                      </div>
                    </div>

                    <div className="product-details">
                      <div className="product-image">
                        <img
                          src={getPurchasedProductImage(up.product?.imageUrl, up.product?.id ?? index + 1, productName)}
                          alt={productName}
                          onError={event => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = getScotgoldProductImage(null, up.product?.id ?? index + 1, productName);
                          }}
                        />
                      </div>
                      <div className="product-copy">
                        <h2 className="product-name">{productName}</h2>
                        <p className="product-duration">
                          Duration: {daysCompleted}/{cycleDays} days
                        </p>
                      </div>
                    </div>
                  </div>
                  <footer className="product-received">
                    {up.status === "active"
                      ? up.product?.productType === "stable"
                        ? `Remaining daily-cycle payout: ${formatCurrency(remainingAtMaturity)}`
                        : `Paid at maturity: ${formatCurrency(remainingAtMaturity)}`
                      : `Gains totaux du produit : ${formatCurrency(totalReturn)}`}
                    {prepaidEarnings > 0 && (
                      <span> · Already credited: {formatCurrency(prepaidEarnings)}</span>
                    )}
                  </footer>
                </article>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}

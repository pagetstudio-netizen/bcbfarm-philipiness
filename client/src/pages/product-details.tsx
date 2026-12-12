import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { Product } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { getScotgoldProductDisplayName, getScotgoldProductImage } from "@/lib/john-deere-assets";
import { getProductTitleParts } from "@/lib/product-title";
import { isProductStockFull } from "@shared/product-purchase-limit";
import { ProductPurchaseConfirmDialog } from "@/components/product-purchase-confirm-dialog";
import "./product-details.css";

type ProductWithClaimStatus = Omit<Product, "purchaseLimitPerUser"> & {
  canClaimFree?: boolean;
  stockCount?: number;
  purchaseLimitReached?: boolean;
  canPurchaseThisLaunch?: boolean;
};

const formatPHP = (amount: number) =>
  `${Math.round(amount).toLocaleString("en-PH")} PHP`;

export default function ProductDetailsPage() {
  const { user, refreshUser } = useAuth();
  const [, navigate] = useLocation();
  const [, routeParams] = useRoute("/products/:id");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const productId = Number(routeParams?.id);
  const validProductId = Number.isInteger(productId) && productId > 0;

  const {
    data: products = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<ProductWithClaimStatus[]>({
    queryKey: ["/api/products"],
    enabled: Boolean(user) && validProductId,
  });

  const product = products.find((item) => item.id === productId && item.isActive);

  const purchaseMutation = useMutation({
    mutationFn: async (selectedProduct: ProductWithClaimStatus) => {
      const endpoint = selectedProduct.isFree
        ? `/api/products/${selectedProduct.id}/claim-free`
        : `/api/products/${selectedProduct.id}/purchase`;
      const response = await apiRequest("POST", endpoint, {});
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "The purchase could not be completed.");
      }
      await response.json();
      return { isFree: Boolean(selectedProduct.isFree) };
    },
    onSuccess: async ({ isFree }) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/user/products"] });
      if (!isFree) await queryClient.invalidateQueries({ queryKey: ["/api/fortune-wheel/status"] });
      refreshUser();
      setConfirmationOpen(false);
      toast({
        title: isFree ? "Product claimed!" : "Product purchased!",
        description: isFree
          ? "The free product was added to your account."
          : product?.productType === "stable"
            ? "Earnings are credited every 24 hours."
            : "Activity product earnings are paid at maturity.",
      });
    },
    onError: (purchaseError: Error) => {
      setConfirmationOpen(false);
      toast({
        title: "Purchase failed",
        description: purchaseError.message,
        variant: "destructive",
      });
    },
  });

  if (!user) return null;

  if (isLoading) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-state">
          <Loader2 aria-label="Loading product" className="h-8 w-8 animate-spin text-[#367c2b]" />
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-state">
          <p>{error instanceof Error ? error.message : "Could not load this product."}</p>
          <button type="button" className="product-detail-state-button" onClick={() => refetch()}>
            Try again
          </button>
          <button type="button" className="product-detail-back-link" onClick={() => navigate("/")}>
            Back to products
          </button>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-state">
          <p>This product is not available.</p>
          <button type="button" className="product-detail-state-button" onClick={() => navigate("/")}>
            Back to products
          </button>
        </div>
      </main>
    );
  }

  const price = Number(product.price) || 0;
  const dailyEarnings = Number(product.dailyEarnings) || 0;
  const cycleDays = Number(product.cycleDays) || 0;
  const totalReturn = Number(product.totalReturn) || dailyEarnings * cycleDays;
  const displayName = getScotgoldProductDisplayName(product.id, product.name);
  const displayTitle = getProductTitleParts(displayName);
  const image = getScotgoldProductImage(product.imageUrl, product.id, product.name);
  const cannotClaimFree = Boolean(product.isFree && !product.canClaimFree);
  const stockFull = !product.isFree && isProductStockFull(product.stockLimit, product.stockCount || 0);
  const purchaseLimitReached = product.purchaseLimitReached === true;
  const launchAlreadyPurchased = product.productType === "activity" && product.canPurchaseThisLaunch === false;
  const purchaseBlocked = cannotClaimFree || stockFull || purchaseLimitReached || launchAlreadyPurchased;

  return (
    <main className="product-detail-page">
      <div className="product-detail-shell">
        <section className="product-detail-hero" aria-label={`${displayName} image`}>
          <img
            className="product-detail-image"
            src={image}
            alt={displayName}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = getScotgoldProductImage(null, product.id, product.name);
            }}
          />
          <button
            type="button"
            className="product-detail-back"
            onClick={() => navigate("/")}
            aria-label="Back to home"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </button>
        </section>

        <section className="product-detail-content">
          <h1 className="product-detail-title">
            <span>{displayTitle.title}</span>
            {displayTitle.subtitle && <small>{displayTitle.subtitle}</small>}
          </h1>

          <div className="product-detail-metrics" aria-label="Earnings details">
            <div className="product-detail-metric-row">
              <span>
                {product.isFree
                  ? "Daily bonus:"
                  : product.productType === "stable"
                    ? "Daily earnings:"
                    : "Calculated daily earnings:"}
              </span>
              <strong>{formatPHP(dailyEarnings)}</strong>
            </div>
            <div className="product-detail-metric-row">
              <span>
                {product.isFree
                  ? "Total earnings:"
                  : product.productType === "stable"
                    ? "Total earnings:"
                    : "Total earnings at maturity:"}
              </span>
              <strong>{formatPHP(totalReturn)}</strong>
            </div>
            <div className="product-detail-metric-row">
              <span>Duration:</span>
              <strong>{cycleDays} {cycleDays === 1 ? "day" : "days"}</strong>
            </div>
            {product.stockLimit != null && (
              <div className="product-detail-metric-row">
                <span>Available stock:</span>
                <strong>{Math.max(0, product.stockLimit - (product.stockCount || 0))} / {product.stockLimit}</strong>
              </div>
            )}
          </div>

          <p className="product-detail-note">
            {product.isFree
              ? "The free reward can be claimed according to the rules shown in the app."
              : product.productType === "stable"
                ? "Earnings are credited every 24 hours, up to the product's stated total return."
                : "Activity product earnings are credited at maturity."}
          </p>
        </section>
      </div>

      <div className="product-detail-purchase-bar">
        <div className="product-detail-purchase-inner">
          <div className="product-detail-price">
            <span>Purchase price:</span>
            <strong>{product.isFree ? "Free" : formatPHP(price)}</strong>
          </div>
          <button
            type="button"
            className="product-detail-buy"
            onClick={() => setConfirmationOpen(true)}
            disabled={purchaseBlocked || purchaseMutation.isPending}
          >
            {purchaseMutation.isPending
              ? "Processing…"
              : stockFull || purchaseLimitReached
                ? "Out of stock"
                : launchAlreadyPurchased
                  ? "Already purchased"
                  : cannotClaimFree
                    ? "Already claimed"
                    : product.isFree
                      ? "Claim"
                      : "Buy"}
          </button>
        </div>
      </div>

      <ProductPurchaseConfirmDialog
        open={confirmationOpen}
        onOpenChange={setConfirmationOpen}
        onConfirm={() => purchaseMutation.mutate(product)}
        message={
          product.isFree
            ? "Confirm that you want to claim this product?"
            : "Confirm that you want to buy this product?"
        }
        confirmLabel={purchaseMutation.isPending ? "Processing…" : "YES"}
        confirmDisabled={purchaseMutation.isPending || purchaseBlocked}
      />
    </main>
  );
}
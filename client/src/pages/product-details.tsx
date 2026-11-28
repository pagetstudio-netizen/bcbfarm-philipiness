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

const formatFcfa = (amount: number) =>
  `${Math.round(amount).toLocaleString("fr-FR")} FCFA`;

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
        throw new Error(data.message || "L'achat n'a pas pu être effectué.");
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
        title: isFree ? "Produit réclamé !" : "Produit acheté !",
        description: isFree
          ? "Votre produit gratuit a été ajouté à votre compte."
          : product?.productType === "stable"
            ? "Les gains sont crédités toutes les 24 heures."
            : "Les gains du produit d’activité sont versés à l’échéance.",
      });
    },
    onError: (purchaseError: Error) => {
      setConfirmationOpen(false);
      toast({
        title: "Achat impossible",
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
          <Loader2 aria-label="Chargement du produit" className="h-8 w-8 animate-spin text-[#367c2b]" />
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-state">
          <p>{error instanceof Error ? error.message : "Impossible de charger ce produit."}</p>
          <button type="button" className="product-detail-state-button" onClick={() => refetch()}>
            Réessayer
          </button>
          <button type="button" className="product-detail-back-link" onClick={() => navigate("/")}>
            Retour aux produits
          </button>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-state">
          <p>Ce produit n'est pas disponible.</p>
          <button type="button" className="product-detail-state-button" onClick={() => navigate("/")}>
            Retour aux produits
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
        <section className="product-detail-hero" aria-label={`Image de ${displayName}`}>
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
            aria-label="Retour à l'accueil"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </button>
        </section>

        <section className="product-detail-content">
          <h1 className="product-detail-title">
            <span>{displayTitle.title}</span>
            {displayTitle.subtitle && <small>{displayTitle.subtitle}</small>}
          </h1>

          <div className="product-detail-metrics" aria-label="Détails des gains">
            <div className="product-detail-metric-row">
              <span>
                {product.isFree
                  ? "Bonus quotidien :"
                  : product.productType === "stable"
                    ? "Gain quotidien :"
                    : "Gain journalier calculé :"}
              </span>
              <strong>{formatFcfa(dailyEarnings)}</strong>
            </div>
            <div className="product-detail-metric-row">
              <span>
                {product.isFree
                  ? "Gain total :"
                  : product.productType === "stable"
                    ? "Gain total :"
                    : "Gain total à l’échéance :"}
              </span>
              <strong>{formatFcfa(totalReturn)}</strong>
            </div>
            <div className="product-detail-metric-row">
              <span>Durée :</span>
              <strong>{cycleDays} {cycleDays === 1 ? "jour" : "jours"}</strong>
            </div>
            {product.stockLimit != null && (
              <div className="product-detail-metric-row">
                <span>Places disponibles :</span>
                <strong>{Math.max(0, product.stockLimit - (product.stockCount || 0))} / {product.stockLimit}</strong>
              </div>
            )}
          </div>

          <p className="product-detail-note">
            {product.isFree
              ? "Le bonus gratuit peut être réclamé selon les règles affichées dans l’application."
              : product.productType === "stable"
                ? "Les gains sont crédités toutes les 24 heures, dans la limite du rendement total prévu pour le produit."
                : "Les gains du produit d’activité sont crédités à l’échéance."}
          </p>
        </section>
      </div>

      <div className="product-detail-purchase-bar">
        <div className="product-detail-purchase-inner">
          <div className="product-detail-price">
            <span>Prix d’achat :</span>
            <strong>{product.isFree ? "Gratuit" : formatFcfa(price)}</strong>
          </div>
          <button
            type="button"
            className="product-detail-buy"
            onClick={() => setConfirmationOpen(true)}
            disabled={purchaseBlocked || purchaseMutation.isPending}
          >
            {purchaseMutation.isPending
              ? "Traitement…"
              : stockFull || purchaseLimitReached
                ? "Stock épuisé"
                : launchAlreadyPurchased
                  ? "Déjà acheté"
                  : cannotClaimFree
                    ? "Déjà réclamé"
                    : product.isFree
                      ? "Réclamer"
                      : "Acheter"}
          </button>
        </div>
      </div>

      <ProductPurchaseConfirmDialog
        open={confirmationOpen}
        onOpenChange={setConfirmationOpen}
        onConfirm={() => purchaseMutation.mutate(product)}
        message={
          product.isFree
            ? "Confirmer la réclamation de ce produit ?"
            : "Confirmer l'achat de ce produit ?"
        }
        confirmLabel={purchaseMutation.isPending ? "Traitement…" : "OUI"}
        confirmDisabled={purchaseMutation.isPending || purchaseBlocked}
      />
    </main>
  );
}
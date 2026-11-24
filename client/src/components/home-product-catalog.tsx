import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getCountryByCode } from "@/lib/countries";
import type { Product } from "@shared/schema";
import { isProductStockFull } from "@shared/product-purchase-limit";
import { ProductPurchaseConfirmDialog } from "@/components/product-purchase-confirm-dialog";

type HomeProduct = Omit<Product, "purchaseLimitPerUser"> & {
  isOwned: boolean;
  canClaimFree: boolean;
  ownedCount?: number;
  stockCount?: number;
  purchaseLimitReached?: boolean;
  canPurchaseThisLaunch?: boolean;
};

const HOME_PRODUCT_IMAGES: Record<number, string> = {
  1: "/bcb-farm-home/products/vip-1.jpeg",
  2: "/bcb-farm-home/products/vip-2.jpeg",
  3: "/bcb-farm-home/products/vip-3.jpeg",
  4: "/bcb-farm-home/products/vip-4.jpeg",
  5: "/bcb-farm-home/products/vip-5.jpeg",
  6: "/bcb-farm-home/products/vip-6.jpeg",
  7: "/bcb-farm-home/products/vip-7.jpeg",
  8: "/bcb-farm-home/products/vip-8.jpeg",
};

const HOME_VIP_ICONS: Record<number, string> = {
  0: "/bcb-farm-home/icons/vip-0.png",
  1: "/bcb-farm-home/icons/vip-1.png",
  2: "/bcb-farm-home/icons/vip-2.png",
  3: "/bcb-farm-home/icons/vip-3.png",
  4: "/bcb-farm-home/icons/vip-4.png",
  5: "/bcb-farm-home/icons/vip-5.png",
  6: "/bcb-farm-home/icons/vip-6.png",
  7: "/bcb-farm-home/icons/vip-7.png",
  8: "/bcb-farm-home/icons/vip-8.png",
};

function getVipLevel(name: string | null | undefined) {
  const match = name?.match(/\bVIP\s*(\d+)\b/i);
  return match ? Number(match[1]) : null;
}

function formatMoney(value: number | string | null | undefined, currency: string) {
  const amount = Number(value ?? 0);
  return `${Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString("fr-FR")} ${currency}`;
}

export default function HomeProductCatalog() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [confirmProduct, setConfirmProduct] = useState<HomeProduct | null>(null);
  const [confirmIsFree, setConfirmIsFree] = useState(false);
  const productsQuery = useQuery<HomeProduct[]>({ queryKey: ["/api/products"] });

  const purchaseMutation = useMutation({
    mutationFn: async ({ productId, isFree }: { productId: number; isFree: boolean }) => {
      const endpoint = isFree
        ? `/api/products/${productId}/claim-free`
        : `/api/products/${productId}/purchase`;
      const response = await apiRequest("POST", endpoint, {});
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible de traiter ce produit.");
      }
      return { result: await response.json(), isFree };
    },
    onSuccess: ({ isFree }) => {
      void queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      void queryClient.invalidateQueries({ queryKey: ["/api/user/products"] });
      void refreshUser();
      setConfirmProduct(null);
      setConfirmIsFree(false);
      toast({
        title: isFree ? "Produit réclamé" : "Produit acheté",
        description: isFree ? "Votre produit a été ajouté à vos commandes." : "Votre achat a été enregistré.",
      });
    },
    onError: (error: Error) => {
      setConfirmProduct(null);
      setConfirmIsFree(false);
      toast({ title: "Achat impossible", description: error.message, variant: "destructive" });
    },
  });

  const products = productsQuery.data ?? [];
  const countryCurrency = getCountryByCode(user?.country ?? "")?.currency || "FCFA";
  const currency = /^(XOF|XAF|FCFA)$/i.test(countryCurrency) ? "FCFA" : countryCurrency;

  return (
    <section className="bcb-catalog" aria-label="Catalogue des produits">
      {productsQuery.isLoading ? (
        <div className="bcb-product-list" aria-label="Chargement des produits">
          {Array.from({ length: 2 }, (_, index) => (
            <div className="bcb-product-skeleton" key={index} />
          ))}
        </div>
      ) : productsQuery.isError ? (
        <div className="bcb-product-message" role="alert">
          <span>Impossible de charger les produits.</span>
          <button type="button" onClick={() => void productsQuery.refetch()}>Réessayer</button>
        </div>
      ) : products.length === 0 ? (
        <p className="bcb-product-message">Aucun produit disponible pour le moment.</p>
      ) : (
        <div className="bcb-product-list">
          {products.map((product) => {
            const vipLevel = getVipLevel(product.name);
            const productImage = (vipLevel !== null && HOME_PRODUCT_IMAGES[vipLevel])
              || product.imageUrl?.trim()
              || "/bcb-farm-home/banner-poultry.jpg";
            const stockFull = !product.isFree
              && isProductStockFull(product.stockLimit, product.stockCount || 0);
            const purchaseLimitReached = product.purchaseLimitReached === true;
            const launchAlreadyPurchased = !product.isFree
              && product.productType === "activity"
              && product.canPurchaseThisLaunch === false;
            const unavailable = product.isFree
              ? !product.canClaimFree
              : stockFull || purchaseLimitReached || launchAlreadyPurchased;

            return (
              <article className="bcb-product-card" key={product.id} data-testid={`home-product-${product.id}`}>
                <header className="bcb-product-card-heading">
                  <span className="bcb-product-tag">
                    {vipLevel !== null && HOME_VIP_ICONS[vipLevel] ? (
                      <img
                        className="bcb-product-vip-icon"
                        src={HOME_VIP_ICONS[vipLevel]}
                        alt={product.name || `VIP ${vipLevel}`}
                        title={product.name || `VIP ${vipLevel}`}
                      />
                    ) : (
                      product.name || "Produit"
                    )}
                  </span>
                  {unavailable && !product.isFree ? (
                    <span className="bcb-stock-badge bcb-stock-badge--empty">Stock épuisé</span>
                  ) : (
                    <span className="bcb-stock-badge">{product.isFree ? "Gratuit" : "Abierto"}</span>
                  )}
                </header>

                <div className="bcb-product-card-main">
                  <div className="bcb-product-image">
                    <img
                      src={productImage}
                      alt={product.name || "Produit BCB Farm"}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/bcb-farm-home/banner-poultry.jpg";
                      }}
                    />
                  </div>
                  <div className="bcb-product-metrics">
                    <div className="bcb-product-metric">
                      <strong>{product.isFree ? "Gratuit" : formatMoney(product.dailyEarnings, currency)}</strong>
                      <span>Revenu quotidien</span>
                    </div>
                    <div className="bcb-product-metric">
                      <strong>{product.isFree ? "—" : formatMoney(product.totalReturn, currency)}</strong>
                      <span>Revenu total</span>
                    </div>
                    <div className="bcb-product-metric">
                      <strong>{product.isFree ? "Gratuit" : formatMoney(product.price, currency)}</strong>
                      <span>Prix d’achat</span>
                    </div>
                    <div className="bcb-product-metric">
                      <strong>{Number(product.cycleDays) || 0} jours</strong>
                      <span>Durée</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="bcb-product-buy"
                  disabled={unavailable || purchaseMutation.isPending}
                  onClick={() => {
                    setConfirmIsFree(Boolean(product.isFree));
                    setConfirmProduct(product);
                  }}
                  data-testid={`home-product-buy-${product.id}`}
                >
                  {product.isFree
                    ? product.canClaimFree ? "Réclamer" : "Déjà réclamé"
                    : stockFull || purchaseLimitReached
                    ? "Stock épuisé"
                    : launchAlreadyPurchased
                      ? "Déjà acheté"
                      : `Investir · ${formatMoney(product.price, currency)}`}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {confirmProduct && (
        <ProductPurchaseConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setConfirmProduct(null);
              setConfirmIsFree(false);
            }
          }}
          message={confirmIsFree ? "Réclamer ce produit gratuit ?" : "Confirmer l’achat de ce produit ?"}
          confirmLabel={purchaseMutation.isPending ? "Traitement…" : confirmIsFree ? "RÉCLAMER" : "OUI"}
          onConfirm={() => purchaseMutation.mutate({ productId: confirmProduct.id, isFree: confirmIsFree })}
          confirmDisabled={
            purchaseMutation.isPending
            || (confirmIsFree
              ? !confirmProduct.canClaimFree
              : isProductStockFull(confirmProduct.stockLimit, confirmProduct.stockCount || 0)
                || confirmProduct.purchaseLimitReached === true
                || (confirmProduct.productType === "activity" && confirmProduct.canPurchaseThisLaunch === false))
          }
        />
      )}
    </section>
  );
}

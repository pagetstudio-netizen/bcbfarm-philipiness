import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getCountryByCode } from "@/lib/countries";
import type { Product } from "@shared/schema";
import EmptyState from "@/components/empty-state";
import { isProductStockFull } from "@shared/product-purchase-limit";
import { ProductPurchaseConfirmDialog } from "@/components/product-purchase-confirm-dialog";
import vipBadgeLv0 from "@assets/lv0_(1)_1795686773094.png";
import vipBadgeLv1 from "@assets/lv1_(1)_1795686773182.png";
import vipBadgeLv2 from "@assets/lv2_(1)_1795686773153.png";
import vipBadgeLv3 from "@assets/lv3_(1)_1795686773126.png";
import vipBadgeLv6 from "@assets/lv6_(1)_1795686773063.png";
import vipBadgeLv8 from "@assets/lv8_(1)_1795686772980.png";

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

const HOME_VIP_BADGE_IMAGES: Record<number, string> = {
  0: vipBadgeLv0,
  1: vipBadgeLv1,
  2: vipBadgeLv2,
  3: vipBadgeLv3,
  4: vipBadgeLv3,
  5: vipBadgeLv3,
  6: vipBadgeLv6,
  7: vipBadgeLv6,
  8: vipBadgeLv8,
};

const VIP_PRODUCT_DISPLAY_NAMES: Record<number, string> = {
  1: "Revenu des œufs (A)",
  2: "Revenu des œufs (B)",
  3: "Revenu des œufs (C)",
  4: "Revenu des œufs (D)",
  5: "Revenu des œufs (E)",
  6: "Revenu des œufs (F)",
  7: "Revenu des œufs (G)",
  8: "Revenu des œufs (H)",
};

function getVipLevel(name: string | null | undefined) {
  const match = name?.match(/\bVIP\s*(\d+)\b/i);
  const level = match ? Number(match[1]) : null;
  return level !== null && level > 0 ? level : null;
}

function formatAmount(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);
  return Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString("fr-FR");
}

function formatMoney(value: number | string | null | undefined, currency: string) {
  return `${formatAmount(value)} ${currency}`;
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
      if (!isFree) void queryClient.invalidateQueries({ queryKey: ["/api/fortune-wheel/status"] });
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
    <section className="bcb-catalog" aria-label="Catálogo de productos">
      {productsQuery.isLoading ? (
        <div className="bcb-product-list" aria-label="Cargando productos">
          {Array.from({ length: 2 }, (_, index) => (
            <div className="bcb-product-skeleton" key={index} />
          ))}
        </div>
      ) : productsQuery.isError ? (
        <div className="bcb-product-message" role="alert">
          <span>No se pudieron cargar los productos.</span>
          <button type="button" onClick={() => void productsQuery.refetch()}>Reintentar</button>
        </div>
      ) : products.length === 0 ? (
        <EmptyState className="bcb-product-message">
          <span>No hay productos disponibles por ahora.</span>
        </EmptyState>
      ) : (
        <div className="bcb-product-list">
          {products.map((product, productIndex) => {
            const vipLevel = getVipLevel(product.name) ?? productIndex + 1;
            const productDisplayName = VIP_PRODUCT_DISPLAY_NAMES[vipLevel] || product.name || `VIP${vipLevel}`;
            const vipBadgeImage = HOME_VIP_BADGE_IMAGES[vipLevel] ?? HOME_VIP_BADGE_IMAGES[0];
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
                  <span className="bcb-product-vip-badge" aria-label={`VIP${vipLevel}`}>
                    <img src={vipBadgeImage} alt="" aria-hidden="true" />
                    <span>VIP{vipLevel}</span>
                  </span>
                  <span className="bcb-product-name">{productDisplayName}</span>
                  <span className="bcb-stock-badge">Abierto</span>
                </header>

                <div className="bcb-product-card-main">
                  <div className="bcb-product-image">
                    <img
                      src={productImage}
                      alt={`${productDisplayName} VIP${vipLevel}`}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/bcb-farm-home/banner-poultry.jpg";
                      }}
                    />
                  </div>
                  <div className="bcb-product-details">
                    <div className="bcb-product-cycle">
                      <span>Cycle</span>
                      <strong>{Number(product.cycleDays) || 0} jours</strong>
                    </div>
                    <div className="bcb-product-revenue bcb-product-revenue--daily">
                      <span>Revenu quotidien</span>
                      {product.isFree ? (
                        <strong>Gratis</strong>
                      ) : (
                        <span className="bcb-product-money">
                          <strong>{formatAmount(product.dailyEarnings)}</strong>
                          <small>{currency}</small>
                        </span>
                      )}
                    </div>
                    <div className="bcb-product-revenue bcb-product-revenue--total">
                      <span>Revenu total</span>
                      {product.isFree ? (
                        <strong>—</strong>
                      ) : (
                        <span className="bcb-product-money">
                          <strong>{formatAmount(product.totalReturn)}</strong>
                          <small>{currency}</small>
                        </span>
                      )}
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
                    ? "Indisponible"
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

export function getProductTitleParts(name?: string | null) {
  const normalizedName = name?.trim() || "Produit";
  const match = normalizedName.match(
    /^(VIP[1-8])\s*[—–-]\s*(Revenu des œufs \([A-H]\))$/i,
  );

  if (!match) {
    return { title: normalizedName, subtitle: "" };
  }

  return {
    title: match[1].toUpperCase(),
    subtitle: match[2],
  };
}

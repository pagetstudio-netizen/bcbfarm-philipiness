import { ADMIN_PATH } from "./admin-path";

interface PageMetadata {
  title: string;
  description: string;
}

const LEGACY_ROBOTPAY_DESCRIPTION =
  "Scotgold Resources Ltd. is a Scottish gold exploration company focused on the Cononish mine in the Scottish Highlands.";
const COMPANY_DESCRIPTION =
  "Fondée en 2016, BCB Farm est un leader de l’élevage moderne de volailles, grâce à une technologie d’élevage avancée et une chaîne de vente complète.";

const DEFAULT_TITLE = "Page introuvable";

const PAGE_TITLES: Record<string, string> = {
  "/": "Accueil",
  "/login": "Connexion",
  "/register": "Inscription",
  "/invitation": "Inscription par invitation",
  "/rejoindre": "Rejoindre",
  "/tasks": "Tâche",
  "/invest": "Produits",
  "/orders": "Commandes",
  "/team": "Partager",
  "/my-team": "Mon équipe",
  "/my-products": "Mes produits",
  "/checkin": "Roue de la fortune",
  "/account": "Mon compte",
  "/personal-info": "Centre de compte",
  "/announcements": "Annonce",
  "/deposit": "Dépôt",
  "/robotpay": "Paiement RobotPay",
  "/withdrawal": "Retrait",
  "/deposit-history": "Relevé des dépôts",
  "/deposits-history": "Relevé des dépôts",
  "/deposit-proof": "Ajouter un justificatif de dépôt",
  "/history": "Détails de l’actif",
  "/withdrawal-history": "Relevé des retraits",
  "/withdrawal-proof": "Ajouter une preuve de retrait",
  "/proof": "Preuve",
  "/deposit-orders": "Ordres de dépôt",
  "/service": "Foire aux questions",
  "/wallet": "Compte de retrait",
  "/change-password": "Changer le mot de passe",
  "/about": "Profil de l’entreprise",
  "/rules": "Règles",
  "/gift-code": "Code cadeau",
  "/team-details": "Détails des filleuls",
  "/daily-bonus": "Récompenses",
  "/salary-bonus": "Bonus",
  "/banker": "Espace banquier",
  "/news": "Nouvelles",
};

function normalizedPath(location: string) {
  const pathname = location.split(/[?#]/, 1)[0] || "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export function getPageMetadata(location: string): PageMetadata {
  const pathname = normalizedPath(location);
  let title = PAGE_TITLES[pathname];

  if (!title && /^\/products\/[^/]+$/.test(pathname)) {
    title = "Détail du produit";
  } else if (!title && pathname === "/news/faq") {
    title = "Foire aux questions";
  } else if (!title && /^\/news\/[^/]+$/.test(pathname)) {
    title = "Nouvelles";
  } else if (!title && /^\/withdrawal-proof\/[^/]+$/.test(pathname)) {
    title = "Ajouter une preuve de retrait";
  } else if (!title && /^\/deposit-proof\/[^/]+$/.test(pathname)) {
    title = "Ajouter un justificatif de dépôt";
  } else if (!title && (pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`))) {
    title = "Administration";
  }

  return {
    title: title || DEFAULT_TITLE,
    description: pathname === "/robotpay" ? LEGACY_ROBOTPAY_DESCRIPTION : COMPANY_DESCRIPTION,
  };
}

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function applyPageMetadata(location: string) {
  const metadata = getPageMetadata(location);
  const isRobotPay = normalizedPath(location) === "/robotpay";
  const title = metadata.title;
  const absoluteUrl = new URL(normalizedPath(location), window.location.origin).toString();
  const imagePath = isRobotPay ? "/scotgold-og.jpg" : "/bcb-farm-og.jpg";
  const imageAlt = isRobotPay
    ? "Scotgold Resources Ltd. — exploration aurifère en Écosse"
    : "Logo BCB Farm, élevage moderne de volailles";
  const brandName = isRobotPay ? "Scotgold Resources Ltd." : "BCB Farm";
  const absoluteImageUrl = new URL(imagePath, window.location.origin).toString();
  const faviconPrefix = isRobotPay ? "/scotgold" : "/bcb-farm";

  setIconHref('link[rel="icon"][sizes="48x48"]', `${faviconPrefix}-favicon-48.png`);
  setIconHref('link[rel="icon"][sizes="192x192"]', `${faviconPrefix}-icon-192.png`);
  setIconHref('link[rel="icon"][sizes="512x512"]', `${faviconPrefix}-icon-512.png`);
  setIconHref('link[rel="apple-touch-icon"]', isRobotPay
    ? "/scotgold-apple-touch-icon.png"
    : "/bcb-farm-apple-touch-icon.png");

  document.title = title;
  setMeta("name", "description", metadata.description);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", brandName);
  setMeta("property", "og:locale", "fr_FR");
  setMeta("property", "og:url", absoluteUrl);
  setMeta("property", "og:image", absoluteImageUrl);
  setMeta("property", "og:image:type", "image/jpeg");
  setMeta("property", "og:image:width", "1200");
  setMeta("property", "og:image:height", "630");
  setMeta("property", "og:image:alt", imageAlt);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", metadata.description);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:image", absoluteImageUrl);
  setMeta("name", "twitter:image:alt", imageAlt);
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", metadata.description);
}

function setIconHref(selector: string, path: string) {
  const element = document.head.querySelector<HTMLLinkElement>(selector);
  if (element) element.href = path;
}

import { ADMIN_PATH } from "./admin-path";

interface PageMetadata {
  title: string;
  description: string;
}

const LEGACY_ROBOTPAY_DESCRIPTION =
  "Scotgold Resources Ltd. is a Scottish gold exploration company focused on the Cononish mine in the Scottish Highlands.";
const COMPANY_DESCRIPTION =
  "Founded in 2016, BCB Farm is a modern poultry farming company with advanced farming technology and a complete sales network.";

const DEFAULT_TITLE = "Page not found";

const PAGE_TITLES: Record<string, string> = {
  "/": "Home",
  "/login": "Log in",
  "/register": "Sign up",
  "/invitation": "Invitation sign-up",
  "/rejoindre": "Join",
  "/tasks": "Tasks",
  "/invest": "Products",
  "/orders": "Orders",
  "/team": "Share",
  "/my-team": "My team",
  "/my-products": "My products",
  "/checkin": "Prize wheel",
  "/account": "My account",
  "/personal-info": "Account details",
  "/announcements": "Announcements",
  "/deposit": "Deposit",
  "/robotpay": "RobotPay",
  "/withdrawal": "Withdrawal",
  "/deposit-history": "Deposit history",
  "/deposits-history": "Deposit history",
  "/deposit-proof": "Add deposit proof",
  "/history": "Asset details",
  "/withdrawal-history": "Withdrawal history",
  "/withdrawal-proof": "Add withdrawal proof",
  "/proof": "Proof",
  "/deposit-orders": "Deposit orders",
  "/service": "Frequently asked questions",
  "/wallet": "Withdrawal account",
  "/change-password": "Change password",
  "/about": "Company profile",
  "/rules": "Rules",
  "/gift-code": "Gift code",
  "/team-details": "Referral details",
  "/daily-bonus": "Rewards",
  "/salary-bonus": "Bonus",
  "/banker": "Banker",
  "/news": "News",
};

function normalizedPath(location: string) {
  const pathname = location.split(/[?#]/, 1)[0] || "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export function getPageMetadata(location: string): PageMetadata {
  const pathname = normalizedPath(location);
  let title = PAGE_TITLES[pathname];

  if (!title && /^\/products\/[^/]+$/.test(pathname)) {
    title = "Product details";
  } else if (!title && pathname === "/news/faq") {
    title = "Frequently asked questions";
  } else if (!title && /^\/news\/[^/]+$/.test(pathname)) {
    title = "News";
  } else if (!title && /^\/withdrawal-proof\/[^/]+$/.test(pathname)) {
    title = "Add withdrawal proof";
  } else if (!title && /^\/deposit-proof\/[^/]+$/.test(pathname)) {
    title = "Add deposit proof";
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
    ? "Scotgold Resources Ltd. — gold exploration in Scotland"
    : "BCB Farm logo, modern poultry farming";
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
  setMeta("property", "og:locale", "en_PH");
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

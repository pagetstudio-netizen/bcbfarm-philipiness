import { useLocation } from "wouter";

const navItems = [
  {
    path: "/",
    label: "Accueil",
    icon: "/bcb-farm-icons/nav-home.png",
    activeIcon: "/bcb-farm-icons/nav-home-active.png",
    testId: "nav-accueil",
  },
  {
    path: "/orders",
    label: "Commande",
    icon: "/bcb-farm-icons/nav-orders.png",
    activeIcon: "/bcb-farm-icons/nav-orders-active.png",
    testId: "nav-commande",
  },
  {
    path: "/checkin",
    label: "Jeu",
    icon: "/bcb-farm-icons/nav-game.png",
    testId: "nav-jeu",
    isGame: true,
  },
  {
    path: "/team",
    label: "Partage",
    icon: "/bcb-farm-icons/nav-share.png",
    activeIcon: "/bcb-farm-icons/nav-share-active.png",
    testId: "nav-partage",
  },
  {
    path: "/account",
    label: "Compte",
    icon: "/bcb-farm-icons/nav-account.png",
    activeIcon: "/bcb-farm-icons/nav-account-active.png",
    testId: "nav-compte",
  },
];

export default function BottomNav() {
  const [location, navigate] = useLocation();
  const currentPath = location.split(/[?#]/, 1)[0] || "/";
  const teamDetailsFromAccount =
    currentPath === "/team-details" &&
    new URLSearchParams(window.location.search).get("from") === "account";

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#e1e8e2] rounded-t-[18px] bg-white/95 text-[#17845B] shadow-[0_-5px_18px_rgba(26,71,45,.08)] backdrop-blur"
      aria-label="Navigation principale"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <div className="mx-auto grid h-[76px] max-w-[512px] grid-cols-5 items-center">
        {navItems.map(({ path, label, icon, activeIcon, testId, isGame }) => {
          const isActive =
            (currentPath === "/team-details" && path === "/team" && !teamDetailsFromAccount) ||
            (currentPath === "/team-details" && path === "/account" && teamDetailsFromAccount) ||
            (currentPath === "/my-team" && path === "/account") ||
            ((currentPath === "/gift-code" || currentPath === "/announcements") && path === "/account") ||
            ((currentPath === "/withdrawal-history" || currentPath.startsWith("/withdrawal-proof/")) && path === "/account") ||
            ((currentPath === "/deposit-history" || currentPath === "/deposits-history" || currentPath.startsWith("/deposit-proof/")) && path === "/account") ||
            (currentPath === "/history" && path === "/account") ||
            (currentPath === "/proof" && path === "/") ||
            (currentPath.startsWith("/news") && path === "/") ||
            currentPath === path ||
            (currentPath === "/service" && path === "/account") ||
            (path !== "/" && currentPath.startsWith(`${path}/`));

          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                navigate(path);
                if (path === "/") window.dispatchEvent(new Event("home-tab-clicked"));
              }}
              aria-label={label}
              className="flex h-full min-w-0 items-center justify-center overflow-visible rounded-none bg-transparent px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#17845B] active:opacity-75"
              data-testid={testId}
              aria-current={isActive ? "page" : undefined}
            >
              <img
                src={isActive && activeIcon ? activeIcon : icon}
                className={isGame
                  ? "h-[62px] w-[62px] -translate-y-[16px] object-contain"
                  : "h-[42px] w-[42px] object-contain"}
                alt=""
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

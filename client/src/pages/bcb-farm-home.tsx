import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import HomeProductCatalog from "@/components/home-product-catalog";
import CompanyVideo from "@/components/company-video";
import "./bcb-farm-home.css";

type BeforeInstallPromptEvent = Event & {
  prompt?: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type InstallPromptWindow = Window & {
  _installPrompt?: BeforeInstallPromptEvent | null;
};

const banners = [
  {
    src: "/bcb-farm-home/banner-team.jpg",
    alt: "The BCB Farm team gathered at the farm",
  },
  {
    src: "/bcb-farm-home/banner-certificates.jpg",
    alt: "Framed documents presented by BCB Farms",
  },
  {
    src: "/bcb-farm-home/banner-poultry.jpg",
    alt: "Chickens at a farm",
  },
  {
    src: "/bcb-farm-home/banner-community.jpg",
    alt: "BCB Farm community gathering",
  },
];

const shortcuts = [
  { label: "Nouvelles", icon: "/bcb-farm-icons/news.png", action: "news" },
  { label: "Paiement", icon: "/bcb-farm-icons/payment.png", action: "payment" },
  { label: "Tasks", icon: "/bcb-farm-icons/shortcut-3.png", action: "tasks" },
  { label: "Preuve", icon: "/bcb-farm-icons/shortcut-4.png", action: "proof" },
  { label: "App", icon: "/bcb-farm-icons/shortcut-5.png", action: "app" },
] as const;

export default function BcbFarmHomePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [bannerState, setBannerState] = useState<{
    active: number;
    previous: number | null;
  }>({ active: 0, previous: null });
  const { active: activeBanner, previous: previousBanner } = bannerState;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBannerState(({ active }) => ({
        previous: active,
        active: (active + 1) % banners.length,
      }));
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  if (!user) return null;

  const handleInstall = async () => {
    const promptEvent = (window as InstallPromptWindow)._installPrompt;
    if (!promptEvent?.prompt) {
      toast({
        title: "Installer BCB Farm",
        description: "Open your browser menu, then select “Add to Home screen.”",
      });
      return;
    }

    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch {
      toast({
        title: "Installation unavailable",
        description: "You can try again from your browser menu.",
      });
    } finally {
      (window as InstallPromptWindow)._installPrompt = null;
    }
  };

  const runShortcut = (action: typeof shortcuts[number]["action"]) => {
    switch (action) {
      case "news":
        navigate("/news");
        break;
      case "payment":
        navigate("/deposit");
        break;
      case "tasks":
        navigate("/tasks");
        break;
      case "proof":
        navigate("/proof");
        break;
      case "app":
        void handleInstall();
        break;
    }
  };

  return (
    <main className="bcb-home-page">
      <div className="bcb-home-screen">
        <section className="bcb-home-carousel" aria-label="Photos BCB Farm">
          <div
            className="bcb-home-carousel-track"
          >
            {banners.map((banner, index) => (
              <figure
                key={banner.src}
                className={[
                  "bcb-home-banner",
                  index === activeBanner ? "is-active" : "",
                  index === previousBanner ? "is-exiting" : "",
                ].filter(Boolean).join(" ")}
                aria-hidden={index !== activeBanner}
              >
                <img
                  src={banner.src}
                  alt={banner.alt}
                  loading={index === 0 ? "eager" : "lazy"}
                  draggable={false}
                />
              </figure>
            ))}
          </div>
        </section>

        <nav className="bcb-home-shortcuts" aria-label="Raccourcis">
          {shortcuts.map((shortcut) => (
            <button
              type="button"
              key={shortcut.action}
              onClick={() => runShortcut(shortcut.action)}
              data-testid={`home-shortcut-${shortcut.action}`}
            >
              <span className="bcb-home-shortcut-icon">
                <img src={shortcut.icon} alt="" aria-hidden="true" />
              </span>
              <span>{shortcut.label}</span>
            </button>
          ))}
        </nav>

        <HomeProductCatalog />
        <CompanyVideo />
      </div>
    </main>
  );
}

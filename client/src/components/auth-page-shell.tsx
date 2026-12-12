import { useEffect, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";
import serviceClientIcon from "@assets/home-main-icon-cs-TBZ05BAA_1791498686920.png";
import "./auth-redesign.css";
import "./auth-reference.css";
import "./auth-screenshot.css";

interface AuthPageShellProps {
  children: ReactNode;
  mode: "login" | "register";
}

export function AuthPageShell({ children, mode }: AuthPageShellProps) {
  const [, navigate] = useLocation();
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousScrollY = window.scrollY;
    const previousHtml = {
      height: html.style.height,
      overflow: html.style.overflow,
      overscrollBehavior: html.style.overscrollBehavior,
    };
    const previousBody = {
      height: body.style.height,
      overflow: body.style.overflow,
      overscrollBehavior: body.style.overscrollBehavior,
      position: body.style.position,
      top: body.style.top,
      right: body.style.right,
      bottom: body.style.bottom,
      left: body.style.left,
      width: body.style.width,
    };

    html.style.height = "100%";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.height = "100%";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    body.style.position = "fixed";
    body.style.inset = "0";
    body.style.width = "100%";
    window.scrollTo(0, 0);

    return () => {
      html.style.height = previousHtml.height;
      html.style.overflow = previousHtml.overflow;
      html.style.overscrollBehavior = previousHtml.overscrollBehavior;
      body.style.height = previousBody.height;
      body.style.overflow = previousBody.overflow;
      body.style.overscrollBehavior = previousBody.overscrollBehavior;
      body.style.position = previousBody.position;
      body.style.top = previousBody.top;
      body.style.right = previousBody.right;
      body.style.bottom = previousBody.bottom;
      body.style.left = previousBody.left;
      body.style.width = previousBody.width;
      window.scrollTo(0, previousScrollY);
    };
  }, []);

  return (
    <main className="auth-redesign auth-screenshot" data-mode={mode}>
      <div className={`auth-shell auth-shell-${mode}`}>
        <div
          className="auth-reference-backdrop"
          aria-hidden="true"
        />
        <header className="auth-topbar">
          <button
            type="button"
            className="auth-back-button"
            aria-label="Back"
            onClick={() => {
              if (window.history.length > 1) window.history.back();
              else navigate("/");
            }}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <div className="auth-topbar-actions">
            <a className="auth-support-button" href="/service" aria-label="Customer support">
              <img src={serviceClientIcon} alt="" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="auth-language-label"
              aria-label="English"
              aria-haspopup="false"
              aria-expanded={false}
              data-testid="button-auth-language"
            >
              <span aria-hidden="true">🇵🇭</span>
              <span>EN</span>
            </button>
          </div>
        </header>

        <img className="auth-brand-logo" src="/bcb-farm-logo.png" alt="BCB Farm" />

        <section className="auth-card" aria-label="Authentication form">
          <h1 className="auth-screen-reader-title">
            {mode === "login" ? "Log in" : "Sign up"}
          </h1>
          {children}
        </section>
      </div>
    </main>
  );
}
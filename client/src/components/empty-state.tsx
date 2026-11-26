import type { ReactNode } from "react";
import emptyStateIllustration from "@assets/téléchargement_-_2026-11-16T225725.759_1795684885279.png";
import "./empty-state.css";

interface EmptyStateProps {
  children: ReactNode;
  className?: string;
  size?: "default" | "compact";
  fixedPage?: boolean;
}

export default function EmptyState({
  children,
  className = "",
  size = "default",
  fixedPage = false,
}: EmptyStateProps) {
  return (
    <div className={`shared-empty-state shared-empty-state-${size}${fixedPage ? " app-empty-page-lock" : ""} ${className}`.trim()}>
      <img
        className="shared-empty-state-image"
        src={emptyStateIllustration}
        alt=""
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
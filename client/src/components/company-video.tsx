import { useEffect, useRef, useState } from "react";
import "./company-video.css";

type CompanyVideoProps = {
  title?: string;
};

export default function CompanyVideo({ title = "BCB Farm en vidéo" }: CompanyVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="company-video-card" aria-label={title}>
      <h2 className="company-video-title">{title}</h2>
      <div className="company-video-frame" ref={containerRef}>
        <video
          controls
          playsInline
          preload="none"
          poster={isNearViewport ? "/bcb-farm-home/company-video-poster.jpg" : undefined}
          aria-label={title}
        >
          {isNearViewport && (
            <source src="/bcb-farm-home/company-video.mp4" type="video/mp4" />
          )}
          Votre navigateur ne prend pas en charge la lecture vidéo.
        </video>
      </div>
    </section>
  );
}

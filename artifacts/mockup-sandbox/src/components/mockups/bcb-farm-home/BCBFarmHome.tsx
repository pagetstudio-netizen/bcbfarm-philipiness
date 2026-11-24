import { useState } from "react";

const banners = [
  { src: "/__mockup/images/bcb-farm-home/banner-team.jpg", alt: "L’équipe BCB Farm réunie à la ferme" },
  { src: "/__mockup/images/bcb-farm-home/banner-certificates.jpg", alt: "Documents encadrés présentés par BCB Farms" },
  { src: "/__mockup/images/bcb-farm-home/banner-poultry.jpg", alt: "Poules dans un élevage" },
  { src: "/__mockup/images/bcb-farm-home/banner-community.jpg", alt: "Rencontre de la communauté BCB Farm" },
];

const shortcuts = [
  ["Nouvelles", "news"],
  ["Paiement", "payment"],
  ["Tâches", "tasks"],
  ["Preuve", "proof"],
  ["App", "app"],
] as const;

const tabs = [
  ["Accueil", "home"],
  ["Commande", "command"],
  ["Avis", "reviews"],
  ["Équipe", "team"],
  ["Compte", "account"],
] as const;

const products = [
  { name: "VIP 1", price: "3 500", daily: "300", days: "120", total: "36 000", image: "/__mockup/images/bcb-farm-home/banner-poultry.jpg" },
  { name: "VIP 2", price: "5 000", daily: "400", days: "120", total: "48 000", image: "/__mockup/images/bcb-farm-home/banner-team.jpg" },
  { name: "VIP 3", price: "11 000", daily: "800", days: "120", total: "96 000", image: "/__mockup/images/bcb-farm-home/banner-community.jpg" },
  { name: "VIP 4", price: "23 000", daily: "1 200", days: "120", total: "144 000", image: "/__mockup/images/bcb-farm-home/banner-certificates.jpg" },
  { name: "VIP 5", price: "50 000", daily: "5 000", days: "120", total: "600 000", image: "/__mockup/images/bcb-farm-home/banner-poultry.jpg" },
  { name: "VIP 6", price: "120 000", daily: "8 000", days: "120", total: "960 000", image: "/__mockup/images/bcb-farm-home/banner-team.jpg" },
  { name: "VIP 7", price: "250 000", daily: "12 000", days: "120", total: "1 440 000", image: "/__mockup/images/bcb-farm-home/banner-community.jpg" },
  { name: "VIP 8", price: "425 000", daily: "17 000", days: "120", total: "2 040 000", image: "/__mockup/images/bcb-farm-home/banner-certificates.jpg" },
  { name: "VIP 9", price: "650 000", daily: "25 000", days: "120", total: "3 000 000", image: "/__mockup/images/bcb-farm-home/banner-poultry.jpg" },
];

export function BCBFarmHome() {
  const [activeTab, setActiveTab] = useState("Accueil");
  const [notice, setNotice] = useState("");

  return (
    <main className="bcb-home" aria-label="Accueil BCB Farm">
      <div className="bcb-home__screen">
        <section className="bcb-home__carousel" aria-label="À la découverte de BCB Farm">
          <div className="bcb-home__carousel-track">
            {[...banners, ...banners].map((banner, index) => (
              <article className="bcb-home__banner" key={`${banner.src}-${index}`} aria-hidden={index >= banners.length}>
                <img src={banner.src} alt={index < banners.length ? banner.alt : ""} />
                <span className="bcb-home__banner-brand" aria-hidden="true">
                  <img src="/__mockup/images/bcb-farm-home/logo.png" alt="" />
                </span>
              </article>
            ))}
          </div>
          <div className="bcb-home__carousel-dots" aria-hidden="true"><i /><i /><i /><i /></div>
        </section>

        <nav className="bcb-home__shortcuts" aria-label="Raccourcis">
          {shortcuts.map(([label, icon]) => (
            <button type="button" key={label} onClick={() => setNotice(`${label} sélectionné`)}>
              <span className="bcb-home__shortcut-icon"><img src={`/__mockup/images/bcb-farm-home/icons/${icon}.png`} alt="" /></span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {notice && <p className="bcb-home__notice" role="status">{notice}<button type="button" aria-label="Fermer le message" onClick={() => setNotice("")}>Fermer</button></p>}

        <section className="bcb-home__products" aria-labelledby="bcb-products-title">
          <div className="bcb-home__section-head">
            <div><span className="bcb-home__eyebrow">BCB FARM</span><h1 id="bcb-products-title">Nos produits</h1></div>
            <span className="bcb-home__count">{products.length} produits</span>
          </div>
          <div className="bcb-home__product-list">
            {products.map((product) => (
              <article className="bcb-home__product" key={product.name}>
                <div className="bcb-home__product-image">
                  <img src={product.image} alt="" />
                  <span className="bcb-home__product-index">{product.name}</span>
                </div>
                <div className="bcb-home__product-copy">
                  <div className="bcb-home__metrics">
                    <span><strong>{product.price} F</strong><small>Prix d’achat</small></span>
                    <span><strong>{product.daily} F</strong><small>Gain quotidien</small></span>
                    <span><strong>{product.days} jours</strong><small>Durée</small></span>
                    <span><strong>{product.total} F</strong><small>Gain total</small></span>
                  </div>
                </div>
                <button type="button" className="bcb-home__buy" onClick={() => setNotice(`${product.name} sélectionné`)}>Acheter</button>
              </article>
            ))}
          </div>
        </section>

      </div>

      <nav className="bcb-home__bottom" aria-label="Navigation principale">
        {tabs.map(([label, icon]) => (
          <button type="button" key={label} className={activeTab === label ? "is-active" : ""} aria-current={activeTab === label ? "page" : undefined} onClick={() => { setActiveTab(label); setNotice(`${label} sélectionné`); }}>
            <img src={`/__mockup/images/bcb-farm-home/icons/${icon}.png`} alt="" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <style>{`
        .bcb-home, .bcb-home * { box-sizing: border-box; }
        .bcb-home {
          --forest: #176943; --leaf: #218651; --ink: #243a30; --muted: #78867d;
          --paper: #f3f6ef; --line: #e3e9df;
          min-height: 100dvh; padding: 0 0 calc(82px + env(safe-area-inset-bottom));
          overflow-x: hidden; color: var(--ink); background: #e9eee6;
          font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif;
        }
         .bcb-home__screen { width:100%; max-width:520px; min-height:100dvh; margin:auto; padding:12px 14px 20px; background:var(--paper); }
         .bcb-home__carousel { position:relative; overflow:hidden; border-radius:14px; }
         .bcb-home__carousel-track { display:flex; width:100%; animation:bcb-drift 42s linear infinite; }
        .bcb-home__carousel:hover .bcb-home__carousel-track { animation-play-state:paused; }
         .bcb-home__banner { position:relative; width:100%; aspect-ratio:2.3 / 1; flex:0 0 100%; overflow:hidden; background:#9fac8c; }
         .bcb-home__banner > img { display:block; width:100%; height:100%; object-fit:cover; }
         .bcb-home__banner-brand { position:absolute; inset:0 auto 0 0; display:grid; width:20%; min-width:64px; place-items:center; background:rgba(18,113,71,.93); }
         .bcb-home__banner-brand img { width:72%; max-height:82%; object-fit:contain; border-radius:4px; }
         .bcb-home__carousel-dots { position:absolute; bottom:7px; left:50%; display:flex; gap:5px; transform:translateX(-50%); pointer-events:none; opacity:.0; }
        .bcb-home__carousel-dots i { width:4px; height:4px; border-radius:50%; background:white; }
         .bcb-home__shortcuts { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:5px; padding:14px 0 17px; }
         .bcb-home__shortcuts button { display:flex; min-width:0; flex-direction:column; align-items:center; gap:5px; border:0; padding:0; background:none; color:#52645a; cursor:pointer; font:inherit; font-size:11px; }
         .bcb-home__shortcut-icon { display:grid; width:48px; height:48px; place-items:center; border:1px solid #dce7dc; border-radius:50%; background:#fff; box-shadow:0 5px 14px rgba(34,72,49,.05); transition:transform .2s ease; }
        .bcb-home__shortcuts button:hover .bcb-home__shortcut-icon { transform:translateY(-3px); }
        .bcb-home__shortcut-icon img { width:30px; height:30px; object-fit:contain; }
        .bcb-home__notice { display:flex; justify-content:space-between; align-items:center; margin:0 0 12px; border-radius:10px; padding:9px 12px; background:#e5efe3; color:var(--forest); font-size:12px; }
        .bcb-home__notice button { border:0; background:none; color:var(--forest); font:inherit; text-decoration:underline; cursor:pointer; }
        .bcb-home__section-head { display:flex; align-items:end; justify-content:space-between; margin:0 1px 12px; }
        .bcb-home__eyebrow { color:#819281; font-size:9px; font-weight:800; letter-spacing:.14em; }
        .bcb-home__section-head h1 { margin:4px 0 0; color:#263c30; font-family:Georgia,serif; font-size:26px; font-weight:500; letter-spacing:-.04em; }
        .bcb-home__count { margin-bottom:4px; color:#6b806e; font-size:11px; }
        .bcb-home__product-list { display:grid; gap:10px; }
         .bcb-home__product { display:grid; grid-template-columns:90px minmax(0,1fr); grid-template-areas:"image copy" "buy buy"; align-items:center; gap:8px 10px; overflow:hidden; border:1px solid #e5e9df; border-radius:14px; padding:10px; background:#fff; box-shadow:0 4px 14px rgba(30,66,42,.035); }
         .bcb-home__product-image { position:relative; grid-area:image; width:90px; height:80px; overflow:hidden; border-radius:10px; background:#e8eee3; }
         .bcb-home__product-image img { display:block; width:100%; height:100%; object-fit:cover; }
        .bcb-home__product-index { position:absolute; top:6px; left:6px; border-radius:20px; padding:3px 6px; background:rgba(255,255,255,.9); color:var(--forest); font-size:9px; font-weight:800; }
         .bcb-home__product-copy { grid-area:copy; min-width:0; }
         .bcb-home__metrics { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); border-radius:8px; background:#f4f7f3; }
         .bcb-home__metrics span { display:flex; min-width:0; flex-direction:column; justify-content:center; gap:2px; padding:6px; border-bottom:1px solid #e4ebe3; }
         .bcb-home__metrics span:nth-child(odd) { border-right:1px solid #e4ebe3; }
         .bcb-home__metrics span:nth-child(n+3) { border-bottom:0; }
         .bcb-home__metrics strong { overflow:hidden; color:#278e58; font-size:11px; text-overflow:ellipsis; white-space:nowrap; }
         .bcb-home__metrics small { overflow:hidden; color:#7d8980; font-size:8px; text-overflow:ellipsis; white-space:nowrap; }
         .bcb-home__buy { grid-area:buy; width:100%; min-height:36px; border:0; border-radius:11px; background:#1eaa62; color:#fff; cursor:pointer; font:inherit; font-weight:700; }
         .bcb-home__bottom { position:fixed; z-index:5; right:0; bottom:0; left:0; display:grid; max-width:520px; grid-template-columns:repeat(5,1fr); margin:auto; border-top:1px solid #e2e8df; padding:9px 10px calc(8px + env(safe-area-inset-bottom)); background:rgba(250,252,247,.97); backdrop-filter:blur(12px); }
        .bcb-home__bottom button { display:flex; min-width:0; flex-direction:column; align-items:center; gap:4px; border:0; padding:0; background:none; color:#9aa49a; cursor:pointer; font:inherit; font-size:10px; }
         .bcb-home__bottom img { width:24px; height:24px; object-fit:contain; }
        .bcb-home__bottom button.is-active { color:var(--forest); font-weight:700; }
        .bcb-home button:focus-visible { outline:2px solid #2b8a58; outline-offset:3px; }
        @keyframes bcb-drift { from { transform:translateX(-50%); } to { transform:translateX(0); } }
        @media (min-width:650px) {
          .bcb-home { padding-top:20px; padding-bottom:30px; }
          .bcb-home__screen { min-height:calc(100dvh - 40px); padding:0 22px 24px; border-radius:24px; box-shadow:0 18px 55px rgba(42,67,46,.1); }
          .bcb-home__banner { width:416px; height:205px; }
          .bcb-home__bottom { bottom:12px; border:1px solid var(--line); border-radius:18px; }
        }
        @media (prefers-reduced-motion:reduce) { .bcb-home__carousel-track { animation:none; } * { scroll-behavior:auto !important; } }
      `}</style>
    </main>
  );
}

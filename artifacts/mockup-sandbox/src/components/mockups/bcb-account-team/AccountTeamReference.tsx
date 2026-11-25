import "./_group.css";

function BrowserIcon({ kind }: { kind: "menu" | "home" | "settings" | "back" | "homeTab" | "product" | "game" | "share" | "account" }) {
  if (kind === "menu") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="12" cy="19" r="1.2" /></svg>;
  if (kind === "home") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-7h6v7" /></svg>;
  if (kind === "settings") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16" /><circle cx="8" cy="7" r="2" fill="#090b09" /><circle cx="15" cy="17" r="2" fill="#090b09" /></svg>;
  if (kind === "back") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>;
  if (kind === "homeTab") return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 14 13-11 13 11v14h-9v-9h-8v9H3z" /></svg>;
  if (kind === "product") return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 20c2-7 10-9 17-8l5-5c2 8-2 15-9 17l-1 5h-5l1-5c-4 1-7 0-8-4Z" /><path d="M12 18c3 1 6 1 9-1" /></svg>;
  if (kind === "game") return <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#fff5dc" /><circle cx="16" cy="16" r="9" fill="none" stroke="#d54a3d" strokeWidth="2" /><path d="M16 8v16M8 16h16M10.3 10.3l11.4 11.4m0-11.4L10.3 21.7" stroke="#d54a3d" strokeWidth="1.2" /><circle cx="16" cy="16" r="3" fill="#e8bd38" /></svg>;
  if (kind === "share") return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24c0-9 4-14 14-14V4l9 9-9 9v-6c-6 0-10 2-14 8Z" /></svg>;
  return <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="10" r="7" /><path d="M3 29c0-7 5-11 13-11s13 4 13 11z" /></svg>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="bcb-team-metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function LevelCard({ level, count, commission }: { level: 1 | 2 | 3; count: string; commission: string }) {
  const label = level === 1 ? "Revenus des utilisateurs" : "Revenus de l’équipe";
  return (
    <section className={`bcb-team-level bcb-team-level--${level === 1 ? "one" : level === 2 ? "two" : "three"}`} aria-label={`Niveau ${level}`}>
      <div className="bcb-team-level-heading">
        <span>{label}</span>
        <span>LV {level}</span>
      </div>
      <div className="bcb-team-level-metrics">
        <Metric value={count} label="Membres" />
        <span className="bcb-team-metric-divider" aria-hidden="true" />
        <Metric value={commission} label="Revenu de commission" />
      </div>
      <div className="bcb-team-more">Détails de vos filleuls</div>
    </section>
  );
}

export function AccountTeamReference() {
  const bottomItems = [
    { title: "Accueil", icon: "homeTab" },
    { title: "Produits", icon: "product" },
    { title: "Jeu", icon: "game", game: true },
    { title: "Partage", icon: "share" },
    { title: "Compte", icon: "account", active: true },
  ] as const;

  return (
    <main className="bcb-team-reference">
      <div className="bcb-team-browser" aria-hidden="true">
        <div className="bcb-team-browser-tools">
          <span className="bcb-team-tool"><BrowserIcon kind="menu" /></span>
          <span className="bcb-team-tabs">1</span>
          <span className="bcb-team-tool" style={{ fontSize: 27, fontWeight: 300 }}>＋</span>
          <div className="bcb-team-address">
            <BrowserIcon kind="settings" />
            <span>bcbfarms.com/my-team</span>
          </div>
          <span className="bcb-team-tool"><BrowserIcon kind="home" /></span>
        </div>
      </div>

      <div className="bcb-team-app">
        <header className="bcb-team-header">
          <span className="bcb-team-back"><BrowserIcon kind="back" />Retour</span>
          <h1>Mon équipe</h1>
        </header>
        <div className="bcb-team-content">
          <section className="bcb-team-summary" aria-label="Résumé de l’équipe">
            <Metric value="133" label="Taille de l’équipe" />
            <span className="bcb-team-summary-divider" aria-hidden="true" />
            <Metric value="3 677,65" label="Revenu total" />
            <span className="bcb-team-caret" aria-hidden="true" />
          </section>
          <LevelCard level={1} count="122" commission="517,65" />
          <LevelCard level={2} count="10" commission="0,00" />
          <LevelCard level={3} count="—" commission="—" />
        </div>
        <nav className="bcb-team-bottom-nav" aria-label="Navigation principale">
          {bottomItems.map((item) => (
            <div className={`bcb-team-bottom-item${"active" in item && item.active ? " is-active" : ""}${"game" in item && item.game ? " is-game" : ""}`} key={item.title}>
              <BrowserIcon kind={item.icon} />
              <span>{item.title}</span>
            </div>
          ))}
        </nav>
      </div>
    </main>
  );
}

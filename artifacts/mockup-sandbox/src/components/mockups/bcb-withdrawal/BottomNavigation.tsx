const items = [
  { label: "Accueil", icon: "nav-home.png" },
  { label: "Commande", icon: "nav-orders.png" },
  { label: "Jeu", icon: "nav-game.png", game: true },
  { label: "Partage", icon: "nav-share.png" },
  { label: "Compte", icon: "nav-account.png" },
];

export function BottomNavigation() {
  return (
    <nav className="reference-bottom-nav" aria-label="Navigation principale">
      <div className="reference-bottom-nav-inner">
        {items.map(({ label, icon, game }) => (
          <button key={label} type="button" aria-label={label}>
            <img
              src={`/__mockup/images/bcb-withdrawal/${icon}`}
              className={game ? "reference-game-icon" : undefined}
              alt=""
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </nav>
  );
}

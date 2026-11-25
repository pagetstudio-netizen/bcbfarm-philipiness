import "./_group.css";
import "./BCBFarmProfile.css";

const photos = {
  hero: "/__mockup/images/bcb-company-profile/poultry-app.jpg",
  team: "/__mockup/images/bcb-company-profile/company-team.jpg",
  production: "/__mockup/images/bcb-company-profile/production-collage.jpg",
  celebration: "/__mockup/images/bcb-company-profile/company-celebration.jpg",
  video: "/__mockup/images/bcb-company-profile/video-poster.jpg",
  logo: "/__mockup/images/bcb-company-profile/logo.png",
};

function SectionLabel({ children }: { children: string }) {
  return <p className="bcb-kicker">{children}</p>;
}

function ProductMark({ children, index }: { children: string; index: string }) {
  return (
    <div className="bcb-product">
      <span className="bcb-product-index">{index}</span>
      <span>{children}</span>
      <span className="bcb-product-arrow" aria-hidden="true">↗</span>
    </div>
  );
}

export function BCBFarmProfile() {
  return (
    <main className="bcb-page">
      <header className="bcb-header">
        <div className="bcb-header-inner">
          <a href="#top" className="bcb-back" aria-label="Retour au compte">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
              <path
                d="m15 18-6-6 6-6"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
            <span>Retour</span>
          </a>
          <div className="bcb-header-title">Profil de l’entreprise</div>
          <img src={photos.logo} className="bcb-header-logo" alt="BCB Farm" />
        </div>
      </header>

      <article id="top" className="bcb-content">
        <section className="bcb-hero">
          <div className="bcb-hero-image-wrap">
            <img src={photos.hero} alt="Élevage de volailles BCB Farm et application de suivi" className="bcb-hero-image" />
            <span className="bcb-image-caption">BCB FARM · ÉLEVAGE MODERNE</span>
          </div>
          <div className="bcb-intro">
            <SectionLabel>PROFIL DE L’ENTREPRISE</SectionLabel>
            <h1>BCB Farm<br /><em>l’élevage moderne.</em></h1>
            <p className="bcb-lede">
              La société BCB Farm a été fondée en 2016 et est un leader dans l’élevage moderne de
              volailles, grâce à une technologie d’élevage avancée et une chaîne de vente complète.
            </p>
            <div className="bcb-origin"><span className="bcb-origin-dot" /> Depuis 2016</div>
          </div>
        </section>

        <section className="bcb-story">
          <div className="bcb-story-copy">
            <SectionLabel>NOTRE ACTIVITÉ</SectionLabel>
            <h2>Élevage moderne<br />de volailles.</h2>
            <p>
              Nous sommes une entreprise leader dans l’élevage moderne de volailles, forte de
              nombreuses années d’expérience dans la technologie avicole et disposant également
              d’une chaîne de vente complète.
            </p>
          </div>
          <img src={photos.production} alt="Aperçu de la production agricole et des produits BCB Farm" className="bcb-story-image" />
        </section>

        <section className="bcb-products">
          <div className="bcb-products-heading">
            <SectionLabel>SOURCES DE REVENUS</SectionLabel>
            <h2>Nos produits.</h2>
          </div>
          <div className="bcb-product-list">
            <ProductMark index="01">Œufs</ProductMark>
            <ProductMark index="02">Viande</ProductMark>
            <ProductMark index="03">Produits laitiers</ProductMark>
          </div>
        </section>

        <section className="bcb-team">
          <div className="bcb-team-copy">
            <SectionLabel>BCB FARM</SectionLabel>
            <h2>Élevage moderne<br />de volailles.</h2>
          </div>
          <img src={photos.team} alt="Personnes réunies devant une bannière BCB Farms" className="bcb-team-image" />
        </section>

        <section className="bcb-sharing">
          <div className="bcb-sharing-top">
            <SectionLabel>PARTAGE DES BÉNÉFICES</SectionLabel>
            <span className="bcb-share-number">5<span>%</span></span>
          </div>
          <h2>Une part des bénéfices<br />revient aux investisseurs.</h2>
          <p>
            Nous reversons également 5 % des bénéfices aux investisseurs afin de réaliser notre
            objectif de partage des bénéfices et de développement durable.
          </p>
          <div className="bcb-share-rule"><span /></div>
          <p className="bcb-share-foot">Partage des bénéfices · Développement durable</p>
        </section>

        <section className="bcb-payout">
          <div className="bcb-payout-heading">
            <SectionLabel>VOS BÉNÉFICES</SectionLabel>
            <h2>Crédités toutes les<br /><em>24 heures.</em></h2>
          </div>
          <div className="bcb-flow">
            <div className="bcb-flow-step">
              <span className="bcb-step-count">01</span>
               <div><h3>Sur le compte ferme</h3><p>Les bénéfices sont crédités sur le solde de votre compte ferme toutes les 24 heures.</p></div>
            </div>
            <div className="bcb-flow-step">
              <span className="bcb-step-count">02</span>
               <div><h3>Retrait quotidien</h3><p>Vous pouvez retirer les bénéfices vers votre portefeuille Mobile Money quotidiennement.</p></div>
            </div>
          </div>
          <div className="bcb-minimum">
              <span>Montant minimum de retrait configuré</span>
            <strong>1 500 <small>FCFA</small></strong>
          </div>
        </section>

        <section className="bcb-video">
          <img src={photos.video} alt="BCB Farm en vidéo" className="bcb-video-poster" />
          <div className="bcb-video-shade" />
          <div className="bcb-video-content">
            <span className="bcb-video-play" aria-hidden="true">▶</span>
            <p>EN IMAGES</p>
            <h2>BCB Farm<br />en vidéo.</h2>
          </div>
          <span className="bcb-video-note">Présentation vidéo</span>
        </section>
      </article>
    </main>
  );
}

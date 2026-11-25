import "./_group.css";
import "./Current.css";

export function Current() {
  return (
    <main className="min-h-[100dvh] w-full bg-white text-[#242424]">
      <header className="sticky top-0 z-50 flex h-14 w-full items-center bg-[#24242b] px-4 text-white">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
          <a
            href="#account"
            aria-label="Retour au compte"
            className="flex min-w-20 items-center gap-1 text-sm font-sans font-medium"
          >
            <span aria-hidden="true" className="text-2xl leading-none">‹</span>
            <span>Retour</span>
          </a>
          <h1 className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-base font-medium">
            Profil de l’entreprise
          </h1>
          <span aria-hidden="true" className="min-w-20" />
        </div>
      </header>
      <article className="mx-auto w-full max-w-2xl px-5 pb-12 pt-6 font-serif sm:px-8">
        <section className="mt-8">
          <div className="flex items-center gap-4">
            <img
              src="/__mockup/images/bcb-company-profile/logo.png"
              alt=""
              aria-hidden="true"
              className="h-16 w-16 shrink-0 object-contain"
            />
            <h2 className="font-sans text-lg font-bold text-[#151936]">BCB Farm</h2>
          </div>
          <p className="mt-3 text-[15px] font-bold leading-7">
            La société BCB Farm a été fondée en 2016 et est un leader dans l’élevage moderne de
            volailles, grâce à une technologie d’élevage avancée et une chaîne de vente complète.
          </p>
        </section>

        <section className="company-video-card" aria-label="BCB Farm en vidéo">
          <h2 className="company-video-title">BCB Farm en vidéo</h2>
          <div className="company-video-frame">
            <video
              controls
              playsInline
              preload="none"
              poster="/__mockup/images/bcb-company-profile/video-poster.jpg"
              aria-label="BCB Farm en vidéo"
            />
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-[#151936]">Contrat électronique de souscription</h2>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Ce modèle présente les conditions de souscription affichées par la plateforme pour le
            membre identifié ci-dessous.
          </p>
          <h3 className="mt-6 text-base font-bold text-[#795d22]">Informations sur le membre</h3>
          <div className="mt-2 space-y-3 text-[15px] font-bold leading-7">
            <p><strong>Nom du membre :</strong> Membre</p>
            <p><strong>Numéro du compte membre (code de parrainage) :</strong> Code membre</p>
            <p><strong>Date d’entrée en vigueur :</strong> à la confirmation de l’achat concerné</p>
            <p><strong>Durée du contrat :</strong> un an à compter de la confirmation de l’achat du produit concerné.</p>
          </div>
          <h3 className="mt-7 text-base font-bold text-[#795d22]">Article 1 — Prise d’effet et durée</h3>
          <p className="mt-2 text-[15px] font-bold leading-7">
            Pour chaque achat confirmé, le contrat prend effet à la date de validation de la
            transaction et s’applique pendant un an, sous réserve des conditions présentées lors de
            cet achat.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-[#151936]">Projet d’implantation au Tchad</h2>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Après le lancement, l’équipe de la plateforme prévoit l’ouverture d’un siège au Tchad
            dans un délai de trois mois. La date et les coordonnées seront communiquées lorsqu’elles
            seront confirmées.
          </p>
        </section>
      </article>
    </main>
  );
}

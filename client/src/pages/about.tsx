import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

export default function AboutPage() {
  const { user } = useAuth();

  return (
    <main className="min-h-[100dvh] w-full bg-white text-[#242424]">
      <header className="sticky top-0 z-50 flex h-14 w-full items-center bg-[#24242b] px-4 text-white">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
          <Link
            href="/account"
            aria-label="Retour au compte"
            className="flex min-w-20 items-center gap-1 text-sm font-sans font-medium"
          >
            <span aria-hidden="true" className="text-2xl leading-none">‹</span>
            <span>Retour</span>
          </Link>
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
              src="/scotgold-logo.png"
              alt=""
              aria-hidden="true"
              className="h-16 w-16 shrink-0 object-contain"
            />
            <h2 className="font-sans text-lg font-bold text-[#151936]">
              Scotgold Resources Ltd.
            </h2>
          </div>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Scotgold Resources Ltd. était une société australienne d’exploration et d’exploitation
            aurifère, dont les activités étaient concentrées en Écosse. Son projet phare était la
            mine d’or et d’argent de Cononish, située dans les Highlands écossais.
          </p>
        </section>

        <section className="mt-9">
          <h2 className="text-lg font-bold text-[#151936]">Enregistrement en Australie</h2>
          <img
            src="/scotgold-registration-certificate.jpg"
            alt="Certificat d’enregistrement SCOTGOLD"
            className="mt-4 block h-auto w-full object-contain"
          />
          <p className="mt-3 text-[15px] font-bold leading-7">
            Les avis officiels de l’ASIC identifient l’entité suivante :
          </p>
          <p className="mt-3 text-[15px] font-bold leading-7">
            <strong className="text-[#795d22]">Nom enregistré :</strong>{" "}
            Scotgold Resources Limited
          </p>
          <p className="mt-2 text-[15px] font-bold leading-7">
            <strong className="text-[#795d22]">ACN :</strong>{" "}
            <span className="text-[#284c9b]">127 042 773</span>
          </p>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Consultez l’avis officiel publié par l’ASIC :
          </p>
          <a
            href="https://publishednotices.asic.gov.au/browsesearch-notices/notice-details/Scotgold-Resources-Limited-In-Liquidation-127042773/d34b9fa7-2d74-4aa3-adb2-4c90a3ebcd45"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block font-bold text-[#2876b5] underline underline-offset-2"
          >
            Vérifier l’avis sur le site officiel ASIC
          </a>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-[#151936]">Contrat électronique de souscription</h2>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Ce modèle présente les conditions de souscription affichées par la plateforme pour le
            membre identifié ci-dessous.
          </p>

          <h3 className="mt-6 text-base font-bold text-[#795d22]">
            Partie 1 — Entité citée au registre ASIC
          </h3>
          <div className="mt-2 space-y-3 text-[15px] font-bold leading-7">
            <p>
              <strong className="text-[#795d22]">Entité citée dans l’avis ASIC :</strong>{" "}
              Scotgold Resources Limited
            </p>
            <p>
              <strong className="text-[#795d22]">ACN :</strong>{" "}
              <span className="text-[#284c9b]">127 042 773</span>
            </p>
          </div>

          <h3 className="mt-6 text-base font-bold text-[#795d22]">
            Partie 2 — Informations sur le membre
          </h3>
          <div className="mt-2 space-y-3 text-[15px] font-bold leading-7">
            <p>
              <strong>Nom du membre :</strong> {user?.fullName || "—"}
            </p>
            <p>
              <strong>Numéro du compte membre (code de parrainage) :</strong>{" "}
              {user?.referralCode || "—"}
            </p>
            <p>
              <strong>Date d’entrée en vigueur :</strong> à la confirmation de l’achat concerné
            </p>
            <p>
              <strong>Durée du contrat :</strong> un an à compter de la confirmation de l’achat du
              produit concerné.
            </p>
          </div>

          <h3 className="mt-7 text-base font-bold text-[#795d22]">
            Article 1 — Prise d’effet et durée
          </h3>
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

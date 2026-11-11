import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

export default function AboutPage() {
  const { user } = useAuth();

  return (
    <main className="min-h-[100dvh] w-full bg-white text-[#242424]">
      <article className="mx-auto w-full max-w-2xl px-5 pb-12 pt-6 font-serif sm:px-8">
        <Link
          href="/account"
          className="inline-block text-sm font-bold text-[#795d22] underline-offset-4 hover:underline"
        >
          Retour au compte
        </Link>

        <h1 className="mt-7 text-2xl font-bold leading-tight text-[#151936] sm:text-3xl">
          Profil de l’entreprise
        </h1>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-[#151936]">Scotgold Resources Ltd.</h2>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Scotgold Resources Ltd. était une société australienne d’exploration et d’exploitation
            aurifère, dont les activités étaient concentrées en Écosse. Son projet phare était la
            mine d’or et d’argent de Cononish, située dans les Highlands écossais.
          </p>
        </section>

        <section className="mt-9">
          <h2 className="text-lg font-bold text-[#151936]">Enregistrement en Australie</h2>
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
          <p className="mt-2 text-[15px] font-bold leading-7">
            <strong className="text-[#795d22]">Statut figurant dans l’avis ASIC du 6 juin 2025 :</strong>{" "}
            <span className="text-[#a12632]">en liquidation</span>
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
          <p className="mt-3 text-sm font-bold leading-6 text-[#565656]">
            Cet avis concerne l’entité portant ce nom et cet ACN. Il ne confirme pas, à lui seul,
            que cette plateforme est exploitée par cette entité.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-[#151936]">Contrat électronique de souscription</h2>
          <p className="mt-3 text-[15px] font-bold leading-7">
            Ce modèle présente les conditions de souscription affichées par la plateforme pour le
            membre identifié ci-dessous. L’avis ASIC indiqué plus haut ne confirme pas que l’entité
            inscrite est l’exploitant de la plateforme.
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
            <p>
              <strong className="text-[#795d22]">Statut indiqué par l’ASIC :</strong>{" "}
              <span className="text-[#a12632]">en liquidation</span>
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

          <h3 className="mt-7 text-base font-bold text-[#795d22]">Article 1 — Objet</h3>
          <p className="mt-2 text-[15px] font-bold leading-7">
            Le contrat définit les conditions applicables à l’achat du produit choisi par le membre.
            Le prix, la durée et les modalités de crédit éventuel sont ceux affichés pour ce produit
            au moment de l’achat.
          </p>

          <h3 className="mt-7 text-base font-bold text-[#795d22]">
            Article 2 — Prise d’effet et durée
          </h3>
          <p className="mt-2 text-[15px] font-bold leading-7">
            Pour chaque achat confirmé, le contrat prend effet à la date de validation de la
            transaction et s’applique pendant un an, sous réserve des conditions présentées lors de
            cet achat.
          </p>

          <p className="mt-6 text-sm font-bold leading-6 text-[#565656]">
            Ce modèle de présentation ne constitue pas un avis juridique. Les conditions détaillées
            applicables à chaque achat doivent être consultées avant sa confirmation.
          </p>
          <p className="mt-3 text-sm font-bold leading-6 text-[#a12632]">
            La mention de l’ACN ne confirme pas, à elle seule, l’existence d’un lien juridique entre
            l’entité enregistrée et cette plateforme.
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

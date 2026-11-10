import { ArrowRight, ChevronLeft, ClipboardCheck, Coins, MapPin, PackageCheck } from "lucide-react";
import { Link } from "wouter";
export default function AboutPage() {
  return (
    <main className="flex h-[100dvh] min-h-[100dvh] w-full justify-center bg-white">
      <div
        className="flex h-full w-full max-w-[432px] flex-col overflow-hidden bg-[#f7f8fa] text-[#303039]"
        style={{ fontFamily: "Roboto, Arial, sans-serif" }}
      >
        <header className="relative z-10 flex h-[48px] shrink-0 items-center bg-[#23242f] px-4 text-white">
          <Link
            href="/account"
            className="flex h-full items-center gap-0.5 text-white"
            data-testid="button-back"
          >
            <ChevronLeft className="h-[22px] w-4" strokeWidth={1.8} />
            <span className="text-[14px] font-normal">Dos</span>
          </Link>
          <h1 className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[20px] font-normal leading-none">
            Profil de l&apos;entreprise
          </h1>
        </header>

        <section
          aria-label="Profil de l'entreprise"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8"
        >
          <div className="mb-4 mt-4 rounded-2xl bg-[#142644] p-5 text-white shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <img src="/scotgold-logo.png" alt="Scotgold Resources Ltd." className="h-14 w-14 rounded-lg bg-white object-contain p-1" />
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/70">Présentation</p>
                <h2 className="mt-1 text-lg font-semibold leading-snug">Scotgold Resources Ltd.</h2>
              </div>
            </div>
            <p className="text-sm leading-6 text-white/90">
              Notre plateforme permet aux utilisateurs de découvrir et d’acheter les produits proposés
              par l’entreprise, puis de suivre leurs opérations depuis leur compte.
            </p>
          </div>

          <article className="mb-4 rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-[#142644]">Comment fonctionne la plateforme ?</h2>
            <ol className="space-y-4">
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3ead2] text-[#8a6724]"><PackageCheck className="h-4 w-4" /></span>
                <div>
                  <h3 className="text-sm font-semibold">1. Choisir un produit</h3>
                  <p className="mt-1 text-sm leading-5 text-[#626773]">Consultez les offres disponibles et lisez leur prix, leur durée et leurs modalités avant de choisir.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3ead2] text-[#8a6724]"><ClipboardCheck className="h-4 w-4" /></span>
                <div>
                  <h3 className="text-sm font-semibold">2. Valider l’achat et les conditions</h3>
                  <p className="mt-1 text-sm leading-5 text-[#626773]">Avant de confirmer, vérifiez les conditions applicables au produit et à votre compte.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3ead2] text-[#8a6724]"><Coins className="h-4 w-4" /></span>
                <div>
                  <h3 className="text-sm font-semibold">3. Suivre votre produit</h3>
                  <p className="mt-1 text-sm leading-5 text-[#626773]">Retrouvez son état et les opérations associées dans votre espace. Les crédits éventuels suivent les modalités affichées pour l’offre achetée.</p>
                </div>
              </li>
            </ol>
          </article>

          <article className="mb-4 rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-2 text-base font-semibold text-[#142644]">Un contrat d’un an</h2>
            <p className="text-sm leading-6 text-[#626773]">
              Lorsqu’un utilisateur achète un produit et accepte les conditions correspondantes, un
              contrat d’une durée d’un an est conclu entre l’utilisateur et la plateforme. La durée et
              les modalités propres au produit restent celles qui sont indiquées dans son offre au
              moment de l’achat.
            </p>
            <p className="mt-3 text-xs leading-5 text-[#777d88]">
              Cette présentation résume le fonctionnement général. Consultez les conditions complètes
              avant chaque achat ; elles prévalent pour votre contrat.
            </p>
          </article>

          <article className="mb-4 rounded-2xl border border-[#e8dfca] bg-[#fffaf0] p-4">
            <div className="mb-2 flex items-center gap-2 text-[#8a6724]">
              <MapPin className="h-4 w-4" />
              <h2 className="text-base font-semibold">Projet d’implantation au Tchad</h2>
            </div>
            <p className="text-sm leading-6 text-[#626773]">
              Après le lancement de la plateforme, notre équipe prévoit l’ouverture de son siège
              social au Tchad dans les trois mois. Il s’agit d’un projet annoncé par l’équipe ; nous
              communiquerons les informations confirmées au fur et à mesure.
            </p>
          </article>

          <Link href="/invest" className="flex min-h-12 items-center justify-between rounded-xl bg-[#142644] px-4 text-sm font-semibold text-white">
            Découvrir nos produits
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}

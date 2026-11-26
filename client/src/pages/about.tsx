import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import CompanyVideo from "@/components/company-video";
import FloatingPageActions from "@/components/floating-page-actions";
import { useAuth } from "@/lib/auth";
import { getCountryByCode, type ApiCountry } from "@/lib/countries";
import teamPhoto from "@assets/20261122_224816_1795616861207.jpg";
import productionCollage from "@assets/20261124_105936_1795622669292.jpg";
import poultryPhoto from "@assets/20261122_225135_1795622669354.jpg";
import "./about-profile.css";

type WithdrawalSettings = {
  minWithdrawal: number;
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

function formatConfiguredMinimum(value: number | undefined, currency: string | undefined) {
  if (!Number.isSafeInteger(value) || value === undefined || value < 0 || !currency) {
    return null;
  }

  const displayCurrency = ["XOF", "XAF", "FCFA"].includes(currency.toUpperCase())
    ? "FCFA"
    : currency.toUpperCase();

  return {
    amount: new Intl.NumberFormat("fr-FR").format(value),
    currency: displayCurrency,
  };
}

export default function AboutPage() {
  const { user } = useAuth();
  const {
    data: withdrawalSettings,
    isLoading: isMinimumLoading,
    isError: isMinimumError,
  } = useQuery<WithdrawalSettings>({
    queryKey: ["/api/settings/withdrawal"],
    enabled: Boolean(user),
  });
  const {
    data: countries = [],
    isLoading: areCountriesLoading,
    isError: areCountriesUnavailable,
  } = useQuery<ApiCountry[]>({
    queryKey: ["/api/countries"],
    enabled: Boolean(user),
  });

  if (!user) return null;

  const country = getCountryByCode(user.country.trim().toUpperCase(), countries);
  const minimum = formatConfiguredMinimum(
    withdrawalSettings?.minWithdrawal,
    country?.currency,
  );
  const isMinimumBusy = isMinimumLoading || areCountriesLoading;
  const isMinimumUnavailable =
    isMinimumError || areCountriesUnavailable || !minimum;

  return (
    <main className="bcb-page bcb-anufarm-layout">
      <header className="bcb-header">
        <div className="bcb-header-inner">
          <Link href="/account" className="bcb-back" aria-label="Retour au compte">
            <ChevronLeft aria-hidden="true" />
            <span>Retour</span>
          </Link>
          <h1 className="bcb-header-title">à propos de nous</h1>
        </div>
      </header>

      <article id="top" className="bcb-content">
        <section className="bcb-hero">
          <div className="bcb-intro">
            <SectionLabel>PROFIL DE L’ENTREPRISE</SectionLabel>
            <h2>BCB Farm<br /><em>l’élevage moderne.</em></h2>
            <p className="bcb-lede">
              La société BCB Farm a été fondée en 2016 et est un leader dans l’élevage moderne de
              volailles, grâce à une technologie d’élevage avancée et une chaîne de vente complète.
            </p>
            <div className="bcb-origin"><span className="bcb-origin-dot" /> Depuis 2016</div>
          </div>
          <div className="bcb-hero-image-wrap">
            <img
              src={poultryPhoto}
              alt="Poules dans un élevage et présentation de l’application BCB Farm"
              className="bcb-hero-image"
              fetchPriority="high"
            />
            <span className="bcb-image-caption">BCB FARM · ÉLEVAGE MODERNE</span>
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
          <img
            src={productionCollage}
            alt="Collage de volailles, d’œufs, de bovins et de produits carnés"
            className="bcb-story-image"
            loading="lazy"
          />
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
          <img
            src={teamPhoto}
            alt="Personnes réunies devant une bannière BCB Farms"
            className="bcb-team-image"
            loading="lazy"
          />
        </section>

        <section className="bcb-sharing">
          <div className="bcb-sharing-top">
            <SectionLabel>PARTAGE DES BÉNÉFICES</SectionLabel>
            <span className="bcb-share-number">5<span>%</span></span>
          </div>
          <h2>Une part des bénéfices<br />revient aux investisseurs.</h2>
          <p>
            Nous reversons 5 % des bénéfices aux investisseurs afin de réaliser notre objectif de
            partage des bénéfices et de développement durable.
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
              <div>
                <h3>Sur le compte ferme</h3>
                <p>Les bénéfices sont crédités sur le solde de votre compte ferme toutes les 24 heures.</p>
              </div>
            </div>
            <div className="bcb-flow-step">
              <span className="bcb-step-count">02</span>
              <div>
                <h3>Retrait quotidien</h3>
                <p>Vous pouvez retirer les bénéfices vers votre portefeuille Mobile Money quotidiennement.</p>
              </div>
            </div>
          </div>
          <div className="bcb-minimum">
            <span>Montant minimum de retrait configuré</span>
            <strong
              aria-live="polite"
              aria-busy={isMinimumBusy}
              role={isMinimumUnavailable && !isMinimumBusy ? "status" : undefined}
            >
              {isMinimumBusy
                ? "Chargement…"
                : isMinimumUnavailable
                  ? "Indisponible"
                  : <>{minimum.amount} <small>{minimum.currency}</small></>}
            </strong>
          </div>
        </section>

        <section className="bcb-native-video" aria-label="Vidéo de présentation BCB Farm">
          <CompanyVideo title="BCB Farm en vidéo" />
        </section>
      </article>
      <FloatingPageActions showGift={false} />
    </main>
  );
}

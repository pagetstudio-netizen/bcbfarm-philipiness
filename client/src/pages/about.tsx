import { ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import CompanyVideo from "@/components/company-video";
import FloatingPageActions from "@/components/floating-page-actions";
import { useAuth } from "@/lib/auth";
import teamPhoto from "@assets/20261122_224816_1795616861207.jpg";
import productionCollage from "@assets/20261124_105936_1795622669292.jpg";
import poultryPhoto from "@assets/20261122_225135_1795622669354.jpg";
import companyPoultryPhoto from "@assets/20261125_155910_1795685665152.jpg";
import companyCertificatesPhoto from "@assets/20261114_074519_1795685665199.jpg";
import "./about-profile.css";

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

export default function AboutPage() {
  const { user } = useAuth();

  if (!user) return null;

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
          <div className="bcb-company-heading">
            <SectionLabel>BCB FARMS, LLC</SectionLabel>
            <h2>Excavation et préparation de terrains.</h2>
          </div>
          <p>
            BCB Farms, LLC est une entreprise locale d’excavation et de préparation de terrains
            basée à Savannah, dans le Tennessee. Elle possède plus de 16 ans d’expérience dans ce
            secteur.
          </p>
          <img
            src={companyPoultryPhoto}
            alt="Poules dans un grand bâtiment d’élevage"
            className="bcb-company-image"
            loading="lazy"
          />
          <h3>Services proposés</h3>
          <ul className="bcb-company-list">
            <li>
              <strong>Défrichage et paillage forestier :</strong> nettoyage de terrains envahis par
              la végétation, abattage d’arbres, broyage et préparation de parcelles pour la
              construction.
            </li>
            <li>
              <strong>Terrassement et nivellement :</strong> préparation de sites de construction,
              nivellement de terrain, creusement et remodelage de pentes.
            </li>
            <li>
              <strong>Drainage et accès :</strong> installation de systèmes de drainage, pose de
              ponceaux, construction d’allées et de routes, et pose de gravier.
            </li>
            <li>
              <strong>Démolition et urgences :</strong> travaux de démolition légère et services
              d’intervention d’urgence. L’entreprise ne réalise pas de travaux de béton ni
              d’asphalte.
            </li>
          </ul>
          <img
            src={companyCertificatesPhoto}
            alt="Certificats encadrés de BCB Farms, LLC"
            className="bcb-company-image"
            loading="lazy"
          />
          <h3>Réputation et retours clients</h3>
          <p>
            L’entreprise affiche une note de 5,0/5 sur HomeAdvisor et reçoit des recommandations
            positives sur Angi. Les clients soulignent l’honnêteté de l’équipe dirigée par Casey et
            Cassie, le respect des budgets et le suivi régulier des chantiers, avec des photos
            envoyées chaque jour.
          </p>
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
        </section>

        <section className="bcb-native-video" aria-label="Vidéo de présentation BCB Farm">
          <CompanyVideo title="BCB Farm en vidéo" />
        </section>
      </article>
      <FloatingPageActions showGift={false} />
    </main>
  );
}

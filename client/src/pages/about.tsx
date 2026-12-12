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

function ProductMark({ children }: { children: string }) {
  return (
    <div className="bcb-product">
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
          <Link href="/account" className="bcb-back" aria-label="Back to account">
            <ChevronLeft aria-hidden="true" />
            <span>Back</span>
          </Link>
          <h1 className="bcb-header-title">About us</h1>
        </div>
      </header>

      <article id="top" className="bcb-content">
        <section className="bcb-hero">
          <div className="bcb-intro">
            <SectionLabel>COMPANY PROFILE</SectionLabel>
            <h2>BCB Farm<br /><em>modern farming.</em></h2>
            <p className="bcb-lede">
              BCB Farm was founded in 2016 and is a leader in modern poultry farming, supported by
              advanced farming technology and a complete sales network.
            </p>
            <div className="bcb-origin"><span className="bcb-origin-dot" /> Since 2016</div>
          </div>
          <div className="bcb-hero-image-wrap">
            <img
              src={poultryPhoto}
              alt="Chickens at a farm and a presentation of the BCB Farm app"
              className="bcb-hero-image"
              fetchPriority="high"
            />
            <span className="bcb-image-caption">BCB FARM · MODERN FARMING</span>
          </div>
        </section>

        <section className="bcb-story">
          <div className="bcb-story-copy">
            <SectionLabel>OUR BUSINESS</SectionLabel>
            <h2>Modern poultry<br />farming.</h2>
            <p>
              We are a modern poultry farming company with years of experience in poultry
              technology and a complete sales network.
            </p>
          </div>
          <img
            src={productionCollage}
            alt="Collage of poultry, eggs, cattle, and meat products"
            className="bcb-story-image"
            loading="lazy"
          />
        </section>

        <section className="bcb-products">
          <div className="bcb-products-heading">
            <SectionLabel>REVENUE SOURCES</SectionLabel>
            <h2>Our products.</h2>
          </div>
          <div className="bcb-product-list">
            <ProductMark>Eggs</ProductMark>
            <ProductMark>Meat</ProductMark>
            <ProductMark>Dairy products</ProductMark>
          </div>
        </section>

        <section className="bcb-team">
          <div className="bcb-team-copy">
            <SectionLabel>BCB FARM</SectionLabel>
            <h2>Modern poultry<br />farming.</h2>
          </div>
          <img
            src={teamPhoto}
            alt="People gathered in front of a BCB Farms banner"
            className="bcb-team-image"
            loading="lazy"
          />
        </section>

        <section className="bcb-sharing">
          <div className="bcb-company-heading">
            <SectionLabel>BCB FARMS, LLC</SectionLabel>
            <h2>Excavation and site preparation.</h2>
          </div>
          <p>
            BCB Farms, LLC is a local excavation and site-preparation company based in Savannah,
            Tennessee, with more than 16 years of experience.
          </p>
          <img
            src={companyPoultryPhoto}
            alt="Chickens inside a large poultry building"
            className="bcb-company-image"
            loading="lazy"
          />
          <h3>Services offered</h3>
          <ul className="bcb-company-list">
            <li>
              <strong>Land clearing and forestry mulching:</strong> clearing overgrown land, tree
              removal, mulching, and preparing lots for construction.
            </li>
            <li>
              <strong>Earthwork and grading:</strong> preparing construction sites, leveling land,
              excavation, and slope reshaping.
            </li>
            <li>
              <strong>Drainage and access:</strong> installing drainage systems and culverts,
              building driveways and roads, and laying gravel.
            </li>
            <li>
              <strong>Demolition and emergency services:</strong> light demolition and emergency
              response. The company does not perform concrete or asphalt work.
            </li>
          </ul>
          <img
            src={companyCertificatesPhoto}
            alt="Framed BCB Farms, LLC certificates"
            className="bcb-company-image"
            loading="lazy"
          />
          <h3>Reputation and customer feedback</h3>
          <p>
            The company has a 5.0/5 rating on HomeAdvisor and positive recommendations on Angi.
            Customers highlight the honesty of Casey and Cassie's team, its respect for budgets,
            and regular project updates with daily photos.
          </p>
        </section>

        <section className="bcb-payout">
          <div className="bcb-payout-heading">
            <SectionLabel>YOUR EARNINGS</SectionLabel>
            <h2>Credited every<br /><em>24 hours.</em></h2>
          </div>
          <div className="bcb-flow">
            <div className="bcb-flow-step">
              <div>
                <h3>In your farm account</h3>
                <p>Earnings are credited to your farm account balance every 24 hours.</p>
              </div>
            </div>
            <div className="bcb-flow-step">
              <div>
                <h3>Daily withdrawals</h3>
                <p>You can withdraw your earnings to your Mobile Money wallet daily.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bcb-native-video" aria-label="BCB Farm introduction video">
          <CompanyVideo title="BCB Farm video" />
        </section>
      </article>
      <FloatingPageActions showGift={false} />
    </main>
  );
}

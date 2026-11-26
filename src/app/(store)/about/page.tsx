import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/shared/container";
import { AssetImage } from "@/components/shared/asset-image";
import { assets } from "@/data/assets";
import { brand } from "@/data/brand";

export const metadata: Metadata = {
  title: `About ${brand.name}`,
  description: `Why ${brand.name} stocks the Aerovate AR shuttlecock range, and how to choose between AR No. 3, No. 7, No. 9 and No. 3000.`,
};

export default function AboutPage() {
  return (
    <main id="main-content" className="about-page">
      <header className="editorial-heading">
        <Container><p className="eyebrow">{brand.tagline.toUpperCase()}</p><h1>Made for the rally.</h1><p>Shuttlecocks that fly the same, tube after tube. Grips that hold when it matters.</p></Container>
      </header>
      <section className="brand-feature">
        <Container className="brand-feature-grid">
          <div className="brand-feature-photo">
            <AssetImage src={assets.aboutStory} alt="An AR No. 3 tube and feather shuttlecocks on a green badminton court" sizes="(max-width: 700px) 100vw, 50vw" eager />
          </div>
          <div className="brand-feature-copy">
            <p className="eyebrow">01 / OUR STORY</p><h2>It starts with<br />the shuttle.</h2>
            <p>A rally is only as good as the shuttle in the air. A tube that flies unevenly, or breaks after a few games, takes something away from every session.</p>
            <p>{brand.name} brings together the Aerovate AR range: feather shuttles graded for match play, practice and coaching feeds, nylon shuttles for club nights, and grips for every racket in the bag.</p>
            <Link className="text-link" href="/categories/feather-shuttlecocks">Discover feather shuttlecocks ↗</Link>
          </div>
        </Container>
      </section>
      <section className="brand-feature brand-feature-warm">
        <Container className="brand-feature-grid brand-feature-reverse">
          <div className="brand-feature-copy">
            <p className="eyebrow">02 / CHOOSING YOUR SHUTTLE</p><h2>One range.<br />Every kind of session.</h2>
            <p><strong>AR No. 3</strong> uses premium A+ grade feather for match play. <strong>AR No. 7</strong> is built for drills and practice. <strong>AR No. 9</strong> keeps its flight through multi-shuttle training feeds. <strong>AR No. 3000</strong> is the Club Series nylon shuttle.</p>
            <p>Feather shuttles come in speeds 76, 77 and 78. Warm halls and higher altitudes play faster, so choose a slower speed; cold halls play slower, so choose a faster speed. If you are unsure, start with 77.</p>
            <Link className="text-link" href="/products">Shop the full range ↗</Link>
          </div>
          <div className="brand-feature-photo">
            <AssetImage src={assets.aboutPhilosophy} alt="An AR No. 9 feather shuttlecock seen from above, showing its sixteen feathers" sizes="(max-width: 700px) 100vw, 50vw" />
          </div>
        </Container>
      </section>
      <section className="brand-games">
        <Container>
          <div className="section-heading"><div><p className="eyebrow">MORE WAYS TO PLAY</p><h2>Finish the kit.</h2></div><Link className="text-link" href="/contact">Talk to our team ↗</Link></div>
          <div className="brand-games-grid">
            <Link className="brand-game" href="/categories/nylon-shuttlecocks"><div className="brand-game-photo"><AssetImage src={assets.arNo3000Group} alt="AR No. 3000 nylon shuttlecock tubes with yellow shuttlecocks" sizes="(max-width: 700px) 100vw, 50vw" /></div><span>Nylon shuttlecocks <span aria-hidden="true">↗</span></span></Link>
            <Link className="brand-game" href="/categories/overgrips"><div className="brand-game-photo"><AssetImage src={assets.overgripCategory} alt="A jar of Hyper Wrap overgrips with black grip rolls" sizes="(max-width: 700px) 100vw, 50vw" /></div><span>Overgrips & grips <span aria-hidden="true">↗</span></span></Link>
          </div>
        </Container>
      </section>
    </main>
  );
}

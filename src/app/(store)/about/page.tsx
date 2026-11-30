import type { Metadata } from "next";
import Link from "next/link";
import { AssetImage } from "@/components/shared/asset-image";
import { assets } from "@/data/assets";
import { brand } from "@/data/brand";

export const metadata: Metadata = {
  title: `About ${brand.name}`,
  description: `${brand.name} is an India-born badminton brand. Meet the AR shuttlecock range and choose between AR No. 3, No. 7, No. 9 and No. 3000.`,
};

const range = [
  { name: "AR No. 3", use: "Club and competitive play", text: "Natural goose feathers in a solid cork base, in speeds 76 and 77.", href: "/categories/feather-shuttlecocks" },
  { name: "AR No. 7", use: "Drills and practice", text: "Built to last through practice sessions and drills.", href: "/categories/feather-shuttlecocks" },
  { name: "AR No. 9", use: "Training feeds", text: "Keeps its flight through multi-shuttle coaching feeds.", href: "/categories/feather-shuttlecocks" },
  { name: "AR No. 3000", use: "Club nights", text: "The Club Series nylon shuttle, by the tube of six.", href: "/categories/nylon-shuttlecocks" },
];

// Speeds confirmed by Aerovate: AR No. 3 in 76 and 77, every other shuttle in 76.
const speeds = [
  { speed: "76", hall: "Warm halls and hill towns", note: "Warm, thin air carries a shuttle further, so it takes the slower number. Every Aerovate shuttle comes in 76." },
  { speed: "77", hall: "Cooler and air-conditioned halls", note: "Denser air slows a shuttle, so pick one step faster. AR No. 3 comes in 77." },
];

const kit = [
  { label: "Nylon shuttlecocks", href: "/categories/nylon-shuttlecocks", image: assets.arNo3000Group, alt: "AR No. 3000 nylon shuttlecock tubes with yellow shuttlecocks" },
  { label: "Overgrips", href: "/categories/overgrips", image: assets.overgripCategory, alt: "A jar of Hyper Wrap overgrips with black grip rolls" },
  { label: "Base grips", href: "/categories/replacement-grips", image: assets.replacementGripCategory, alt: "Aerowrap basegrips in several colours" },
];

export default function AboutPage() {
  return (
    <main id="main-content" className="court page">
      <header className="wrap page-hero" data-enter>
        <p className="eyebrow">ABOUT {brand.name.toUpperCase()}</p>
        <h1 className="page-hero__title">Born in India, built for badminton.</h1>
        <p className="page-hero__lede">Reliable, high-performance gear designed for Indian conditions and Indian players.</p>
      </header>

      <div className="wrap">
        <figure className="page-photo page-photo--wide">
          <AssetImage src={assets.aboutStory} alt="An AR No. 3 tube and feather shuttlecocks on a green badminton court" sizes="(max-width: 760px) 100vw, 1320px" eager />
        </figure>
      </div>

      <section className="wrap page-split" aria-labelledby="about-story">
        <div>
          <p className="eyebrow">01 · OUR STORY</p>
          <h2 id="about-story" className="page-h2">
            Elevating the game.
          </h2>
        </div>
        <div className="page-prose">
          <p>{brand.name} was founded with one simple mission: to elevate the game for every player in the Indian badminton community. Players here needed reliable, high-performance gear designed for Indian conditions, so we set out to make products they can truly trust.</p>
          <p>Quality is our baseline. From precision-engineered shuttlecocks to grip technology, every product is made for consistency, control and comfort, so players can focus on what matters: their game.</p>
          <p>We are proud to be an India-born brand serving the country&apos;s growing badminton spirit, from local courts to national arenas.</p>
        </div>
      </section>

      <section className="wrap page-section" aria-labelledby="about-range">
        <p className="eyebrow">02 · THE RANGE</p>
        <h2 id="about-range" className="page-h2">
          One range. Every kind of session.
        </h2>
        <ol className="range">
          {range.map((item) => (
            <li key={item.name}>
              <Link className="range__row" href={item.href}>
                <span className="range__name">{item.name}</span>
                <span className="range__use">{item.use}</span>
                <span className="range__text">{item.text}</span>
                <span className="range__go m-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap page-split page-section" aria-labelledby="about-speed">
        <figure className="page-photo page-photo--tall">
          <AssetImage src={assets.aboutPhilosophy} alt="An AR No. 9 feather shuttlecock seen from above, showing its sixteen feathers" sizes="(max-width: 900px) 100vw, 45vw" />
        </figure>
        <div>
          <p className="eyebrow">03 · SPEED</p>
          <h2 id="about-speed" className="page-h2">
            Pick a speed for your hall.
          </h2>
          <p className="page-prose">Aerovate shuttles come in speed 76, and AR No. 3 also comes in 77. The temperature and height of the hall change how far a shuttle flies.</p>
          <dl className="speeds">
            {speeds.map((item) => (
              <div key={item.speed}>
                <dt>{item.speed}</dt>
                <dd>
                  <strong>{item.hall}</strong>
                  <span>{item.note}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Link className="btn btn--primary" href="/products">
            Shop the range <span className="m-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="wrap page-section" aria-labelledby="about-kit">
        <div className="related__head">
          <div>
            <p className="eyebrow">04 · THE REST OF THE BAG</p>
            <h2 id="about-kit" className="page-h2">
              Finish the kit.
            </h2>
          </div>
          <Link className="btn btn--ghost" href="/contact">
            Talk to us
          </Link>
        </div>
        <ul className="kit">
          {kit.map((item) => (
            <li key={item.href}>
              <Link className="kit__card" href={item.href}>
                <span className="kit__photo">
                  <AssetImage src={item.image} alt={item.alt} sizes="(max-width: 900px) 100vw, 33vw" />
                </span>
                <span className="kit__label">
                  {item.label} <span className="m-arrow" aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

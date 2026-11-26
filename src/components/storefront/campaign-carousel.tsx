"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { AssetImage } from "@/components/shared/asset-image";
import type { CampaignSlide } from "@/types/banner";
import { brand } from "@/data/brand";

function subscribeReducedMotion(listener: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", listener);
  return () => preference.removeEventListener("change", listener);
}
function reducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

export function CampaignCarousel({
  slides,
  interval = 5500,
}: {
  slides: CampaignSlide[];
  interval?: number;
}) {
  const [index, setIndex] = useState(0);
  const [firstImageLoaded, setFirstImageLoaded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    reducedMotionSnapshot,
    () => true,
  );
  const hidden = useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => true,
  );
  const id = useId();
  const activeIndex = slides.length ? index % slides.length : 0;
  const rotating =
    !reducedMotion && !hidden && !focused && !hovered && slides.length > 1;

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % slides.length),
      Math.max(5000, interval),
    );
    return () => window.clearInterval(timer);
  }, [rotating, interval, slides.length, activeIndex]);

  if (!slides.length) return null;
  const active = slides[activeIndex];
  function goTo(next: number) {
    setIndex((next + slides.length) % slides.length);
  }
  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    }
    if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    }
    if (event.key === "End") {
      event.preventDefault();
      goTo(slides.length - 1);
    }
  }

  return (
    <section
      className="campaign-carousel"
      aria-roledescription="carousel"
      aria-labelledby={`${id}-heading`}
      tabIndex={0}
      onKeyDown={handleKey}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-active-slide={active.id}
      data-rotating={rotating}
    >
      <h1 id={`${id}-heading`} className="sr-only">
        {brand.name}: badminton shuttlecocks and grips
      </h1>
      <p className="sr-only">
        Use the left and right arrow keys to browse campaigns. Home selects the
        first; End selects the last. Use the previous and next buttons to browse.
        Campaigns advance automatically every few seconds.
      </p>
      <div
        className="campaign-stage"
        aria-live={rotating ? "off" : "polite"}
        aria-atomic="false"
      >
        {slides.map((slide, slideIndex) => {
          const isActive = slideIndex === activeIndex;
          return (
            <article
              className={`campaign-slide ${isActive ? "is-active" : ""}`}
              key={slide.id}
              aria-roledescription="slide"
              aria-label={`${slideIndex + 1} of ${slides.length}: ${slide.label}`}
              aria-hidden={!isActive}
              inert={!isActive}
            >
              <Link className="campaign-image" href={slide.href} aria-label={slide.label}>
                <span className="campaign-image-artwork">
                {/* Start with one banner. Warm the next after the first image
                    loads, so hidden campaigns do not compete with the hero. */}
                {(slideIndex === 0 || isActive || (firstImageLoaded && slideIndex === (activeIndex + 1) % slides.length)) && <AssetImage
                  src={slide.image}
                  mobileSrc={slide.mobileImage}
                  alt={slide.imageAlt}
                  sizes="100vw"
                  eager={isActive}
                  fetchPriority={isActive ? "high" : "low"}
                  onLoad={slideIndex === 0 ? () => setFirstImageLoaded(true) : undefined}
                />}
                </span>
              </Link>
              <div className="campaign-copy">
                <p className="campaign-eyebrow">{slide.eyebrow}</p>
                <h2>{slide.headline}</h2>
                <p className="campaign-description">{slide.description}</p>
                <Link className="campaign-cta" href={slide.href}>{slide.cta}<ArrowUpRight size={18}/></Link>
              </div>
            </article>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="campaign-arrow-controls" role="group" aria-label="Banner navigation">
          <button className="campaign-nav-arrow campaign-nav-previous" type="button" aria-label="Previous banner" onClick={() => goTo(activeIndex - 1)}><ChevronLeft size={24}/></button>
          <button className="campaign-nav-arrow campaign-nav-next" type="button" aria-label="Next banner" onClick={() => goTo(activeIndex + 1)}><ChevronRight size={24}/></button>
        </div>
      )}
    </section>
  );
}

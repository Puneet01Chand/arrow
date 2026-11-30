"use client";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { AssetImage } from "@/components/shared/asset-image";
import { productDisplayImage } from "@/lib/product-editor";
import { productTransitionName } from "./catalogue";
import { PlateImage } from "./plate-image";

// The product page gallery: a native scroll-snap track (swipe on a phone,
// arrows and thumbnails everywhere) that shows the chosen colour's photo.
export function ProductMedia({
  slug,
  name,
  category,
  images,
  focus,
}: {
  slug: string;
  name: string;
  category: string;
  images: string[];
  /** The photo to bring into view, e.g. the selected colour's. */
  focus?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [current, setCurrent] = useState(0);
  const [announce, setAnnounce] = useState("");
  const count = images.length;

  const go = useCallback((index: number) => {
    const el = track.current;
    const slide = el?.children[index] as HTMLElement | undefined;
    if (!el || !slide) return;
    setCurrent(index);
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // A colour with its own photo brings that photo forward.
  useEffect(() => {
    if (!focus) return;
    const index = images.indexOf(focus);
    const el = track.current;
    const slide = el?.children[index] as HTMLElement | undefined;
    if (!el || !slide) return;
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  }, [focus, images]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const nearest = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return 0;
    return Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
  };
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setCurrent(nearest()));
  };
  const onSettle = () => {
    const index = nearest();
    setCurrent(index);
    setAnnounce(count > 1 ? `Photo ${index + 1} of ${count}` : "");
  };

  if (!count) return <div className="media"><div className="media__frame" /></div>;

  return (
    <section className="media" aria-roledescription="carousel" aria-label={`Photos of ${name}`}>
      <div className="media__stage">
        <div className="media__track" ref={track} tabIndex={0} onScroll={onScroll} onScrollEnd={onSettle} aria-label="Photos">
          {images.map((src, index) => {
            const image = (
              <span className="media__frame">
                <PlateImage
                  src={productDisplayImage(src, category)}
                  alt={index === 0 ? name : `${name}, photo ${index + 1}`}
                  sizes="(max-width: 900px) 100vw, 52vw"
                  eager={index === 0}
                />
              </span>
            );
            return (
              <div key={src} className="media__slide" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`}>
                {index === 0 ? (
                  <ViewTransition name={productTransitionName(slug)} share="morph" default="none">
                    {image}
                  </ViewTransition>
                ) : (
                  image
                )}
              </div>
            );
          })}
        </div>
        {count > 1 && (
          <div className="media__arrows">
            <button
              type="button"
              className="media__arrow"
              aria-label="Previous photo"
              disabled={current === 0}
              onClick={(event) => {
                go(current - 1);
                if (current - 1 === 0) (event.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="media__arrow"
              aria-label="Next photo"
              disabled={current === count - 1}
              onClick={(event) => {
                go(current + 1);
                if (current + 1 === count - 1) (event.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
        {count > 1 && (
          <p className="media__counter" aria-hidden="true">
            {current + 1} / {count}
          </p>
        )}
      </div>
      {count > 1 && (
        <nav className="media__thumbs" aria-label="Choose a photo">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              className="media__thumb"
              aria-label={`Show photo ${index + 1} of ${count}`}
              aria-current={index === current ? "true" : undefined}
              onClick={() => go(index)}
            >
              <span className="media__thumb-img">
                <AssetImage src={productDisplayImage(src, category)} alt="" sizes="88px" />
              </span>
            </button>
          ))}
        </nav>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

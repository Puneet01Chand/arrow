"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PlateImage } from "./plate-image";
import { modelFor } from "@/frontend/lib/products.js";
import type { Product } from "@/types/product";
import { shortName } from "./catalogue";

const StudioCanvas = dynamic(() => import("@/frontend/three/StudioCanvas.jsx"), { ssr: false });

// The product page's one WebGL moment: the shuttle itself, built to the
// Laws of Badminton, to turn over and take apart. The canvas loads as the
// section nears the screen and stops drawing when it leaves.
export function ShuttleStudio({ product, speed }: { product: Product; speed: string | null }) {
  const model = modelFor(product);
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [explode, setExplode] = useState(false);
  const [spin, setSpin] = useState(true);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const load = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "400px 0px" });
    const draw = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    load.observe(el);
    draw.observe(el);
    return () => {
      load.disconnect();
      draw.disconnect();
    };
  }, []);

  if (!model) return null;
  const name = shortName(product.name);
  const feather = product.category === "feather-shuttlecocks";
  const still = product.images?.[1] ?? product.image;

  return (
    <section ref={section} className="studio" aria-labelledby="studio-title">
      <div className="wrap studio__grid">
        <div className="studio__copy">
          <p className="eyebrow">In 3D</p>
          <h2 id="studio-title" className="studio__title">
            Turn the {name.replace(/\s+(Feather|Nylon)\s+Shuttlecocks$/i, "")} over
          </h2>
          <p className="studio__lede">
            Drag it to spin, or use the arrow keys.
            {feather && " Pick a speed above and the band on the cork prints it."}
          </p>
          <dl className="studio__facts">
            {feather ? (
              <div>
                <dt>Feathers</dt>
                <dd>16, each 62 to 70 mm long</dd>
              </div>
            ) : (
              <div>
                <dt>Skirt</dt>
                <dd>One moulded nylon piece</dd>
              </div>
            )}
            <div>
              <dt>Tips</dt>
              <dd>A 58 to 68 mm circle</dd>
            </div>
            <div>
              <dt>Cork base</dt>
              <dd>25 to 28 mm across, rounded</dd>
            </div>
          </dl>
          <p className="studio__note">Sizes from the Laws of Badminton, which every match shuttle meets.</p>
          <div className="studio__controls">
            <button type="button" className="btn btn--ghost btn--sm" aria-pressed={explode} onClick={() => setExplode((value) => !value)}>
              {explode ? "Put it back together" : "Take it apart"}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" aria-pressed={!spin} onClick={() => setSpin((value) => !value)}>
              {spin ? "Pause the spin" : "Start the spin"}
            </button>
          </div>
        </div>
        <div className="studio__stage">
          <div className="studio__glow" aria-hidden="true" />
          {near ? (
            <StudioCanvas
              variant={model.variant}
              label={model.label}
              option={speed ?? (model.variant === "training" ? "Blue" : "77")}
              explode={explode}
              spin={spin}
              active={visible}
              name={name}
              fallback={
                <span className="studio__still">
                  <PlateImage src={still} alt={name} sizes="(max-width: 900px) 100vw, 50vw" />
                </span>
              }
            />
          ) : (
            <span className="studio__loading" aria-hidden="true" />
          )}
        </div>
      </div>
    </section>
  );
}

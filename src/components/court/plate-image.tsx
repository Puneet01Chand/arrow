"use client";
import { useRef, useState } from "react";
import { AssetImage } from "@/components/shared/asset-image";

// A product photograph in a fixed frame. Most catalogue photos are portrait
// and fill the frame edge to edge. A landscape, square or very tall photo
// would lose too much to the crop, so it sits whole on its own background
// colour (read from the photo's corners) with its edges faded into it.
const FRAME = 3 / 4;

function cornerColour(img: HTMLImageElement) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "";
    context.drawImage(img, 0, 0, 16, 16);
    const { data } = context.getImageData(0, 0, 16, 16);
    let r = 0, g = 0, b = 0, n = 0;
    for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15], [1, 1], [14, 1], [1, 14], [14, 14]]) {
      const i = (y * 16 + x) * 4;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
    }
    return `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})`;
  } catch {
    // Photos from another host without CORS can't be read; keep the plate colour.
    return "";
  }
}

export function PlateImage({ src, alt, sizes, eager = false }: { src: string; alt: string; sizes: string; eager?: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const [whole, setWhole] = useState<{ ground: string } | null>(null);
  function measure() {
    const img = box.current?.querySelector<HTMLImageElement>("img");
    if (!img?.naturalWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    if (ratio > FRAME * 1.2 || ratio < FRAME * 0.8) setWhole({ ground: cornerColour(img) });
  }
  return (
    <span
      ref={box}
      className={`plate ${whole ? "is-whole" : ""}`}
      style={whole?.ground ? { backgroundColor: whole.ground } : undefined}
    >
      <span className="plate__main">
        <AssetImage key={src} src={src} alt={alt} sizes={sizes} eager={eager} onLoad={measure} />
      </span>
    </span>
  );
}

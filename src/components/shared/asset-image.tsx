"use client";
import "./loading-shimmer.css";
import Image, { getImageProps } from "next/image";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { isImageKitHost } from "@/lib/image-hosts";
function unoptimizedImage(src: string) {
  return !(src.startsWith("/") && !src.startsWith("//")) && !isImageKitHost(src);
}
function AssetImageContent({
  src,
  mobileSrc,
  alt,
  sizes = "100vw",
  className = "",
  eager = false,
  fetchPriority = eager ? "high" : "auto",
  onLoad,
}: {
  src: string;
  mobileSrc?: string;
  alt: string;
  sizes?: string;
  className?: string;
  eager?: boolean;
  fetchPriority?: "high" | "auto" | "low";
  onLoad?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const mobileProps=mobileSrc?getImageProps({src:mobileSrc,alt,fill:true,sizes,unoptimized:unoptimizedImage(mobileSrc)}).props:undefined;
  if (failed)
    return (
      <div className="image-fallback" role="img" aria-label={alt}>
        <ImageOff size={28} />
        <span>Image unavailable</span>
      </div>
    );
  const image = <Image
      src={src}
      alt={alt}
      fill
      unoptimized={unoptimizedImage(src)}
      sizes={sizes}
      className={`${className} asset-image ${loaded ? "is-loaded" : ""}`}
      onLoad={() => { setLoaded(true); onLoad?.(); }}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
    />;
  return <>
    {!loaded&&<span className="asset-image-placeholder loading-shimmer" aria-hidden="true"/>}
    {mobileProps?<picture style={{position:'absolute',inset:0}}>
      <source media="(max-width: 700px)" srcSet={mobileProps.srcSet??mobileProps.src} sizes={sizes}/>
      {image}
    </picture>:image}
  </>;
}

// Reset loading/error state when a saved image is replaced without remounting its parent.
export function AssetImage(props: Parameters<typeof AssetImageContent>[0]) {
  return <AssetImageContent key={`${props.src}|${props.mobileSrc??''}`} {...props}/>;
}

import Image from "next/image";
import Link from "next/link";
import { brand, brandLogo } from "@/data/brand";

export function BrandLogo({
  variant = "wordmark",
  admin = false,
  eager = true,
}: {
  variant?: "wordmark" | "badge";
  admin?: boolean;
  eager?: boolean;
}) {
  const badge = variant === "badge";
  // The artwork is drawn in near-black; dark headers turn it white with CSS filters.
  const logo = <Image
    src={badge ? brandLogo.badge : brandLogo.src}
    alt={badge ? `${brand.name} emblem` : brand.name}
    width={badge ? 64 : brandLogo.width}
    height={badge ? 64 : brandLogo.height}
    unoptimized
    loading={eager ? "eager" : "lazy"}
    style={{ display: "block", width: "100%", height: "auto" }}
  />;
  return (
    <Link
      href="/"
      className={`wordmark brand-logo brand-logo--${variant}`}
      aria-label={`${brand.name} home`}
    >
      {logo}
      {admin && <small className="brand-logo-admin">ADMIN WORKSPACE</small>}
    </Link>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { AssetImage } from "@/components/shared/asset-image";
import { BrandLogo } from "@/components/shared/brand-logo";
import { AdminLoginForm } from "@/components/admin/login-form";
import { heroSlides } from "@/data/hero-slides";
import "./login.css";
import { brand } from "@/data/brand";
export default function AdminLogin() {
  return <main id="main-content" className="sky-original-login-page">
    <div className="sky-original-login-background"><AssetImage src={heroSlides[1].image} alt={heroSlides[1].imageAlt} eager sizes="100vw"/></div>
    <div className="sky-original-login-brand"><BrandLogo/><Link href="/">Back to store ↗</Link></div>
    <div className="sky-original-login-layout"><div className="sky-original-login-story"><p className="eyebrow">BEHIND EVERY GREAT GAME</p><h1>Your team.<br/>Your court.<br/>Your workspace.</h1><p>Everything you need to keep {brand.name} moving.</p><span>{brand.tagline.toUpperCase()}</span></div>
      <section className="sky-original-login-card" aria-labelledby="admin-sign-in"><span className="sky-original-login-tag">{brand.name.toUpperCase()} / ADMIN</span><h2 id="admin-sign-in">Welcome back.</h2><p>Sign in to manage your products, campaigns, and store.</p><Suspense fallback={<p role="status">Loading sign-in…</p>}><AdminLoginForm/></Suspense></section>
    </div>
  </main>;
}

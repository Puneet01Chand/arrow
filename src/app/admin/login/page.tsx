import Link from "next/link";
import { Suspense } from "react";
import { AssetImage } from "@/components/shared/asset-image";
import { AdminLoginForm } from "@/components/admin/login-form";
import { AdminMark } from "@/components/admin/admin-shell";
import { assets } from "@/data/assets";
import "./login.css";
import { brand } from "@/data/brand";
export default function AdminLogin() {
  return (
    <main id="main-content" className="nc-login">
      <div className="nc-login__photo">
        <AssetImage src={assets.aboutStory} alt="" eager sizes="(max-width: 900px) 100vw, 55vw" />
      </div>
      <div className="nc-login__side">
        <div className="nc-login__top">
          <span className="nc-login__brand">
            <AdminMark size={26} />
            {brand.name.toUpperCase()}
          </span>
          <Link className="nc-login__back" href="/">
            Back to the store
          </Link>
        </div>
        <section className="nc-login__card" aria-labelledby="admin-sign-in">
          <p className="nc-login__kicker">STORE ADMIN</p>
          <h1 id="admin-sign-in">Sign in</h1>
          <p className="nc-login__lede">Products, orders, coupons and the help pages for {brand.name}.</p>
          <Suspense fallback={<p role="status">Loading sign-in…</p>}>
            <AdminLoginForm />
          </Suspense>
        </section>
        <p className="nc-login__foot">{brand.tagline}</p>
      </div>
    </main>
  );
}

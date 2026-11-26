import Link from "next/link";
import { ChevronDown, ArrowUpRight } from "lucide-react";
import type { Product } from "@/types/product";
import { categories } from "@/data/categories";
import { getProductInformation } from "@/data/product-information";
import { brand } from "@/data/brand";

export function ProductInformation({ product, categoryName }: { product: Product; categoryName?: string }) {
  const information = getProductInformation(product);
  const specifications: [string, string][] = [
    ...(!information?.specifications.some(([label])=>label.toLowerCase()==='category') ? [["Category", categoryName ?? categories.find(category => category.id === product.category)?.name ?? product.category] as [string,string]] : []),
    ...(information?.specifications ?? []),

  ];
  return <section className="product-information" aria-labelledby="product-information-heading">
    <div className="product-information-heading"><p className="eyebrow">THE DETAILS</p><h2 id="product-information-heading">Get to know your gear.</h2></div>
    <div className="product-information-grid">
      <div className="product-story">
        <h3>Product description</h3>
        <p>{information?.description ?? product.description}</p>
        {!!information?.features.length && <><h3>Product information</h3><ul>{information.features.map((feature,index) => <li key={`${index}-${feature}`}>{feature}</li>)}</ul></>}
        <Link className="text-link" href="/contact">Have a question about this product?<ArrowUpRight size={16} /></Link>
      </div>
      <div className="product-information-panels">
        {!!information?.specifications.length && <details open className="product-information-panel">
          <summary>Specifications<ChevronDown size={18} aria-hidden="true" /></summary>
          <dl>{specifications.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </details>}
        <details className="product-information-panel">
          <summary>Returns & refunds<ChevronDown size={18} aria-hidden="true" /></summary>
          <div className="product-policy-copy"><p>Keep items securely packed in their original packaging. Shuttlecock tubes and grip packs with a broken seal cannot be returned.</p><p>For help with a return, contact our team and have your order reference ready.</p><Link href="/help/returns">Read the full returns policy<ArrowUpRight size={15} /></Link></div>
        </details>
        <details className="product-information-panel">
          <summary>Shipping & delivery<ChevronDown size={18} aria-hidden="true" /></summary>
          <div className="product-policy-copy"><p>{`Delivery is free on orders of ₹${brand.freeShippingFrom.toLocaleString("en-IN")} or more after discounts; a ₹${brand.deliveryCharge} charge applies below that.`}</p><p>Most orders arrive within 3–7 working days.</p><Link href="/help/shipping">Read the full shipping policy<ArrowUpRight size={15} /></Link></div>
        </details>
        <details className="product-information-panel">
          <summary>Privacy & support<ChevronDown size={18} aria-hidden="true" /></summary>
          <div className="product-policy-copy"><p>Find information about how customer details are handled, or speak to our team about your purchase.</p><Link href="/help/privacy">Privacy policy<ArrowUpRight size={15} /></Link><Link href="/contact">Contact customer care<ArrowUpRight size={15} /></Link></div>
        </details>
      </div>
    </div>
  </section>;
}

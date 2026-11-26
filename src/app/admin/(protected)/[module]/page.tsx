import { CustomerCareManager } from "@/components/admin/customer-care-manager";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { ProductsManager } from "@/components/admin/products-manager";
import { OrdersManager } from "@/components/admin/orders-manager";
import { CouponsManager } from "@/components/admin/coupons-manager";
import { BannerEditor } from "@/components/admin/banner-editor";
import { LocalSettings } from "@/components/admin/settings";
import { PlannedModule } from "@/components/admin/planned-module";
const modules = [
  "products",
  "orders",
  "coupons",
  "banners",
  "analytics",
  "settings",
  "customer-care",
  "categories",
  "inventory",
  "customers",
];
export function generateStaticParams() {
  return modules.map((module) => ({ module }));
}
export default async function AdminModule({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  switch (module) {
    case "products":
      return <ProductsManager />;
    case "orders":
      return <OrdersManager />;
    case "coupons":
      return <CouponsManager />;
    case "banners":
      return <BannerEditor />;
    case "analytics":
      redirect("/admin");
    case "customer-care":
      return <CustomerCareManager />;
    case "settings":
      return <LocalSettings />;
    case "categories":
      return <CategoriesManager />;
    case "inventory":
      redirect("/admin/products");
    case "customers":
      return <PlannedModule module={module} />;
    default:
      notFound();
  }
}

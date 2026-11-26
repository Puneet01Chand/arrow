import Link from "next/link";
import { AdminHeading } from "./admin-heading";
const descriptions = {
  categories:
    "Dedicated category management is planned. You can already assign the available categories in the product editor.",
  customers:
    "Customer management is planned. This phase deliberately collects no real customer information; all order customers are fictional.",
} as const;
export function PlannedModule({
  module,
}: {
  module: keyof typeof descriptions;
}) {
  return (
    <>
      <AdminHeading
        title={module.charAt(0).toUpperCase() + module.slice(1)}
        description="Planned workspace module"
      />
      <section className="admin-panel settings-panel">
        <h2>Next steps, in one place.</h2>
        <p>{descriptions[module]}</p>
        <Link
          className="button button-dark"
          href={module === "customers" ? "/admin/orders" : "/admin/products"}
        >
          {module === "customers" ? "Explore demo orders" : "Manage products"}
        </Link>
      </section>
    </>
  );
}

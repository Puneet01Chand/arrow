import { Container } from "@/components/shared/container";
import { ContentSkeleton } from "@/components/storefront/content-skeleton";
export default function ProductLoading() {
  return <main id="main-content" className="product-details-page"><Container><ContentSkeleton detail /></Container></main>;
}

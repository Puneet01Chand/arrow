import { Container } from "@/components/shared/container";
import { HeaderControls } from "./header-controls";
import { BrandLogo } from "@/components/shared/brand-logo";
import { DesktopNavigation } from "./desktop-navigation";
import { brand } from "@/data/brand";
const freeShipping = `₹${brand.freeShippingFrom.toLocaleString("en-IN")}`;
export function AnnouncementBar() {
  return (
    <div className="announcement delivery-announcement">
      <div className="delivery-ticker">
        <span className="sr-only">Enjoy free delivery on orders above {freeShipping}.</span>
        <div className="delivery-track" aria-hidden="true">
          {[0, 1].map((group) => (
            <div className="delivery-group" key={group}>
              {[0, 1, 2].map((item) => (
                <span key={item}>ENJOY FREE DELIVERY ON ORDERS ABOVE {freeShipping}. <b>•</b></span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export function Wordmark() {
  return <BrandLogo />;
}
export function SiteHeader() {
  return (
    <header className="site-header">
      <Container>
        <Wordmark />
        <DesktopNavigation />
        <HeaderControls />
      </Container>
    </header>
  );
}

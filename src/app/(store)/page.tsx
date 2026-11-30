import AerovateExperience from "@/frontend/AerovateExperience.jsx";

// The home page is the Aerovate 3D experience: one WebGL canvas and the
// scroll-driven sections in src/frontend. The rest of the store (products,
// categories, cart, checkout, help) are ordinary routes in this group.
export default function Home() {
  return <AerovateExperience />;
}

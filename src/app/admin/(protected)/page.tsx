import { Dashboard } from "@/components/admin/dashboard";
// Admin pages sit behind a per-request session check and load their data in the
// browser, so navigations into them block by design. Opt them out of instant-navigation
// validation (Next.js's documented step for session-reading routes).
export const instant = false;
export default function AdminPage() {
  return <Dashboard />;
}

import { Info } from "lucide-react";
export function AdminHeading({ title, description, action, note }: { title: string; description: string; action?: React.ReactNode; note?: string }) {
  return <><div className="dashboard-heading"><div><p className="admin-kicker">STORE MANAGEMENT</p><h1>{title}</h1><p>{description}</p></div>{action}</div><p className="admin-local-note"><Info size={14}/> {note ?? "Workspace data is saved in Firebase Realtime Database. Images are stored in ImageKit."}</p></>;
}

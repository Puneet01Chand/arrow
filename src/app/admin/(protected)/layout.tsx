import { AdminLoading } from "@/components/admin/admin-loading";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin-session";
async function ProtectedAdmin({ children }: { children: React.ReactNode }) {
  await connection();
  if (!validAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
  return <AdminShell>{children}</AdminShell>;
}
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="admin-auth-loading"><AdminLoading label="Opening your workspace"/></div>}><ProtectedAdmin>{children}</ProtectedAdmin></Suspense>;
}

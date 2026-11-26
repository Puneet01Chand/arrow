"use client";
import { usePathname } from "next/navigation";
import { AdminLoading, adminLoadingKind } from "@/components/admin/admin-loading";
export default function Loading() { return <AdminLoading kind={adminLoadingKind(usePathname())}/>; }

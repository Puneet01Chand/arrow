import { Suspense } from 'react';
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, validAdminSession } from '@/lib/admin-session';
import { BannerPreviewCanvas } from '@/components/admin/banner-preview-canvas';
import '../../(store)/storefront-theme.css';
export const metadata={title:'Banner preview',robots:{index:false,follow:false}};
async function ProtectedPreview(){await connection();if(!validAdminSession((await cookies()).get(ADMIN_COOKIE)?.value))redirect('/admin/login');return <BannerPreviewCanvas/>;}
export default function PreviewPage(){return <Suspense fallback={<p>Opening preview…</p>}><ProtectedPreview/></Suspense>;}

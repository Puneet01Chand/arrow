import { Suspense } from 'react';
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, validAdminSession } from '@/lib/admin-session';
import { ProductPreviewCanvas } from '@/components/admin/product-preview-canvas';
import '@/frontend/styles/globals.css';
import '../../(store)/court.css';
export const metadata={title:'Product preview',robots:{index:false,follow:false}};
async function ProtectedPreview(){await connection();if(!validAdminSession((await cookies()).get(ADMIN_COOKIE)?.value))redirect('/admin/login');return <ProductPreviewCanvas/>;}
export default function PreviewPage(){return <Suspense fallback={<p>Opening preview…</p>}><ProtectedPreview/></Suspense>;}

import { NextRequest, NextResponse } from "next/server";
import { adminOrderId } from "@/lib/admin-order-link";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin-session";
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (!validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value)) {
    const login=new URL('/admin/login',request.url);
    const order=request.nextUrl.pathname==='/admin/orders'?adminOrderId(request.nextUrl.searchParams.get('order')):null;
    if(order)login.searchParams.set('order',order);
    return NextResponse.redirect(login);
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/admin/:path*", "/product-preview"] };

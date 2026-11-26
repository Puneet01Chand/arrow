import { NextRequest, NextResponse } from "next/server";
import { getPublicCatalogue } from "@/lib/public-catalogue";
import { CatalogueError } from "@/lib/cloud-catalogue";
export async function GET(request: NextRequest) {
  // Reading request data keeps this endpoint request-time under Cache Components.
  void request.url;
  try {
    const products = (await getPublicCatalogue()).products;
    return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof CatalogueError ? error.message : "Products could not be loaded. Please try again." }, { status: error instanceof CatalogueError ? error.status : 502, headers: { "Cache-Control": "no-store" } });
  }
}

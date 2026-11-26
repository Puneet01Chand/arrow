import { NextRequest } from "next/server";
import { paymentRoute } from "@/lib/razorpay-route";
export async function POST(request:NextRequest) { return paymentRoute(request,"status"); }

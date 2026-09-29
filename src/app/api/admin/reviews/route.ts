import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";
import initialReviews from "@/data/reviews.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      console.warn("Could not fetch reviews from Supabase, serving initial local data:", error);
      return NextResponse.json(initialReviews);
    }
    return NextResponse.json(data);
  } catch (err) {
    console.warn("Supabase reviews connection exception, serving initial local data:", err);
    return NextResponse.json(initialReviews);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized. Please log in again." }, { status: 401 });
  }

  try {
    const updatedReviews = await req.json();
    if (!Array.isArray(updatedReviews)) {
      return NextResponse.json({ error: "Expected an array of reviews" }, { status: 400 });
    }

    const withOrder = updatedReviews.map((rev, i) => ({
      id: rev.id,
      name: rev.name,
      role: rev.role || "Client",
      rating: rev.rating || 5,
      text: rev.text,
      date: rev.date || "Recently",
      sort_order: i,
    }));

    await supabaseAdmin.from("reviews").delete().neq("id", "");
    const { error } = await supabaseAdmin.from("reviews").insert(withOrder);

    if (error) {
      console.error("Failed to save reviews to Supabase:", error);
      return NextResponse.json(
        {
          error: `Database write failed: ${error.message || "Check Supabase project status"}. If on Supabase free tier, check if project is paused in Supabase dashboard.`,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, reviews: withOrder });
  } catch (error: any) {
    console.error("Reviews POST error:", error);
    const isNetworkOrDns =
      error?.message?.includes("fetch failed") ||
      error?.code === "ENOTFOUND" ||
      error?.cause?.code === "ENOTFOUND";

    const msg = isNetworkOrDns
      ? "Database is unreachable: Your Supabase project appears to be paused in your Supabase dashboard, or environment variables are not set on Vercel."
      : (error?.message || "Failed to process request");

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch reviews:", error);
    return NextResponse.json([], { status: 500 });
  }
  return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      console.error("Failed to save reviews:", error);
      return NextResponse.json({ error: "Failed to write reviews" }, { status: 500 });
    }
    return NextResponse.json({ success: true, reviews: withOrder });
  } catch (error) {
    console.error("Reviews POST error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

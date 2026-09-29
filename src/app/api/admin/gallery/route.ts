import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";
import initialGallery from "@/data/gallery.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("gallery")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      console.warn("Could not fetch gallery from Supabase, serving initial local data:", error);
      return NextResponse.json(initialGallery);
    }
    return NextResponse.json(data);
  } catch (err) {
    console.warn("Supabase gallery connection exception, serving initial local data:", err);
    return NextResponse.json(initialGallery);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized. Please log in again." }, { status: 401 });
  }

  try {
    const updatedGallery = await req.json();
    if (!Array.isArray(updatedGallery)) {
      return NextResponse.json({ error: "Expected an array of gallery items" }, { status: 400 });
    }

    const withOrder = updatedGallery.map((item, i) => ({
      id: item.id,
      title: item.title || "Salon Highlight",
      category: item.category || "Ambiance",
      image: item.image,
      type: item.type || "image",
      show_on_home: item.show_on_home !== false,
      sort_order: i,
    }));

    await supabaseAdmin.from("gallery").delete().neq("id", "");
    const { error } = await supabaseAdmin.from("gallery").insert(withOrder);

    if (error) {
      console.error("Failed to save gallery to Supabase:", error);
      return NextResponse.json(
        {
          error: `Database write failed: ${error.message || "Check Supabase project status"}. If on Supabase free tier, check if project is paused in Supabase dashboard.`,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, gallery: withOrder });
  } catch (error: any) {
    console.error("Gallery POST error:", error);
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

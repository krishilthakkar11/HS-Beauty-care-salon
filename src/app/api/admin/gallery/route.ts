import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabase
    .from("gallery")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch gallery:", error);
    return NextResponse.json([], { status: 500 });
  }
  return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      console.error("Failed to save gallery:", error);
      return NextResponse.json({ error: "Failed to write gallery" }, { status: 500 });
    }
    return NextResponse.json({ success: true, gallery: withOrder });
  } catch (error) {
    console.error("Gallery POST error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

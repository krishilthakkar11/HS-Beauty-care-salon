import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch services:", error);
    return NextResponse.json([], { status: 500 });
  }
  return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const updatedServices = await req.json();
    if (!Array.isArray(updatedServices)) {
      return NextResponse.json({ error: "Expected an array of services" }, { status: 400 });
    }

    // Add sort_order based on array position
    const withOrder = updatedServices.map((s, i) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      price: s.price || "",
      duration: s.duration || "",
      description: s.description || "",
      show_on_home: s.show_on_home !== false,
      sort_order: i,
    }));

    // Delete all existing, then insert new
    await supabaseAdmin.from("services").delete().neq("id", "");
    const { error } = await supabaseAdmin.from("services").insert(withOrder);

    if (error) {
      console.error("Failed to save services:", error);
      return NextResponse.json({ error: "Failed to write services" }, { status: 500 });
    }
    return NextResponse.json({ success: true, services: withOrder });
  } catch (error) {
    console.error("Services POST error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

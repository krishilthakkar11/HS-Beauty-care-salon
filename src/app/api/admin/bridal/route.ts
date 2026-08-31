import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabase
    .from("bridal_packages")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch bridal packages:", error);
    return NextResponse.json([], { status: 500 });
  }
  return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const updatedPackages = await req.json();
    if (!Array.isArray(updatedPackages)) {
      return NextResponse.json({ error: "Expected an array of bridal packages" }, { status: 400 });
    }

    const withOrder = updatedPackages.map((pkg, i) => ({
      id: pkg.id,
      title: pkg.title,
      subtitle: pkg.subtitle || "",
      badge: pkg.badge || "",
      price: pkg.price || "",
      features: pkg.features || [],
      sort_order: i,
    }));

    await supabaseAdmin.from("bridal_packages").delete().neq("id", "");
    const { error } = await supabaseAdmin.from("bridal_packages").insert(withOrder);

    if (error) {
      console.error("Failed to save bridal packages:", error);
      return NextResponse.json({ error: "Failed to write packages" }, { status: 500 });
    }
    return NextResponse.json({ success: true, packages: withOrder });
  } catch (error) {
    console.error("Bridal POST error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";
import initialBridal from "@/data/bridal.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("bridal_packages")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      console.warn("Could not fetch bridal packages from Supabase, serving initial local data:", error);
      return NextResponse.json(initialBridal);
    }
    return NextResponse.json(data);
  } catch (err) {
    console.warn("Supabase bridal connection exception, serving initial local data:", err);
    return NextResponse.json(initialBridal);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized. Please log in again." }, { status: 401 });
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
      console.error("Failed to save bridal packages to Supabase:", error);
      return NextResponse.json(
        {
          error: `Database write failed: ${error.message || "Check Supabase project status"}. If on Supabase free tier, check if project is paused in Supabase dashboard.`,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, packages: withOrder });
  } catch (error: any) {
    console.error("Bridal POST error:", error);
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

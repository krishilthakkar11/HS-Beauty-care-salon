import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";
import initialServices from "@/data/services.json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      console.warn("Could not fetch services from Supabase, serving initial local data:", error);
      return NextResponse.json(initialServices);
    }
    return NextResponse.json(data);
  } catch (err) {
    console.warn("Supabase services connection exception, serving initial local data:", err);
    return NextResponse.json(initialServices);
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized. Please log in again." }, { status: 401 });
  }

  try {
    const updatedServices = await req.json();
    if (!Array.isArray(updatedServices)) {
      return NextResponse.json({ error: "Expected an array of services" }, { status: 400 });
    }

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

    await supabaseAdmin.from("services").delete().neq("id", "");
    const { error } = await supabaseAdmin.from("services").insert(withOrder);

    if (error) {
      console.error("Failed to save services to Supabase:", error);
      return NextResponse.json(
        {
          error: `Database write failed: ${error.message || "Check Supabase project status"}. If on Supabase free tier, check if project is paused in Supabase dashboard.`,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, services: withOrder });
  } catch (error: any) {
    console.error("Services POST error:", error);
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

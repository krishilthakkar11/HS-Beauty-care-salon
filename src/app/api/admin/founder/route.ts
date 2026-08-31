import { NextRequest, NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { verifyAdminToken } from "@/lib/authHelper";

export const dynamic = "force-dynamic";

export async function GET() {
  // Fetch founder and settings as separate rows
  const [founderRes, settingsRes] = await Promise.all([
    supabase.from("founder").select("*").eq("id", "founder").single(),
    supabase.from("settings").select("*").eq("id", "settings").single(),
  ]);

  const founder = founderRes.data || {};
  const settings = settingsRes.data || {};

  // Map DB column names back to camelCase for frontend compatibility
  const founderMapped = {
    name: founder.name || "",
    title: founder.title || "",
    kicker: founder.kicker || "",
    image: founder.image || "",
    quote: founder.quote || "",
    bioParagraph1: founder.bio_paragraph1 || "",
    bioParagraph2: founder.bio_paragraph2 || "",
    stats: founder.stats || [],
  };

  const settingsMapped = {
    brandName: settings.brand_name || "HS Beauty Care",
    tagline: settings.tagline || "",
    phone: settings.phone || "",
    whatsapp: settings.whatsapp || "",
    email: settings.email || "",
    address: settings.address || "",
    timings: settings.timings || "",
    instagram: settings.instagram || "",
  };

  return NextResponse.json({ founder: founderMapped, settings: settingsMapped });
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { founder, settings } = await req.json();

    if (founder) {
      const founderRow = {
        id: "founder",
        name: founder.name || "",
        title: founder.title || "",
        kicker: founder.kicker || "",
        image: founder.image || "",
        quote: founder.quote || "",
        bio_paragraph1: founder.bioParagraph1 || "",
        bio_paragraph2: founder.bioParagraph2 || "",
        stats: founder.stats || [],
      };
      const { error } = await supabaseAdmin
        .from("founder")
        .upsert(founderRow, { onConflict: "id" });
      if (error) console.error("Failed to save founder:", error);
    }

    if (settings) {
      const settingsRow = {
        id: "settings",
        brand_name: settings.brandName || "HS Beauty Care",
        tagline: settings.tagline || "",
        phone: settings.phone || "",
        whatsapp: settings.whatsapp || "",
        email: settings.email || "",
        address: settings.address || "",
        timings: settings.timings || "",
        instagram: settings.instagram || "",
      };
      const { error } = await supabaseAdmin
        .from("settings")
        .upsert(settingsRow, { onConflict: "id" });
      if (error) console.error("Failed to save settings:", error);
    }

    return NextResponse.json({ success: true, founder, settings });
  } catch (error) {
    console.error("Founder POST error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

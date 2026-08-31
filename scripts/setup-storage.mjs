// Run this once to create the Supabase Storage bucket for uploads
// Usage: node scripts/setup-storage.mjs

const SUPABASE_URL = "https://odfcknsscmlnfswpwmse.supabase.co";
const SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kZmNrbnNzY21sbmZzd3B3bXNlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4ODE1ODI2OCwiZXhwIjoyMTAzNzM0MjY4fQ.PeRs8s0buoqi_TI3gnyDiOgj8QeRjyv2DcbkHnKWVzc";

async function createBucket() {
  console.log("Creating 'uploads' storage bucket...");
  
  const res = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      apikey: SERVICE_ROLE_KEY,
    },
    body: JSON.stringify({
      id: "uploads",
      name: "uploads",
      public: true,
      file_size_limit: 52428800, // 50MB
      allowed_mime_types: [
        "image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/svg+xml",
        "video/mp4", "video/webm", "video/ogg", "video/quicktime"
      ],
    }),
  });

  const data = await res.json();
  
  if (res.ok) {
    console.log("✅ Storage bucket 'uploads' created successfully!");
  } else if (data.message?.includes("already exists")) {
    console.log("ℹ️  Storage bucket 'uploads' already exists.");
  } else {
    console.error("❌ Failed to create bucket:", data);
  }
}

createBucket();

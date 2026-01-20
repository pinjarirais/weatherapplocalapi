import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

export default async function handler(req, res) {
  try {
    const city = (req.query.city || "").toString().trim();

    if (!city) return res.status(400).json({ error: "city query parameter is required" });

    const { data, error } = await supabaseAdmin
      .from("weather_logs")
      .select("*")
      .ilike("city_name", city)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) return res.status(500).json({ error: error.message });

    return res.status(200).json({ success: true, history: data || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}

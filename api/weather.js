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

    if (!process.env.OPENWEATHER_API_KEY) {
      return res.status(500).json({ error: "OPENWEATHER_API_KEY not configured" });
    }

    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      city
    )},IN&units=metric&appid=${process.env.OPENWEATHER_API_KEY}`;

    const apiRes = await fetch(weatherUrl);
    const apiData = await apiRes.json();

    if (!apiRes.ok) {
      return res.status(apiRes.status).json({
        error: apiData?.message || "Failed to fetch weather",
      });
    }

    const payload = {
      city_name: apiData?.name || city,
      country: apiData?.sys?.country || "IN",
      description: apiData?.weather?.[0]?.description || "",
      temperature: apiData?.main?.temp ?? null,
      humidity: apiData?.main?.humidity ?? null,
      timezone: apiData?.timezone ?? null,
    };

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("weather_logs")
      .insert(payload)
      .select()
      .single();

    if (insertError) {
      return res.status(500).json({
        error: "DB insert failed",
        details: insertError.message,
      });
    }

    return res.status(200).json({
      success: true,
      weather: inserted,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}

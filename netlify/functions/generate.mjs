export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const admin = process.env.ADMIN_TOKEN;\n  if (!admin || req.headers.get("x-admin-token") !== admin) return Response.json({ error: "Unauthorized: enter the dashboard token configured in Netlify." }, { status: 401 });\n  const { idea, siteUrl } = await req.json();
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!key) return Response.json({ error: "Missing GEMINI_API_KEY. Gemini API has a free usage tier; add your key in Netlify environment variables." }, { status: 503 });
  const prompt = "You are the marketing strategist and copywriter for THE FORGIVEN, bold Christian streetwear. Brand voice: redemption, Biblical truth, unapologetic faith, more than clothing—a message and a purpose. Drive relevant visitors to " + siteUrl + ". Avoid fake claims, engagement bait, and generic copy. Create 5 distinct social posts including campaign hook, platform/channel, copy, hashtags, call to action, and suggested creative concept. Return valid JSON only as {\"posts\":[{\"title\":\"...\",\"channel\":\"...\",\"copy\":\"...\",\"tags\":\"...\",\"creative\":\"...\"}]}. Campaign idea: " + idea;
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.8 } })
    });
    const d = await r.json();
    if (!r.ok) return Response.json({ error: d.error?.message || "Gemini API error" }, { status: r.status });
    const text = d.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    return Response.json(JSON.parse(text));
  } catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
};

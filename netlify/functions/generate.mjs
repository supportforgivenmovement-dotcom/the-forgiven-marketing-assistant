export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const admin = process.env.ADMIN_TOKEN;
  if (!admin || req.headers.get("x-admin-token") !== admin) return Response.json({ error: "Unauthorized: enter the dashboard token configured in Netlify." }, { status: 401 });
  const { idea, siteUrl, platforms } = await req.json();
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!key) return Response.json({ error: "Missing GEMINI_API_KEY. Add it in Netlify environment variables." }, { status: 503 });
  const prompt = "You are THE FORGIVEN's creative director, filmmaker, Christian streetwear campaign strategist and copywriter. Brand: bold Christian streetwear, redemption, Biblical truth, unapologetic faith, MORE THAN CLOTHING. A MESSAGE. A PURPOSE. Drive interested people to " + siteUrl + ". Make this campaign wholly original: do not reuse stock concepts, prior campaign templates, or generic scenes. Create 4 distinct social campaign drafts, each with title, channel, publish-ready copy, relevant hashtags, creative (a detailed image/video generation prompt specifying original cinematic visuals, lighting, composition, apparel details and brand-safe typography), voiceover (a complete, natural spoken narration of whatever length the campaign brief calls for; do not impose any word count, duration, or short-form limit. Preserve the full message and allow long-form voiceovers when requested), and scenes (create as many timed scenes as needed to cover the entire voiceover from beginning to end; no fixed scene count or total duration, each scene describes a visually distinct shot and on-screen text, vertical 9:16 first, original visual continuity. Match scene timing to the narration, never cut or shorten narration to fit a preset video length). No fake product claims or engagement bait. Make the posts suitable for these selected destinations: " + JSON.stringify(platforms || []) + ". Return valid JSON only as {\"posts\":[{\"title\":\"...\",\"channel\":\"...\",\"copy\":\"...\",\"tags\":\"...\",\"creative\":\"...\",\"voiceover\":\"...\",\"scenes\":\"...\"}]}. Campaign brief: " + idea;
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.95 } })
    });
    const d = await r.json();
    if (!r.ok) return Response.json({ error: d.error?.message || "Gemini API error" }, { status: r.status });
    const output = d.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    return Response.json(JSON.parse(output));
  } catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
};

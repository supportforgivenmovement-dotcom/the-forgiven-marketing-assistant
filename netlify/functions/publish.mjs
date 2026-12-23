export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const admin = process.env.ADMIN_TOKEN;\n  if (!admin || req.headers.get("x-admin-token") !== admin) return Response.json({ error: "Unauthorized: enter the dashboard token configured in Netlify." }, { status: 401 });\n  const { title, copy, tags, platforms, queue, approved } = await req.json();
  if (approved !== true) return Response.json({ error: "Approve this draft in the dashboard before publishing." }, { status: 400 });
  const key = process.env.UPLOAD_POST_API_KEY;
  const user = process.env.UPLOAD_POST_PROFILE;
  if (!key || !user) return Response.json({ error: "Add UPLOAD_POST_API_KEY and UPLOAD_POST_PROFILE in Netlify environment variables." }, { status: 503 });
  if (!Array.isArray(platforms) || platforms.length === 0) return Response.json({ error: "Choose at least one platform." }, { status: 400 });
  const text = [copy, tags, "Shop: https://www.forgivenmovement.com"].filter(Boolean).join("\n\n");
  const payload = { user, platform: platforms, title: text, link_url: "https://www.forgivenmovement.com", async_upload: true };
  if (queue) payload.add_to_queue = true;
  try {
    const r = await fetch("https://api.upload-post.com/api/upload_text", { method: "POST", headers: { Authorization: "Apikey " + key, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify(payload) });
    const d = await r.json();
    return Response.json(d, { status: r.status });
  } catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
};

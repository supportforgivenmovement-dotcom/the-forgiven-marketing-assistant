export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const admin = process.env.ADMIN_TOKEN;
  if (!admin || req.headers.get("x-admin-token") !== admin) return Response.json({ error: "Unauthorized: enter the dashboard token configured in Netlify." }, { status: 401 });
  const form = await req.formData();
  const approved = form.get("approved") === "true";
  if (!approved) return Response.json({ error: "Approve this draft in the dashboard before publishing." }, { status: 400 });
  const key = process.env.UPLOAD_POST_API_KEY;
  const user = process.env.UPLOAD_POST_PROFILE;
  if (!key || !user) return Response.json({ error: "Add UPLOAD_POST_API_KEY and UPLOAD_POST_PROFILE in Netlify environment variables." }, { status: 503 });
  const platforms = JSON.parse(form.get("platforms") || "[]").filter(p => ["facebook","instagram","tiktok"].includes(p));
  if (!platforms.length) return Response.json({ error: "Choose Facebook Page, Instagram, and/or TikTok." }, { status: 400 });
  const media = form.get("media");
  if (!media || typeof media === "string" || !media.size) return Response.json({ error: "Attach an image or video file. Visual publishing requires media." }, { status: 400 });
  const caption = [form.get("copy"),form.get("tags"),"Shop: https://www.forgivenmovement.com"].filter(Boolean).join("\n\n");
  const video = media.type.startsWith("video/");
  const endpoint = video ? "https://api.upload-post.com/api/upload" : "https://api.upload-post.com/api/upload_photos";
  const out = new FormData();
  out.append("user", user);
  platforms.forEach(p => out.append("platform[]", p));
  out.append("title", caption);
  if (form.get("queue") === "true") out.append("add_to_queue", "true");
  if (video) out.append("video", media, media.name || "campaign-video.mp4");
  else out.append("photos[]", media, media.name || "campaign-image.jpg");
  try {
    const r = await fetch(endpoint, { method: "POST", headers: { Authorization: "Apikey " + key }, body: out });
    const d = await r.json();
    return Response.json(d, { status: r.status });
  } catch (e) { return Response.json({ error: e.message }, { status: 502 }); }
};

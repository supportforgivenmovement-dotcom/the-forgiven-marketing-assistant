import { getPool, authorized } from "./lib/db.mjs";
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!authorized(req)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const form = await req.formData();
  if (form.get("approved") !== "true") return Response.json({ error: "Approve this draft before publishing." }, { status: 400 });
  const key = process.env.UPLOAD_POST_API_KEY;
  const user = process.env.UPLOAD_POST_PROFILE;
  if (!key || !user) return Response.json({ error: "Add UPLOAD_POST_API_KEY and UPLOAD_POST_PROFILE in Netlify environment variables." }, { status: 503 });
  const platforms = JSON.parse(form.get("platforms") || "[]").filter(p => ["facebook","instagram","tiktok"].includes(p));
  if (!platforms.length) return Response.json({ error: "Choose Facebook Page, Instagram, and/or TikTok." }, { status: 400 });
  const media = form.get("media");
  if (!media || typeof media === "string" || !media.size) return Response.json({ error: "Attach an image or rendered video file." }, { status: 400 });
  const contentId = form.get("contentId");
  if (!contentId) return Response.json({ error: "Missing archived content ID. Reload the archive and try again." }, { status: 400 });
  const db = getPool();
  const check = await db.query("SELECT id FROM content_archive WHERE id=$1 AND status='approved'", [contentId]);
  if (!check.rowCount) return Response.json({ error: "This archived lesson must be approved before publishing." }, { status: 400 });
  const caption = [form.get("copy"),form.get("tags"),"THE FORGIVEN • " + "https://www.forgivenmovement.com"].filter(Boolean).join("\n\n");
  const video = media.type.startsWith("video/");
  const endpoint = video ? "https://api.upload-post.com/api/upload" : "https://api.upload-post.com/api/upload_photos";
  const out = new FormData();
  out.append("user", user);
  platforms.forEach(p => out.append("platform[]", p));
  out.append("title", caption);
  if (form.get("queue") === "true") out.append("add_to_queue", "true");
  if (video) out.append("video", media, media.name || "forgiven-teaching.mp4");
  else out.append("photos[]", media, media.name || "forgiven-teaching.jpg");
  const results=[];
  for (const platform of platforms) {
    const event = await db.query("INSERT INTO publish_events(content_id,platform,status) VALUES($1,$2,'pending') RETURNING id",[contentId,platform]);
    try {
      const platformForm = new FormData();
      for (const [name,value] of out.entries()) {
        if (name === "platform[]") continue;
        platformForm.append(name,value);
      }
      platformForm.append("platform[]",platform);
      const response=await fetch(endpoint,{method:"POST",headers:{Authorization:"Apikey "+key},body:platformForm});
      const data=await response.json();
      const status=response.ok?"published":"failed";
      await db.query("UPDATE publish_events SET status=$2,published_at=CASE WHEN $2='published' THEN now() ELSE NULL END,response=$3::jsonb,error_message=$4 WHERE id=$1",[event.rows[0].id,status,JSON.stringify(data),response.ok?null:(data.error||"Upload-Post error")]);
      results.push({platform,status,data});
    } catch(e) {
      await db.query("UPDATE publish_events SET status='failed',error_message=$2 WHERE id=$1",[event.rows[0].id,e.message]);
      results.push({platform,status:"failed",error:e.message});
    }
  }
  const allOk=results.every(x=>x.status==="published");
  if(allOk) await db.query("UPDATE content_archive SET status=$2,updated_at=now() WHERE id=$1",[contentId,form.get("queue")==="true"?"scheduled":"published"]);
  return Response.json({contentId,results},{status:allOk?200:502});
};

import { getPool, authorized } from "./lib/db.mjs";
export default async (req) => {
  if(req.method!=="POST") return new Response("Method not allowed",{status:405});
  if(!authorized(req)) return Response.json({error:"Unauthorized."},{status:401});
  const {idea="",siteUrl="https://www.forgivenmovement.com",platforms=[]}=await req.json();
  const key=process.env.GEMINI_API_KEY;
  const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";
  if(!key) return Response.json({error:"Missing GEMINI_API_KEY in Netlify."},{status:503});
  let db;
  try {
    db=getPool();
    const prior=await db.query("SELECT title,topic,scripture_reference,teaching_angle FROM content_archive WHERE created_at > now()-interval '180 days' ORDER BY created_at DESC LIMIT 250");
    const history=prior.rows.map(x=>({title:x.title,topic:x.topic,scripture:x.scripture_reference,angle:x.teaching_angle}));
    const batch=await db.query("INSERT INTO generation_batches(requested_count,model,brief,status) VALUES(6,$1,$2,'running') RETURNING id",[model,idea]);
    const prompt=`You are the Bible teaching editor for THE FORGIVEN. Generate exactly SIX genuinely distinct, original daily Bible teaching concepts for a broad Christian audience. Do NOT make clothing advertisements. Use different teaching approaches: for example contextual Scripture explanation, practical discipleship, a challenging question, a narrative Bible account, a commonly misunderstood passage, and encouragement/hope. Vary the approaches rather than mechanically following these examples.
For EACH idea return fields: title, category, scripture_reference, scripture_translation (KJV unless there is a strong reason otherwise), scripture_text (quote accurately; if uncertain leave blank rather than fabricate), biblical_context, topic, teaching_angle, lesson (substantive clear teaching), practical_application, discussion_question, caption, hashtags (array), creative_prompt (detailed original cinematic visual concept), voiceover (complete natural narration with no word-count, duration, or short-form limit), scenes (array of visually distinct scene objects with visual, on_screen_text, narration_segment; include as many as needed to cover the entire voiceover, no fixed scene count or duration).
Keep Scripture quotation separate from commentary. Never invent Bible verses, references, quotations, or doctrinal claims. Explain context and avoid taking verses out of context. Do not repeat or closely resemble these recent archive entries: ${JSON.stringify(history)}. Check both topic and teaching angle; use different passages and angles. The user brief is: ${idea}
Platforms requested: ${JSON.stringify(platforms)}.
Return valid JSON only: {"ideas":[{...six objects...}]}.`;
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent?key="+encodeURIComponent(key),{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.9}})
    });
    const payload=await response.json();
    if(!response.ok) throw new Error(payload.error?.message||"Gemini API error");
    const raw=payload.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
    const parsed=JSON.parse(raw);
    if(!Array.isArray(parsed.ideas)||parsed.ideas.length!==6) throw new Error("Gemini did not return exactly six ideas. Please generate again.");
    const saved=[];
    for(const ideaRow of parsed.ideas){
      const topic=String(ideaRow.topic||ideaRow.title||"Bible teaching");
      const title=String(ideaRow.title||"Untitled lesson");
      const fingerprint=(await (await import("node:crypto")).createHash("sha256").update([title,topic,ideaRow.scripture_reference||"",ideaRow.teaching_angle||""].join("|").toLowerCase()).digest("hex"));
      const duplicate=await db.query("SELECT id FROM content_archive WHERE content_fingerprint=$1 LIMIT 1",[fingerprint]);
      if(duplicate.rowCount) continue;
      const inserted=await db.query(`INSERT INTO content_archive
(batch_id,category,scripture_reference,scripture_translation,scripture_text,biblical_context,topic,teaching_angle,title,lesson,practical_application,discussion_question,caption,hashtags,creative_prompt,voiceover,scenes,platforms,status,content_fingerprint)
VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,'draft',$19) RETURNING *`,
[batch.rows[0].id,ideaRow.category||"scripture_teaching",ideaRow.scripture_reference||null,ideaRow.scripture_translation||"KJV",ideaRow.scripture_text||null,ideaRow.biblical_context||null,topic,ideaRow.teaching_angle||null,title,ideaRow.lesson||null,ideaRow.practical_application||null,ideaRow.discussion_question||null,ideaRow.caption||"",Array.isArray(ideaRow.hashtags)?ideaRow.hashtags:[],ideaRow.creative_prompt||"",ideaRow.voiceover||"",JSON.stringify(Array.isArray(ideaRow.scenes)?ideaRow.scenes:[]),platforms,fingerprint]);
      saved.push(inserted.rows[0]);
    }
    await db.query("UPDATE generation_batches SET status='completed' WHERE id=$1",[batch.rows[0].id]);
    return Response.json({posts:saved.map(row=>({id:row.id,archiveId:row.id,channel:"Bible Teaching • "+row.scripture_reference,title:row.title,copy:row.lesson+"\n\nApplication: "+row.practical_application+"\n\nQuestion: "+row.discussion_question,status:"Draft",tags:(row.hashtags||[]).join(" "),creative:row.creative_prompt,voiceover:row.voiceover,scenes:JSON.stringify(row.scenes,null,2),scripture:row.scripture_text,reference:row.scripture_reference,context:row.biblical_context,caption:row.caption,topic:row.topic}))});
  } catch(e) {
    if(db) await db.query("UPDATE generation_batches SET status='failed' WHERE status='running' AND brief=$1",[idea]).catch(()=>{});
    return Response.json({error:e.message},{status:500});
  }
};

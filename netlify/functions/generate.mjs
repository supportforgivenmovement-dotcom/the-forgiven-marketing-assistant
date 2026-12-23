import { createHash } from "node:crypto";
import { getDb, requireAdmin, unauthorized } from "./db.mjs";
const clean=v=>String(v||"").trim();
const fingerprint=p=>createHash("sha256").update([p.title,p.scripture_reference,p.teaching].map(x=>clean(x).toLowerCase().replace(/\s+/g," ")).join("|")).digest("hex");
export default async (req)=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 if(!requireAdmin(req))return unauthorized();
 const key=process.env.GEMINI_API_KEY,model=process.env.GEMINI_MODEL||"gemini-2.5-flash";
 if(!key)return Response.json({error:"Missing GEMINI_API_KEY in Netlify environment variables."},{status:503});
 let sql;try{sql=getDb();}catch(e){return Response.json({error:e.message},{status:503});}
 try{
  const {brief,siteUrl}=await req.json();
  const prior=await sql.query("SELECT title, scripture_reference, topic_tags, concept_type FROM content_ideas WHERE status <> 'rejected' ORDER BY created_at DESC LIMIT 180");
  const archive=prior.map(x=>({title:x.title,scripture:x.scripture_reference,tags:x.topic_tags,type:x.concept_type}));
  const prompt="You are the Bible teaching editor for THE FORGIVEN. Create exactly SIX genuinely different, original Bible teaching concepts for a broad audience, not six variations of one theme. Rotate these six approaches exactly once each: (1) explain a passage in context, (2) practical real-life application, (3) a challenging question that confronts a common belief, (4) a compelling Bible narrative and its lesson, (5) an overlooked or often-misunderstood biblical lesson, (6) a message of hope and encouragement. Use KJV wording for any direct Scripture quotation. Distinguish exact Scripture quotation from commentary. Never invent a verse, attribute a paraphrase as a quotation, or detach a verse from its context. Explain author/audience/context where relevant. Each item must include title, concept_type, scripture_reference, scripture_text (short exact KJV excerpt), biblical_context, teaching, practical_application, discussion_question, caption, hashtags (array), visual_concept (original detailed cinematic visual prompt, no stock imagery), voiceover_script (complete natural narration; NO fixed word count, runtime, or length restriction), scene_plan (array with as many scenes as the narration needs; each object has scene, visual, on_screen_text; do not shorten the voiceover to fit scenes), and topic_tags (array). Make the six visual concepts distinct. Never make product sales the focus. If relevant, gently connect the brand message without forcing a sales pitch. Site: "+(siteUrl||"https://www.forgivenmovement.com")+". User direction: "+(brief||"Daily Bible teaching for a broad audience.")+". Previously archived concepts (avoid same passage/topic/title/angle; if overlap seems likely, choose a different passage and teaching angle): "+JSON.stringify(archive)+". Return valid JSON only: {\"ideas\":[{...six objects...}]}.";
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.9}})});
  const data=await r.json();if(!r.ok)return Response.json({error:data.error?.message||"Gemini API error"},{status:r.status});
  const raw=data.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("")||"";const parsed=JSON.parse(raw);if(!Array.isArray(parsed.ideas)||parsed.ideas.length!==6)throw new Error("Gemini did not return exactly six ideas. Try again.");
  const batch=await sql.query("INSERT INTO content_generations (prompt_version,model_name,requested_count,metadata) VALUES ($1,$2,6,$3::jsonb) RETURNING id",["bible-editorial-v1",model,JSON.stringify({brief:brief||"",source:"dashboard"})]);
  const generationId=batch[0].id;let saved=0,duplicates=0;
  for(const p of parsed.ideas){
   const fp=fingerprint(p);
   const result=await sql.query("INSERT INTO content_ideas (generation_id,title,concept_type,scripture_reference,scripture_text,biblical_context,teaching,practical_application,discussion_question,caption,hashtags,visual_concept,voiceover_script,scene_plan,topic_tags,exact_fingerprint,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,$16,$17::jsonb) ON CONFLICT (exact_fingerprint) DO NOTHING RETURNING id",
   [generationId,clean(p.title),clean(p.concept_type)||"teaching",clean(p.scripture_reference),p.scripture_text||null,p.biblical_context||null,clean(p.teaching),p.practical_application||null,p.discussion_question||null,p.caption||null,Array.isArray(p.hashtags)?p.hashtags:[],p.visual_concept||null,p.voiceover_script||null,JSON.stringify(Array.isArray(p.scene_plan)?p.scene_plan:[]),Array.isArray(p.topic_tags)?p.topic_tags:[],fp,JSON.stringify({promptVersion:"bible-editorial-v1"})]);
   if(result.length){saved++;await sql.query("INSERT INTO content_generation_events (idea_id,event_type,details) VALUES ($1,'generated',$2::jsonb)",[result[0].id,JSON.stringify({generationId})]);}else duplicates++;
  }
  return Response.json({saved,duplicates,requested:6,generationId});
 }catch(e){return Response.json({error:e.message||"Generation failed"},{status:502});}
};

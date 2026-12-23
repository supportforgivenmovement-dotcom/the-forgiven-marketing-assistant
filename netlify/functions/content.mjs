import { getDb, requireAdmin, unauthorized } from "./db.mjs";
export default async(req)=>{
 if(!["GET","PATCH"].includes(req.method))return new Response("Method not allowed",{status:405});
 if(!requireAdmin(req))return unauthorized();
 let sql;try{sql=getDb();}catch(e){return Response.json({error:e.message},{status:503});}
 try{
  if(req.method==="GET"){const ideas=await sql.query("SELECT id,title,concept_type,scripture_reference,scripture_text,biblical_context,teaching,practical_application,discussion_question,caption,hashtags,visual_concept,voiceover_script,scene_plan,topic_tags,status,rejection_reason,created_at,updated_at FROM content_ideas ORDER BY created_at DESC LIMIT 250");return Response.json({ideas});}
  const {id,status,rejection_reason}=await req.json();if(!id||!["draft","approved","rejected","scheduled","published","archived"].includes(status))return Response.json({error:"A valid idea id and status are required."},{status:400});
  const rows=await sql.query("UPDATE content_ideas SET status=$1,rejection_reason=$2,updated_at=now() WHERE id=$3 RETURNING id,status",[status,rejection_reason||null,id]);if(!rows.length)return Response.json({error:"Teaching not found."},{status:404});
  const event=status==="approved"?"approved":status==="rejected"?"rejected":status==="archived"?"archived":"edited";
  await sql.query("INSERT INTO content_generation_events (idea_id,event_type,details) VALUES ($1,$2,$3::jsonb)",[id,event,JSON.stringify({status})]);
  return Response.json({idea:rows[0]});
 }catch(e){return Response.json({error:e.message},{status:500});}
};

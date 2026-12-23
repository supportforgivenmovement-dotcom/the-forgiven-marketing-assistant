import { getDb, requireAdmin, unauthorized } from "./db.mjs";
export default async(req)=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 if(!requireAdmin(req))return unauthorized();
 let sql;try{sql=getDb();}catch(e){return Response.json({error:e.message},{status:503});}
 try{
  const {ideaId,platform}=await req.json();
  if(!ideaId||platform!=="facebook_profile_manual")return Response.json({error:"Direct publishing is not enabled yet. This endpoint intentionally has no Upload-Post dependency. Meta/TikTok native credentials, app permissions, and public media hosting must be configured before automated publishing can be activated."},{status:501});
  const rows=await sql.query("SELECT id,status FROM content_ideas WHERE id=$1 AND status='approved'",[ideaId]);if(!rows.length)return Response.json({error:"Teaching not found or not approved yet."},{status:404});
  const pub=await sql.query("INSERT INTO content_publications (idea_id,platform,status,metadata) VALUES ($1,$2,'manual_share',$3::jsonb) RETURNING id,status",[ideaId,platform,JSON.stringify({instructions:"Caption copied to clipboard; user must attach media and publish manually."})]);
  await sql.query("INSERT INTO content_generation_events (idea_id,event_type,details) VALUES ($1,'edited',$2::jsonb)",[ideaId,JSON.stringify({platform,status:"manual_share"})]);
  return Response.json({publication:pub[0],message:"Manual share recorded. No post was sent automatically."});
 }catch(e){return Response.json({error:e.message},{status:500});}
};

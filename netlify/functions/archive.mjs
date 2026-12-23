import { getPool, authorized } from "./lib/db.mjs";
export default async (req)=>{
 if(!authorized(req)) return Response.json({error:"Unauthorized."},{status:401});
 try{
  const db=getPool();
  if(req.method==="GET"){
   const url=new URL(req.url); const limit=Math.min(Number(url.searchParams.get("limit")||100),250);
   const r=await db.query("SELECT * FROM content_archive ORDER BY created_at DESC LIMIT $1",[limit]);
   return Response.json({items:r.rows});
  }
  if(req.method==="PATCH"){
   const {id,status,rejection_reason}=await req.json();
   if(!id||!["draft","approved","rejected","scheduled","published","archived"].includes(status)) return Response.json({error:"Invalid content update."},{status:400});
   const r=await db.query("UPDATE content_archive SET status=$2,rejection_reason=$3,updated_at=now() WHERE id=$1 RETURNING *",[id,status,rejection_reason||null]);
   if(!r.rowCount) return Response.json({error:"Content not found."},{status:404});
   return Response.json({item:r.rows[0]});
  }
  return new Response("Method not allowed",{status:405});
 }catch(e){return Response.json({error:e.message},{status:500});}
};

import { getDb, requireAdmin, unauthorized } from "./db.mjs";
export default async(req)=>{
 if(req.method!=="GET")return new Response("Method not allowed",{status:405});
 if(!requireAdmin(req))return unauthorized();
 let sql;try{sql=getDb();}catch(e){return Response.json({error:e.message},{status:503});}
 try{
  const [totals,metrics,platforms,daily,topContent,history]=await Promise.all([
   sql.query("SELECT COUNT(*)::int AS ideas,COUNT(*) FILTER (WHERE status='approved')::int AS approved,COUNT(*) FILTER (WHERE status='published')::int AS published FROM content_ideas"),
   sql.query("SELECT COALESCE(SUM(views),0)::bigint AS views,COALESCE(SUM(reach),0)::bigint AS reach,COALESCE(SUM(likes+comments+shares+saves),0)::bigint AS engagements,COALESCE(SUM(clicks),0)::bigint AS clicks FROM content_metrics_daily"),
   sql.query("SELECT p.platform,COUNT(*) FILTER (WHERE p.status='published')::int AS published,COALESCE(SUM(m.views),0)::bigint AS views,COALESCE(SUM(m.likes+m.comments+m.shares+m.saves),0)::bigint AS engagements FROM content_publications p LEFT JOIN content_metrics_daily m ON m.publication_id=p.id GROUP BY p.platform ORDER BY p.platform"),
   sql.query("SELECT metric_date::text AS date,COALESCE(SUM(views),0)::bigint AS views,COALESCE(SUM(reach),0)::bigint AS reach,COALESCE(SUM(likes+comments+shares+saves),0)::bigint AS engagements FROM content_metrics_daily WHERE metric_date >= CURRENT_DATE-29 GROUP BY metric_date ORDER BY metric_date"),
   sql.query("SELECT i.id,i.title,i.scripture_reference,COALESCE(SUM(m.views),0)::bigint AS views,COALESCE(SUM(m.likes+m.comments+m.shares+m.saves),0)::bigint AS engagements FROM content_ideas i JOIN content_publications p ON p.idea_id=i.id LEFT JOIN content_metrics_daily m ON m.publication_id=p.id GROUP BY i.id ORDER BY views DESC LIMIT 8"),
   sql.query("SELECT p.id,p.platform,p.status,p.post_url,p.published_at,p.created_at,i.title FROM content_publications p JOIN content_ideas i ON i.id=p.idea_id ORDER BY p.created_at DESC LIMIT 20")
  ]);
  return Response.json({totals:totals[0],metrics:metrics[0],platforms,daily,topContent,history});
 }catch(e){return Response.json({error:e.message},{status:500});}
};

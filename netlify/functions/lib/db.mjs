import pg from "pg";
const { Pool } = pg;
let pool;
export function getPool(){
  const url=process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
  if(!url) throw new Error("Missing DATABASE_URL. Add the Neon connection string in Netlify environment variables.");
  if(!pool) pool=new Pool({connectionString:url,ssl:{rejectUnauthorized:false},max:3});
  return pool;
}
export function jsonError(message,status=500){return Response.json({error:message},{status});}
export function authorized(req){
  const token=process.env.ADMIN_TOKEN;
  return Boolean(token && req.headers.get("x-admin-token")===token);
}

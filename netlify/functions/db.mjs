import { neon } from "@neondatabase/serverless";
export function getDb(){const url=process.env.DATABASE_URL;if(!url)throw new Error("Missing DATABASE_URL. Add the pooled Neon connection string for the marketing-assistant-dev branch in Netlify.");return neon(url);}
export function requireAdmin(req){const token=process.env.ADMIN_TOKEN;return Boolean(token&&req.headers.get("x-admin-token")===token);}
export function unauthorized(){return Response.json({error:"Unauthorized. Enter the private dashboard token configured in Netlify."},{status:401});}

export default async (req) => {
 if(req.method!=="POST") return new Response("Method not allowed",{status:405});
 const {idea,siteUrl}=await req.json();
 const key=process.env.AI_API_KEY,base=process.env.AI_BASE_URL,model=process.env.AI_MODEL;
 if(!key||!base||!model)return Response.json({error:"Configure AI_API_KEY, AI_BASE_URL and AI_MODEL in Netlify environment variables."},{status:503});
 try{const r=await fetch(base.replace(/\/$/,"")+"/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model,temperature:.8,messages:[{role:"system",content:"You are the marketing copywriter for THE FORGIVEN, bold Christian streetwear. Brand voice: redemption, Biblical truth, unapologetic faith, more than clothing—a message and a purpose. Create 3 social post drafts with title, channel, copy, tags. Return only JSON: {posts:[{title,channel,copy,tags}]}."},{role:"user",content:"Campaign idea: "+idea+" Website: "+siteUrl}]})});if(!r.ok)throw new Error("AI provider returned "+r.status);const d=await r.json();const text=d.choices?.[0]?.message?.content||"";const parsed=JSON.parse(text.replace(/^```json\s*/,"").replace(/\s*```$/,""));return Response.json(parsed);}catch(e){return Response.json({error:e.message},{status:502});}
};

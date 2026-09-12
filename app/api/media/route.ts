import { env, context, withRuntime } from "@/lib/server/runtime";

type Profile={email:string;role:"patient"|"caregiver"|"doctor";linked_patient_email:string|null};
async function identity(){
  const user=context().user;
  const profile=await env.DB.prepare("SELECT email,role,linked_patient_email FROM profiles WHERE email=?").bind(user.id).first<Profile>();
  if(!profile)return null;
  const link=profile.role==="caregiver"?await env.DB.prepare("SELECT patient_id FROM caregiver_patient_links WHERE caregiver_id=? AND status='active' ORDER BY id DESC LIMIT 1").bind(user.id).first<{patient_id:string}>():null;
  return {profile,patientEmail:profile.role==="caregiver"?link?.patient_id:profile.role==="patient"?profile.email:null};
}

async function handleGET(request: Request){
  const auth=await identity(); if(!auth?.patientEmail)return Response.json({error:"Sign in or connect a patient"},{status:401});
  const url=new URL(request.url);
  if(url.searchParams.get("profile")==="1"){
    const row=await env.DB.prepare("SELECT profile_photo_key,profile_photo_content_type FROM patient_details WHERE patient_email=?").bind(auth.patientEmail).first<{profile_photo_key:string|null;profile_photo_content_type:string|null}>();
    if(!row?.profile_photo_key)return new Response("Not found",{status:404});
    const object=await env.BUCKET.get(row.profile_photo_key); if(!object)return new Response("Not found",{status:404});
    return new Response(object.body,{headers:{"content-type":row.profile_photo_content_type||"image/jpeg","cache-control":"private, max-age=300","x-content-type-options":"nosniff"}});
  }
  const id=Number(url.searchParams.get("id"));
  if(id){
    const row=await env.DB.prepare("SELECT object_key,content_type FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).first<{object_key:string;content_type:string}>();
    if(!row)return new Response("Not found",{status:404}); const object=await env.BUCKET.get(row.object_key); if(!object)return new Response("Not found",{status:404});
    return new Response(object.body,{headers:{"content-type":row.content_type,"cache-control":"private, max-age=300","x-content-type-options":"nosniff"}});
  }
  const memories=await env.DB.prepare("SELECT id,kind,title,description,happened_on,family_member,content_type,created_at FROM memory_items WHERE patient_email=? ORDER BY COALESCE(happened_on,created_at) DESC LIMIT 500").bind(auth.patientEmail).all();
  const family=await env.DB.prepare("SELECT id,name,relationship,notes,created_at FROM family_members WHERE patient_email=? ORDER BY id DESC").bind(auth.patientEmail).all();
  return Response.json({memories:memories.results,family:family.results});
}

async function handlePOST(request: Request){
  const auth=await identity(); if(!auth?.patientEmail)return Response.json({error:"Sign in or connect a patient"},{status:401});
  const type=request.headers.get("content-type")||""; const now=new Date().toISOString();
  if(type.includes("multipart/form-data")){
    const form=await request.formData(), file=form.get("file"); if(!(file instanceof File))return Response.json({error:"Choose a photo or recording"},{status:400});
    if(!(await validMedia(file)))return Response.json({error:"Use a supported JPEG, PNG, WebP, GIF, MP3, WAV, Ogg, WebM or M4A file"},{status:400});
    if(String(form.get("kind"))==="profile"){
      if(!file.type.startsWith("image/")||file.size>4*1024*1024)return Response.json({error:"Use an image up to 4 MB"},{status:400});
      const existing=await env.DB.prepare("SELECT profile_photo_key FROM patient_details WHERE patient_email=?").bind(auth.patientEmail).first<{profile_photo_key:string|null}>();
      const key=`${encodeURIComponent(auth.patientEmail)}/profile/${crypto.randomUUID()}`;
      await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
      await env.DB.prepare("INSERT INTO patient_details (patient_email,profile_photo_key,profile_photo_content_type,updated_at,updated_by) VALUES (?,?,?,?,?) ON CONFLICT(patient_email) DO UPDATE SET profile_photo_key=excluded.profile_photo_key,profile_photo_content_type=excluded.profile_photo_content_type,updated_at=excluded.updated_at,updated_by=excluded.updated_by").bind(auth.patientEmail,key,file.type,now,auth.profile.email).run();
      if(existing?.profile_photo_key&&existing.profile_photo_key!==key)await env.BUCKET.delete(existing.profile_photo_key);
      return Response.json({ok:true,updatedAt:now});
    }
    const kind=String(form.get("kind"))==="voice"?"voice":"photo"; const allowed=kind==="voice"?file.type.startsWith("audio/"):file.type.startsWith("image/");
    if(!allowed||file.size>4*1024*1024)return Response.json({error:"Use an image/audio file up to 4 MB"},{status:400});
    const replacementId=Number(form.get("id"));
    if(replacementId){
      const existing=await env.DB.prepare("SELECT object_key FROM memory_items WHERE id=? AND patient_email=?").bind(replacementId,auth.patientEmail).first<{object_key:string}>();
      if(!existing)return Response.json({error:"Memory not found"},{status:404});
      const replacementKey=`${auth.patientEmail}/${crypto.randomUUID()}`;
      await env.BUCKET.put(replacementKey,file.stream(),{httpMetadata:{contentType:file.type}});
      await env.DB.prepare("UPDATE memory_items SET object_key=?,content_type=?,kind=? WHERE id=? AND patient_email=?").bind(replacementKey,file.type,kind,replacementId,auth.patientEmail).run();
      await env.BUCKET.delete(existing.object_key);
      return Response.json({ok:true});
    }
    const key=`${encodeURIComponent(auth.patientEmail)}/${crypto.randomUUID()}`; await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
    await env.DB.prepare("INSERT INTO memory_items (patient_email,kind,title,description,happened_on,family_member,object_key,content_type,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(auth.patientEmail,kind,String(form.get("title")||file.name).slice(0,100),String(form.get("description")||"").slice(0,500),String(form.get("happenedOn")||"")||null,String(form.get("familyMember")||"").slice(0,100),key,file.type,now).run();
    return Response.json({ok:true});
  }
  const body=await request.json() as Record<string,unknown>;
  if(body.action==="family:add"){
    const name=String(body.name||"").trim(),relationship=String(body.relationship||"").trim(); if(!name||!relationship)return Response.json({error:"Name and relationship are required"},{status:400});
    await env.DB.prepare("INSERT INTO family_members (patient_email,name,relationship,notes,created_at) VALUES (?,?,?,?,?)").bind(auth.patientEmail,name.slice(0,100),relationship.slice(0,80),String(body.notes||"").slice(0,300),now).run(); return Response.json({ok:true});
  }
  return Response.json({error:"Unknown action"},{status:400});
}

async function handleDELETE(request: Request) {
  const auth=await identity(); if(!auth?.patientEmail)return Response.json({error:"Sign in required"},{status:401});
  const url=new URL(request.url);
  if(url.searchParams.get("profile")==="1"){
    const row=await env.DB.prepare("SELECT profile_photo_key FROM patient_details WHERE patient_email=?").bind(auth.patientEmail).first<{profile_photo_key:string|null}>();
    if(row?.profile_photo_key)await env.BUCKET.delete(row.profile_photo_key);
    await env.DB.prepare("UPDATE patient_details SET profile_photo_key=NULL,profile_photo_content_type=NULL,updated_at=?,updated_by=? WHERE patient_email=?").bind(new Date().toISOString(),auth.profile.email,auth.patientEmail).run();
    return Response.json({ok:true});
  }
  const id=Number(url.searchParams.get("id"));
  if(!id)return Response.json({error:"Memory not found"},{status:400});
  const row=await env.DB.prepare("SELECT object_key FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).first<{object_key:string}>();
  if(!row)return Response.json({error:"Memory not found"},{status:404});
  await env.BUCKET.delete(row.object_key);
  await env.DB.prepare("DELETE FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).run();
  return Response.json({ok:true});
}

async function validMedia(file: File) {
  if(file.size===0||file.size>4*1024*1024)return false;
  const b=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const text=new TextDecoder().decode(b);
  if(file.type==="image/jpeg")return b[0]===255&&b[1]===216&&b[2]===255;
  if(file.type==="image/png")return b[0]===137&&text.slice(1,4)==="PNG";
  if(file.type==="image/gif")return text.startsWith("GIF8");
  if(file.type==="image/webp")return text.startsWith("RIFF")&&text.slice(8,12)==="WEBP";
  if(file.type==="audio/wav"||file.type==="audio/x-wav")return text.startsWith("RIFF")&&text.slice(8,12)==="WAVE";
  if(file.type==="audio/ogg")return text.startsWith("OggS");
  if(file.type.startsWith("audio/webm"))return b[0]===26&&b[1]===69&&b[2]===223&&b[3]===163;
  if(file.type==="audio/mpeg")return text.startsWith("ID3")||(b[0]===255&&(b[1]&224)===224);
  if(file.type==="audio/mp4"||file.type==="audio/x-m4a")return text.slice(4,8)==="ftyp";
  return false;
}

export const GET = withRuntime(handleGET);

export const POST = withRuntime(handlePOST);

export const DELETE = withRuntime(handleDELETE);

export const runtime = "nodejs";

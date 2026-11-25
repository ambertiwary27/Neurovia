import { env, context, withRuntime } from "@/lib/server/runtime";
import { familyMemberAddSchema, validateStrict } from "@/lib/validation";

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
  const familyId=Number(url.searchParams.get("familyId"));
  if(familyId){
    const row=await env.DB.prepare("SELECT photo_key,photo_content_type FROM family_members WHERE id=? AND patient_email=?").bind(familyId,auth.patientEmail).first<{photo_key:string|null;photo_content_type:string|null}>();
    if(!row?.photo_key)return new Response("Not found",{status:404});
    const object=await env.BUCKET.get(row.photo_key); if(!object)return new Response("Not found",{status:404});
    return new Response(object.body,{headers:{"content-type":row.photo_content_type||"image/jpeg","cache-control":"private, max-age=300","x-content-type-options":"nosniff"}});
  }
  const id=Number(url.searchParams.get("id"));
  if(id){
    const row=await env.DB.prepare("SELECT object_key,content_type FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).first<{object_key:string;content_type:string}>();
    if(!row)return new Response("Not found",{status:404}); const object=await env.BUCKET.get(row.object_key); if(!object)return new Response("Not found",{status:404});
    return new Response(object.body,{headers:{"content-type":row.content_type,"cache-control":"private, max-age=300","x-content-type-options":"nosniff"}});
  }
  const memories=await env.DB.prepare("SELECT id,kind,title,description,happened_on,family_member,content_type,created_at FROM memory_items WHERE patient_email=? ORDER BY COALESCE(happened_on,created_at) DESC LIMIT 500").bind(auth.patientEmail).all();
  const family=await env.DB.prepare("SELECT id,name,relationship,notes,photo_key,photo_settings,created_at FROM family_members WHERE patient_email=? ORDER BY id DESC").bind(auth.patientEmail).all();
  return Response.json({memories:memories.results,family:family.results});
}

async function handlePOST(request: Request){
  const auth=await identity(); if(!auth?.patientEmail)return Response.json({error:"Sign in or connect a patient"},{status:401});
  const type=request.headers.get("content-type")||""; const now=new Date().toISOString();
  if(type.includes("multipart/form-data")){
    const form=await request.formData(), file=form.get("file"); if(!(file instanceof File))return Response.json({error:"Choose a photo or recording"},{status:400});
    const media=await validateMedia(file);
    if(!media.valid)return Response.json({error:media.error||"Use a supported JPEG, PNG, WebP, GIF, MP3, WAV, Ogg, WebM or M4A file"},{status:400});
    const contentType=media.contentType||file.type;
    if(String(form.get("kind"))==="profile"){
      if(!media.isImage)return Response.json({error:"Use a supported image (JPEG, PNG, WebP, GIF) up to 4 MB"},{status:400});
      const cropSettings = form.get("cropSettings");
      const existing=await env.DB.prepare("SELECT profile_photo_key FROM patient_details WHERE patient_email=?").bind(auth.patientEmail).first<{profile_photo_key:string|null}>();
      const key=`${encodeURIComponent(auth.patientEmail)}/profile/${crypto.randomUUID()}`;
      await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType}});
      await env.DB.prepare("INSERT INTO patient_details (patient_email,profile_photo_key,profile_photo_content_type,profile_photo_crop_settings,updated_at,updated_by) VALUES (?,?,?,?,?,?) ON CONFLICT(patient_email) DO UPDATE SET profile_photo_key=excluded.profile_photo_key,profile_photo_content_type=excluded.profile_photo_content_type,profile_photo_crop_settings=excluded.profile_photo_crop_settings,updated_at=excluded.updated_at,updated_by=excluded.updated_by").bind(auth.patientEmail,key,contentType,cropSettings ? String(cropSettings) : null,now,auth.profile.email).run();
      if(existing?.profile_photo_key&&existing.profile_photo_key!==key)await env.BUCKET.delete(existing.profile_photo_key);
      return Response.json({ok:true,updatedAt:now});
    }
    if(String(form.get("kind"))==="family_photo"){
      if(!media.isImage)return Response.json({error:"Use a supported image (JPEG, PNG, WebP, GIF) up to 4 MB"},{status:400});
      const familyId = Number(form.get("familyId"));
      if(!familyId) return Response.json({error:"Missing family member ID"},{status:400});
      const cropSettings = form.get("cropSettings");
      const existing=await env.DB.prepare("SELECT photo_key FROM family_members WHERE id=? AND patient_email=?").bind(familyId,auth.patientEmail).first<{photo_key:string|null}>();
      const key=`${encodeURIComponent(auth.patientEmail)}/family/${familyId}/${crypto.randomUUID()}`;
      await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType}});
      await env.DB.prepare("UPDATE family_members SET photo_key=?,photo_content_type=?,photo_settings=? WHERE id=? AND patient_email=?").bind(key,contentType,cropSettings ? String(cropSettings) : null,familyId,auth.patientEmail).run();
      if(existing?.photo_key&&existing.photo_key!==key)await env.BUCKET.delete(existing.photo_key);
      return Response.json({ok:true,photoKey:key});
    }
    const kind=String(form.get("kind"))==="voice"?"voice":"photo";
    const allowed=kind==="voice"?media.isAudio:media.isImage;
    if(!allowed)return Response.json({error:kind==="voice"?"Please upload a supported audio file (MP3, WAV, WebM, OGG, M4A)":"Please upload a supported image file (JPEG, PNG, WebP, GIF)"},{status:400});
    const replacementId=Number(form.get("id"));
    if(replacementId){
      const existing=await env.DB.prepare("SELECT object_key FROM memory_items WHERE id=? AND patient_email=?").bind(replacementId,auth.patientEmail).first<{object_key:string}>();
      if(!existing)return Response.json({error:"Memory not found"},{status:404});
      const replacementKey=`${auth.patientEmail}/${crypto.randomUUID()}`;
      await env.BUCKET.put(replacementKey,file.stream(),{httpMetadata:{contentType}});
      await env.DB.prepare("UPDATE memory_items SET object_key=?,content_type=?,kind=? WHERE id=? AND patient_email=?").bind(replacementKey,contentType,kind,replacementId,auth.patientEmail).run();
      await env.BUCKET.delete(existing.object_key);
      return Response.json({ok:true});
    }
    const key=`${encodeURIComponent(auth.patientEmail)}/${crypto.randomUUID()}`; await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType}});
    await env.DB.prepare("INSERT INTO memory_items (patient_email,kind,title,description,happened_on,family_member,object_key,content_type,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(auth.patientEmail,kind,String(form.get("title")||file.name).slice(0,100),String(form.get("description")||"").slice(0,500),String(form.get("happenedOn")||"")||null,String(form.get("familyMember")||"").slice(0,100),key,contentType,now).run();
    return Response.json({ok:true});
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (body.action === "family:add") {
    const validation = validateStrict(familyMemberAddSchema, body);
    if (!validation.success) {
      return Response.json(
        { error: validation.error, validationErrors: validation.errors },
        { status: 400 }
      );
    }
    const { name, relationship, notes } = validation.data;
    const insertResult = await env.DB.prepare(
      "INSERT INTO family_members (patient_email,name,relationship,notes,created_at) VALUES (?,?,?,?,?) RETURNING id"
    )
      .bind(auth.patientEmail, name, relationship, notes, now)
      .first<{ id: number }>();
    return Response.json({ ok: true, id: insertResult?.id });
  }

  if (body.action === "family:update") {
    const id = Number(body.id);
    if (!id) return Response.json({ error: "Missing family member ID" }, { status: 400 });
    const name = String(body.name || "").trim().slice(0, 80);
    const relationship = String(body.relationship || "").trim().slice(0, 80);
    const notes = String(body.notes || "").slice(0, 500);
    const cropSettings = body.photo_settings ? JSON.stringify(body.photo_settings) : null;
    await env.DB.prepare(
      "UPDATE family_members SET name=?, relationship=?, notes=?, photo_settings=COALESCE(?, photo_settings) WHERE id=? AND patient_email=?"
    )
      .bind(name, relationship, notes, cropSettings, id, auth.patientEmail)
      .run();
    return Response.json({ ok: true });
  }

  if (body.action === "family:delete") {
    const id = Number(body.id);
    if (!id) return Response.json({ error: "Missing family member ID" }, { status: 400 });
    const existing = await env.DB.prepare("SELECT photo_key FROM family_members WHERE id=? AND patient_email=?").bind(id, auth.patientEmail).first<{photo_key: string|null}>();
    if (existing?.photo_key) await env.BUCKET.delete(existing.photo_key);
    await env.DB.prepare("DELETE FROM family_members WHERE id=? AND patient_email=?").bind(id, auth.patientEmail).run();
    return Response.json({ ok: true });
  }

  if (body.action === "family:photo_remove") {
    const id = Number(body.id);
    if (!id) return Response.json({ error: "Missing family member ID" }, { status: 400 });
    const existing = await env.DB.prepare("SELECT photo_key FROM family_members WHERE id=? AND patient_email=?").bind(id, auth.patientEmail).first<{photo_key: string|null}>();
    if (existing?.photo_key) await env.BUCKET.delete(existing.photo_key);
    await env.DB.prepare("UPDATE family_members SET photo_key=NULL, photo_content_type=NULL, photo_settings=NULL WHERE id=? AND patient_email=?").bind(id, auth.patientEmail).run();
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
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
  const familyId = Number(url.searchParams.get("familyId"));
  if (familyId) {
    const row = await env.DB.prepare("SELECT photo_key FROM family_members WHERE id=? AND patient_email=?").bind(familyId, auth.patientEmail).first<{photo_key: string|null}>();
    if (row?.photo_key) await env.BUCKET.delete(row.photo_key);
    await env.DB.prepare("UPDATE family_members SET photo_key=NULL, photo_content_type=NULL, photo_settings=NULL WHERE id=? AND patient_email=?").bind(familyId, auth.patientEmail).run();
    return Response.json({ ok: true });
  }
  const id=Number(url.searchParams.get("id"));
  if(!id)return Response.json({error:"Memory not found"},{status:400});
  const row=await env.DB.prepare("SELECT object_key FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).first<{object_key:string}>();
  if(!row)return Response.json({error:"Memory not found"},{status:404});
  await env.BUCKET.delete(row.object_key);
  await env.DB.prepare("DELETE FROM memory_items WHERE id=? AND patient_email=?").bind(id,auth.patientEmail).run();
  return Response.json({ok:true});
}

type MediaValidation = {
  valid: boolean;
  isImage: boolean;
  isAudio: boolean;
  contentType: string;
  error?: string;
};

async function validateMedia(file: File): Promise<MediaValidation> {
  if (!file || file.size === 0) {
    return { valid: false, isImage: false, isAudio: false, contentType: "", error: "Choose a photo or recording" };
  }
  if (file.size > 4 * 1024 * 1024) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return { valid: false, isImage: false, isAudio: false, contentType: "", error: `File exceeds 4 MB (${sizeMb} MB). Please choose a smaller file or photo.` };
  }
  const b = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const text = new TextDecoder().decode(b);
  const type = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();

  const isFtyp = text.slice(4, 8) === "ftyp";
  const ftypBrand = text.slice(8, 12).toLowerCase();
  const isHeic = type.includes("heic") || type.includes("heif") || name.endsWith(".heic") || name.endsWith(".heif") || (isFtyp && ["heic", "heix", "mif1", "msf1", "hevc", "hevx"].includes(ftypBrand));
  if (isHeic) {
    return { valid: false, isImage: false, isAudio: false, contentType: "", error: "Apple HEIC format is not supported for web storage. Please upload as JPEG, PNG, or WebP." };
  }

  // JPEG: 0xFF, 0xD8, 0xFF
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) {
    return { valid: true, isImage: true, isAudio: false, contentType: "image/jpeg" };
  }
  // PNG: 0x89, 'PNG'
  if (b[0] === 137 && text.slice(1, 4) === "PNG") {
    return { valid: true, isImage: true, isAudio: false, contentType: "image/png" };
  }
  // GIF: 'GIF8'
  if (text.startsWith("GIF8")) {
    return { valid: true, isImage: true, isAudio: false, contentType: "image/gif" };
  }
  // WebP: 'RIFF' ... 'WEBP'
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") {
    return { valid: true, isImage: true, isAudio: false, contentType: "image/webp" };
  }
  // Audio WAV: 'RIFF' ... 'WAVE'
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WAVE") {
    return { valid: true, isImage: false, isAudio: true, contentType: "audio/wav" };
  }
  // Audio Ogg: 'OggS'
  if (text.startsWith("OggS")) {
    return { valid: true, isImage: false, isAudio: true, contentType: "audio/ogg" };
  }
  // Audio WebM: 0x1A, 0x45, 0xDF, 0xA3
  if (b[0] === 26 && b[1] === 69 && b[2] === 223 && b[3] === 163) {
    return { valid: true, isImage: false, isAudio: true, contentType: "audio/webm" };
  }
  // Audio MP3: 'ID3' or sync frame 0xFFE0
  if (text.startsWith("ID3") || (b[0] === 255 && (b[1] & 224) === 224)) {
    return { valid: true, isImage: false, isAudio: true, contentType: "audio/mpeg" };
  }
  // Audio MP4/M4A: 'ftyp'
  if (isFtyp && (type.startsWith("audio/") || name.endsWith(".m4a") || name.endsWith(".mp4"))) {
    return { valid: true, isImage: false, isAudio: true, contentType: "audio/mp4" };
  }

  return { valid: false, isImage: false, isAudio: false, contentType: "", error: "Use a supported JPEG, PNG, WebP, GIF, MP3, WAV, Ogg, WebM or M4A file" };
}

async function validMedia(file: File): Promise<boolean> {
  const check = await validateMedia(file);
  return check.valid;
}

export const GET = withRuntime(handleGET);

export const POST = withRuntime(handlePOST);

export const DELETE = withRuntime(handleDELETE);

export const runtime = "nodejs";

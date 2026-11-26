"use client";
import { useRef, useState } from "react";
import { useTranslation } from "@/lib/i18n";
export type CareLink = {id:number;status:string;caregiver_id:string;display_name:string};
export function CareLinkApprovals({links,save,reload}:{links:CareLink[];save:(body:Record<string,unknown>)=>Promise<unknown>;reload:()=>Promise<void>}) {
 const { dict, translateError } = useTranslation();
 const c = dict.careLinks;
 const pendingRef=useRef(false);
 const [pending,setPending]=useState<number|null>(null),[error,setError]=useState("");
 async function respond(link:CareLink,approve:boolean) {
  if(pendingRef.current)return;
  pendingRef.current=true;setPending(link.id);setError("");
  try {await save({action:link.status==="active"?"care-link:revoke":"care-link:respond",id:link.id,approve});await reload();}
  catch(error){setError(error instanceof Error?translateError(error.message):c.updateError);}
  finally{pendingRef.current=false;setPending(null);}
 }
 const visible=links.filter(link=>link.status!=="revoked");
 if(!visible.length)return null;
 return <section className="reminder-panel" aria-label={c.title}><h2>{c.title}</h2><p>{c.description}</p>
 {visible.map(link=><div className="reminder" key={link.id}><span>{link.display_name} · {link.status==="active"?dict.drawer.activeStatus:c.requestsAccess}</span><div>
 {link.status==="pending"&&<button className="primary" disabled={pending!==null} aria-busy={pending===link.id} onClick={()=>void respond(link,true)}>{c.approve}</button>}
 <button className="secondary" disabled={pending!==null} onClick={()=>void respond(link,false)}>{link.status==="active"?c.revokeAccess:dict.common.cancel}</button></div></div>)}
 {error&&<p role="alert">{error}</p>}</section>;
}

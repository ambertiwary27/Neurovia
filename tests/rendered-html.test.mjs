import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { spawn } from 'node:child_process';
const port=3217;
let server;
before(async()=>{
 server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port)],{stdio:'pipe'});
 let output='';server.stdout.on('data',chunk=>{output+=chunk});server.stderr.on('data',chunk=>{output+=chunk});
 const deadline=Date.now()+20000;
 while(Date.now()<deadline){
  if(server.exitCode!==null)throw new Error(output);
  try{const response=await fetch(`http://localhost:${port}`);if(response.ok)return;}catch{}
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 throw new Error('Next.js did not start: '+output);
});
after(()=>{server?.kill('SIGTERM')});
test('Next.js renders landing and auth UI',async()=>{
 for(const route of ['/','/auth']){
  const response=await fetch(`http://localhost:${port}${route}`);
  assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/html/);
  assert.match(await response.text(),/Neurovia/);
 }
});
test('protected page redirects anonymous requests',async()=>{
 const response=await fetch(`http://localhost:${port}/dashboard`,{redirect:'manual'});
 assert.ok([307,308].includes(response.status));assert.match(response.headers.get('location'),/\/auth/);
});
test('all APIs reject missing and forged identity',async()=>{
 for(const path of ['state','media','assistant']){
  const method=path==='assistant'?'POST':'GET';
  for(const headers of [{},{Authorization:'Bearer forged-token'}]) {
   const response=await fetch(`http://localhost:${port}/api/${path}`,{method,headers});
   assert.equal(response.status,401,`${path} rejects unauthenticated access`);
  }
 }
});

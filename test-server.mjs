import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function start(t, samples='0') {
  const data=await mkdtemp(join(tmpdir(),'hlc-test-'));
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',HLC_DATA_DIR:data,HLC_SEED_SAMPLES:samples,HLC_DEMO_PASSWORD:'HousingDemo!2026'},stdio:['ignore','pipe','pipe']});
  let output='',errors='';
  child.stderr.on('data',bytes=>{errors+=bytes;});
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}
    await rm(data,{force:true,recursive:true});
  });
  const origin=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error(`Startup timeout: ${errors}`)),12000);
    child.once('exit',code=>{clearTimeout(timer);reject(new Error(`Startup exit ${code}: ${errors}`));});
    child.stdout.on('data',bytes=>{output+=bytes;const match=/http:\/\/127\.0\.0\.1:\d+/.exec(output);if(match){clearTimeout(timer);resolve(match[0]);}});
  });
  async function call(path,{method='GET',input,cookie}={}){
    const multipart=input instanceof FormData;
    const r=await fetch(origin+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(input!==undefined&&!multipart?{'Content-Type':'application/json'}:{})},body:input===undefined?undefined:multipart?input:JSON.stringify(input)});
    const data=r.headers.get('content-type')?.includes('application/json')?await r.json():Buffer.from(await r.arrayBuffer());
    return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  const login=async username=>{
    const r=await call('/api/login',{method:'POST',input:{username,password:'HousingDemo!2026'}});
    assert.equal(r.status,200,JSON.stringify(r.data));
    return (path,method='GET',input)=>call(path,{method,input,cookie:r.cookie});
  };
  return {call,login,origin};
}

'use strict';
(() => {
 const MODEL='Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
 const MODEL_NAME='Qwen2.5 0.5B Instruct';
 const assets=new URL('./vendor/',import.meta.url);
 const weights='https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f16_1-MLC/resolve/32ff081fe7e4dfe4ffb167b94c66fdf11e02b8ad/';
 const engineFile=new URL('webllm-0.2.89.mjs',assets).href;
 const wasmFile=new URL('qwen-webgpu-v0.2.87.wasm',assets).href;
 const workerFile=new URL('open-model-worker.mjs',assets).href;
 let engine=null,worker=null,operation=null, adapterCheck=null;
 const fail=(message,name='Error')=>new DOMException(message,name);
 const abortError=()=>fail('The on-device model was stopped.','AbortError');
 function reset(){
  worker?.terminate();worker=null;engine=null;
 }
 function supported(){
  if(adapterCheck)return adapterCheck;
  if(!globalThis.isSecureContext||!globalThis.navigator?.gpu||typeof Worker!=='function')return Promise.resolve(false);
  adapterCheck=(async()=>{
   let t;
   try {
    const adapter=await Promise.race([navigator.gpu.requestAdapter({powerPreference:'low-power'}),new Promise(r=>{t=setTimeout(()=>r(null),6500);})]);
    return Boolean(adapter&&adapter.features?.has('shader-f16'));
   }catch{return false}
   finally{clearTimeout(t)}
  })();
  return adapterCheck;
 }
 async function availability(){
  if(engine)return 'ready';
  if(operation?.name==='prepare')return 'loading';
  return await supported()?'downloadable':'unavailable';
 }
 function run(name,signal,ms,fn){
  if(signal?.aborted)return Promise.reject(abortError());
  if(operation)return Promise.reject(fail('Another local model operation is already running.','InvalidStateError'));
  const ctx={name,stopped:false,cancel:null,isActive:false, attach:null};
  operation=ctx;
  let timeout, onAbort, onWorkerError, trackedWorker;
  const cancel=new Promise((_,reject)=>{
   ctx.cancel=(err=abortError())=>{
    if(ctx.stopped)return;
    ctx.stopped=true;reset();reject(err);
   };
   onAbort=()=>ctx.cancel();
   signal?.addEventListener('abort',onAbort,{once:true});
   timeout=setTimeout(()=>ctx.cancel(fail(name==='prepare'?'Model download timed out. Try again on a reliable connection.':'The local model took too long to answer.','TimeoutError')),ms);
  });
  ctx.attach=w=>{
   trackedWorker=w;
   onWorkerError=()=>ctx.cancel(fail('The browser could not start or keep the GPU worker running.'));
   w.addEventListener('error',onWorkerError,{once:true});
   w.addEventListener('messageerror',onWorkerError,{once:true});
  };
  const task=Promise.resolve().then(()=>{if(ctx.stopped)throw abortError();return fn(ctx);});
  return Promise.race([task,cancel]).finally(()=>{
   clearTimeout(timeout);signal?.removeEventListener('abort',onAbort);
   if(trackedWorker&&onWorkerError){
    trackedWorker.removeEventListener('error',onWorkerError);
    trackedWorker.removeEventListener('messageerror',onWorkerError);
   }
   if(operation===ctx)operation=null;
  });
 }
 async function prepare(progress=()=>{}, {signal}={}){
  if(signal?.aborted)throw abortError();
  if(engine)return MODEL_NAME;
  return run('prepare',signal,240000,async ctx=>{
   if(!await supported())throw fail('This device needs a compatible WebGPU browser with 16-bit shader support. Keep using Study App’s built-in tools.','NotSupportedError');
   if(ctx.stopped)throw abortError();
   const report=(p,t)=>{if(typeof progress==='function'&&!ctx.stopped){try{progress({progress:Math.max(0,Math.min(1,Number(p)||0)),text:t});}catch{}}};
   report(0,'Starting the local WebGPU runtime…');
   let next;
   try{
    const sdk=await import(engineFile);
    if(ctx.stopped)throw abortError();
    const base=sdk.prebuiltAppConfig.model_list.find(x=>x.model_id===MODEL);
    if(!base)throw fail('The pinned runtime is missing its Qwen profile.');
    worker=new Worker(workerFile,{type:'module',name:'aster-keyless-qwen'});
    ctx.attach(worker);
    const appConfig={cacheBackend:'cache',model_list:[{...base,model:weights,model_lib:wasmFile}]};
    next=await sdk.CreateWebWorkerMLCEngine(worker,MODEL,{appConfig,logLevel:'ERROR',initProgressCallback:r=>report(r?.progress,String(r?.text||'Preparing model files…').replace(/https?:\/\/\S+/g,'').slice(0,145))},{context_window_size:4096});
   }catch(error){
    if(!ctx.stopped)reset();throw error;
   }
   if(ctx.stopped)throw abortError();
   engine=next;report(1,'Ready: '+MODEL_NAME+' is running on this device.');
   return MODEL_NAME;
  });
 }
 function cleanMessages(messages){
  if(!Array.isArray(messages)||!messages.length)throw fail('Provide at least one user message.','TypeError');
  const system=messages[0]?.role==='system'&&typeof messages[0].content==='string'?messages[0].content.trim().slice(0,1300):'Reply in concise, plain text. Do not invent sources. Say when you are unsure.';
  let remaining=6000;
  const rest=messages.slice(-7).reverse().filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.content==='string').flatMap(m=>{
   const content=m.content.trim().slice(0,Math.min(remaining,m.role==='user'?4700:900));
   remaining-=content.length;return content?[{role:m.role,content}]:[];
  }).reverse();
  while(rest[0]?.role==='assistant')rest.shift();
  if(!rest.length||rest.at(-1).role!=='user')throw fail('The conversation must end with a user message.','TypeError');
  const turns=[];
  for(const message of rest){
   if(turns.at(-1)?.role===message.role)turns.at(-1).content+='\n\n'+message.content;else turns.push(message);
  }
  return [{role:'system',content:system},...turns];
 }
 async function answer(messages,{signal}={}){
  if(signal?.aborted)throw abortError();
  if(!engine)throw fail('Enable the on-device model before sending a prompt.','InvalidStateError');
  const input=cleanMessages(messages);
  return run('answer',signal,70000,async ctx=>{
   ctx.attach(worker);
   try{
    const reply=await engine.chat.completions.create({model:MODEL,messages:input,max_tokens:220,temperature:.2,stream:false});
    if(ctx.stopped)throw abortError();
    const text=reply?.choices?.[0]?.message?.content;
    if(typeof text!=='string'||!text.trim())throw fail('The local model returned no answer.');
    return text.trim().slice(0,4000);
   }catch(error){
    if(!ctx.stopped&&/device (?:was )?lost|GPUDevice|out of memory/i.test(String(error)))reset();
    throw error;
   }
  });
 }
 function stop(){if(operation)operation.cancel();else reset();}
 Object.defineProperty(globalThis,'AsterOpenModel',{value:Object.freeze({model:MODEL_NAME,downloadMB:280,availability,prepare,answer,stop}),configurable:true});
})();

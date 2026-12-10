import {expect,test,type BrowserContext} from '@playwright/test';

// Clean only active drafts whose successful creation this test observed.
// Existing drafts, submitted reports and evidence are never cleanup candidates.
export function cleanOwnedDrafts(){
 const runs=new WeakMap<BrowserContext,{ids:Set<number>;reads:Promise<void>[]} >();
 test.beforeEach(async({context})=>{
  const run={ids:new Set<number>(),reads:[] as Promise<void>[]};runs.set(context,run);
  context.on('response',response=>{
   if(new URL(response.url()).pathname!=='/drafts'||response.request().method()!=='POST'||response.status()!==201)return;
   run.reads.push(response.json().then(data=>{if(Number.isInteger(data.id))run.ids.add(data.id);}).catch(()=>{}));
  });
 });
 test.afterEach(async({context})=>{
  const run=runs.get(context);if(!run)return;await Promise.all(run.reads);if(!run.ids.size)return;
  await context.setOffline(false);
  for(const id of run.ids){
   for(let attempt=0;attempt<4;attempt++){
    const response=await context.request.get('/drafts');expect(response.ok(),'Read owned draft cleanup candidates').toBe(true);
    const current=(await response.json()).items.find((draft:{id:number})=>draft.id===id);if(!current)break;
    const token=(await context.cookies()).find(cookie=>cookie.name==='XSRF-TOKEN')?.value;
    const removed=await context.request.delete('/drafts/'+id,{headers:{Accept:'application/json','X-XSRF-TOKEN':decodeURIComponent(token??'')},data:{revision:current.revision}});
    if(removed.status()===409&&attempt<3)continue;
    expect(removed.ok(),'Delete only draft '+id+' created in this test').toBe(true);break;
   }
  }
 });
}

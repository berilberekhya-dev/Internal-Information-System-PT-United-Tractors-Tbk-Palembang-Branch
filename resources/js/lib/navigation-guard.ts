import {router} from '@inertiajs/react';
import {confirmDiscard} from '../components/ActionDialogs';
import {registerHistoryGuard} from './history-guard';
type Visit={href:string;method:string};
const guards=new Set<(visit?:Visit)=>boolean>();
let bypass=0,installed=false,pending=false;
export function withNavigationPermission(action:()=>void){bypass++;try{action();}finally{bypass--;}}
export async function leaveForm(unsafe:boolean,action:()=>void){if(!unsafe||await confirmDiscard())withNavigationPermission(action);}
export function registerLeaveGuard(allow:(visit?:Visit)=>boolean){guards.add(allow);return()=>{guards.delete(allow);};}
export function installNavigationGuard(){
 if(installed)return;installed=true;registerHistoryGuard(()=>[...guards].every(allow=>allow())?true:confirmDiscard());const original=router.visit.bind(router);
 router.visit=((href,options={})=>{
  const target=typeof href==='object'&&!(href instanceof URL)&&'url' in href?href.url:href;
  const method=typeof href==='object'&&!(href instanceof URL)&&'method' in href?href.method:options.method??'get';
  const visit={href:new URL(String(target),location.origin).href,method};
  if(bypass||(visit.method==='get'&&visit.href===location.href&&options.only?.length===1&&options.only[0]==='record')||[...guards].every(allow=>allow(visit))){original(href,options);return;}
  if(pending)return;pending=true;void confirmDiscard().then(ok=>{pending=false;if(ok)withNavigationPermission(()=>original(href,options));});
 }) as typeof router.visit;
}

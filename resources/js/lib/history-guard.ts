// Keep a reversible position on each Inertia history entry so Back/Forward can respect unsaved work.
type Guard = () => boolean | Promise<boolean>;
const guards = new Set<Guard>();
let installed = false;
export function installHistoryGuard() {
 if (installed || typeof window === 'undefined') return;
 installed = true;
 const originalPush = window.history.pushState.bind(window.history), originalReplace = window.history.replaceState.bind(window.history);
 let position = Number(window.history.state?.portalPosition ?? 0), returning = false, approved:number|null=null;
 let restored: (()=>void)|null=null;
 const annotate = (state: unknown, index: number) => ({...(state && typeof state === 'object' ? state : {}), portalPosition:index});
 originalReplace(annotate(window.history.state,position),'');
 window.history.pushState = (state,title,url) => { position++;originalPush(annotate(state,position),title,url); };
 window.history.replaceState = (state,title,url) => {originalReplace(annotate(state,position),title,url);};
 window.addEventListener('popstate',event=>{
  const target = event.state?.portalPosition;
  if(returning){returning=false;event.stopImmediatePropagation();restored?.();restored=null;return;}
  if(typeof target!=='number'||target===position)return;
  if(approved===target){approved=null;position=target;return;}
  const decisions=[...guards].reverse().map(guard=>guard());
  if(decisions.some(value=>value!==true)){
   event.stopImmediatePropagation();
   const delta=position-target;
   if(delta){
    const restoration=new Promise<void>(resolve=>{restored=resolve;});
    returning=true;window.history.go(delta);
    void Promise.all([restoration,Promise.all(decisions)]).then(([,results])=>{if(results.every(Boolean)){approved=target;window.history.go(-delta);}});
   }
   return;
  }
  position=target;
 },true);
}
export function registerHistoryGuard(guard:Guard){guards.add(guard);return()=>{guards.delete(guard);};}

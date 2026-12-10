import {useEffect,type RefObject} from 'react';

export function isTextEntry(element:Element|null):boolean{
 if(element instanceof HTMLTextAreaElement)return !element.disabled&&!element.readOnly;
 if(element instanceof HTMLInputElement)return !element.disabled&&!element.readOnly&&['text','search','email','password','tel','url','number'].includes(element.type);
 return element instanceof HTMLElement&&element.isContentEditable;
}

// Viewport changes update geometry only; they never replace page/form state.
export function installAdaptiveViewport(){
 const root=document.documentElement;let frame=0,actionPointer:number|null=null;
 let releaseTimer:ReturnType<typeof setTimeout>|null=null;
 const update=()=>{
  frame=0;
  // A blur can remove the in-flow bottom navigation and clamp scroll before pointerup.
  // Keep the action under the pointer until click dispatch completes.
  if(actionPointer!==null)return;
  const editing=isTextEntry(document.activeElement),phone=matchMedia('(max-width:759.98px)').matches;
  root.toggleAttribute('data-text-entry',editing&&phone);
  const visual=window.visualViewport;
  // Pinch zoom owns its viewport: avoid moving dialogs while the user zooms.
  if(visual&&Math.abs(visual.scale-1)>=.01)return;
  const keyboardViewport=editing&&visual;
  root.style.setProperty('--dialog-viewport-height',keyboardViewport?visual.height+'px':'var(--viewport-height)');
  root.style.setProperty('--dialog-viewport-top',keyboardViewport?visual.offsetTop+'px':'0px');
 };
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
 const release=()=>{if(releaseTimer)clearTimeout(releaseTimer);releaseTimer=null;actionPointer=null;schedule();};
 const down=(event:PointerEvent)=>{
  if(!event.isPrimary||!(event.target instanceof Element)||!event.target.closest('button,a[href],input[type="button"],input[type="submit"],input[type="reset"]'))return;
  if(!root.hasAttribute('data-text-entry')&&!isTextEntry(document.activeElement))return;
  if(releaseTimer)clearTimeout(releaseTimer);releaseTimer=null;actionPointer=event.pointerId;
 };
 const up=(event:PointerEvent)=>{if(event.pointerId===actionPointer)releaseTimer=setTimeout(release,200);};
 const click=()=>{if(actionPointer!==null)release();};
 const cancel=(event:PointerEvent)=>{if(event.pointerId===actionPointer)release();};
 document.addEventListener('pointerdown',down,true);document.addEventListener('pointerup',up,true);
 document.addEventListener('click',click,true);document.addEventListener('pointercancel',cancel,true);window.addEventListener('blur',release);
 document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);
 document.addEventListener('inertia:navigate',schedule);
 window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);update();
 return()=>{cancelAnimationFrame(frame);if(releaseTimer)clearTimeout(releaseTimer);document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('click',click,true);document.removeEventListener('pointercancel',cancel,true);window.removeEventListener('blur',release);document.removeEventListener('focusin',schedule);document.removeEventListener('focusout',schedule);document.removeEventListener('inertia:navigate',schedule);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);};
}

export function useHeaderGeometry(ref:RefObject<HTMLElement|null>){
 useEffect(()=>{
  const header=ref.current;if(!header)return;
  const update=()=>document.documentElement.style.setProperty('--header-offset',getComputedStyle(header).position==='sticky'?header.getBoundingClientRect().height+'px':'0px');
  const observer=new ResizeObserver(update);observer.observe(header);window.addEventListener('resize',update);update();
  return()=>{observer.disconnect();window.removeEventListener('resize',update);document.documentElement.style.removeProperty('--header-offset');};
 },[ref]);
}

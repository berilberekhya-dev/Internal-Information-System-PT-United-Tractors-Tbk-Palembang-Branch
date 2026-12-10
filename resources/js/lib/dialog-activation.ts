let installed=false,last:{element:HTMLElement;at:number}|null=null;
export function installDialogActivation(){
 if(installed)return;installed=true;
 document.addEventListener('click',event=>{const element=event.target instanceof Element?event.target.closest('button,a[href],[role="button"]'):null;if(element instanceof HTMLElement)last={element,at:performance.now()};},true);
}
export function dialogOpener(){
 const top=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).at(-1),recent=last;
 if(recent?.element.isConnected&&performance.now()-recent.at<1000&&!recent.element.closest('dialog:not([open])')&&(!top||top.contains(recent.element)))return recent.element;
 return document.activeElement as HTMLElement;
}

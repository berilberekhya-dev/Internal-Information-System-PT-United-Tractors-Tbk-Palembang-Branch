const failedPages=new Set<string>();
export function recordPageLoad(name:string,failed:boolean){if(failed)failedPages.add(name);else failedPages.delete(name);}
export function pageLoadFailed(name:string){return failedPages.has(name);}

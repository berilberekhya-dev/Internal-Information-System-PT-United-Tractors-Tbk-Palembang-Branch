// A new document URL also avoids reusing a failed module load during a manual retry.
export function retryPage(){const url=new URL(location.href);url.searchParams.set('_portal_retry',Date.now().toString(36));location.replace(url.href);}

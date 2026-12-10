export const SECURITY_TIMEOUT_MS=10_000;
export const SECURITY_MAX_AGE_MS=45_000;
export function securityFresh(lastSuccess:number,now:number,online:boolean,failed:boolean){return online&&!failed&&now-lastSuccess<SECURITY_MAX_AGE_MS;}

import messages from './messages.json' with {type:'json'};
export type Locale='id'|'en';
export type Theme='light'|'dark'|'system';
export type FontSize='small'|'medium'|'large';
export type Preferences={theme:Theme;locale:Locale;font_size:FontSize};
let activeLocale:Locale='id';
export function setLocale(locale:Locale){activeLocale=locale;}
export function getLocale(){return activeLocale;}
export function t(text:string,parameters:Record<string,string|number>={}):string{
 const translated=activeLocale==='en'?(messages as Record<string,string>)[text]??text:text;
 return translated.replace(/:([a-zA-Z_]+)/g,(match,key)=>String(parameters[key]??match));
}
export function formatLocale(){return activeLocale==='en'?'en-GB':'id-ID';}
export function notificationText(payload:{title:string;body:string;title_key?:string;body_key?:string;parameters?:Record<string,string|number>},part:'title'|'body'){
 const key=part==='title'?payload.title_key:payload.body_key;
 return key?t(key,payload.parameters):payload[part];
}

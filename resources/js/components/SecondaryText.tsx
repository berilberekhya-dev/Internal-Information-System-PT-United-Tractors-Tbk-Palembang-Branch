import {t} from '../lib/i18n';

// Long editorial descriptions can be expanded; operational evidence stays visible.
export default function SecondaryText({text}:{text:string}){
 if(text.length<=240)return <p className="preline">{text}</p>;
 return <div className="secondary-text"><p className="secondary-text-wide preline">{text}</p><div className="secondary-text-compact"><p className="preline">{text.slice(0,240).trimEnd()}…</p><details className="record-more"><summary>{t('Informasi lainnya')}</summary><p className="preline">{text}</p></details></div></div>;
}

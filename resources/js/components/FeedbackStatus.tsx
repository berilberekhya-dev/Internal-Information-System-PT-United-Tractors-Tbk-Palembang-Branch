import {Badge} from './UI';
export default function FeedbackStatus({status,label}:{status:string;label:string}){
 return <span className="feedback-status" data-status={status}><Badge value={status}>{label}</Badge></span>;
}

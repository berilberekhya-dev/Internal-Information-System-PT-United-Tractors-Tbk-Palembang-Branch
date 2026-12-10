import {createContext,useContext} from 'react';
import type {Notification} from '../types';
type NotificationState={items:Notification[];count:number;refresh:()=>Promise<void>;read:(n:Notification)=>Promise<void>;open:(n:Notification)=>void;failed:boolean};
export const NotificationContext=createContext<NotificationState>({items:[],count:0,refresh:async()=>{},read:async()=>{},open:()=>{},failed:false});
export const useNotifications=()=>useContext(NotificationContext);

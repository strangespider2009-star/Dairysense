'use client';
import {createContext,useContext} from 'react';
import hindi from './hi.json';
export type Language='EN'|'हिंदी';
export const LanguageContext=createContext<Language>('EN');
const dict:Record<string,string>=hindi;
export function translate(language:Language,value:string):string{
 if(language==='EN')return value;
 if(Object.prototype.hasOwnProperty.call(dict,value))return dict[value];
 const minutes=value.match(/^(\d+) min ago$/);if(minutes)return minutes[1]+' मिनट पहले';
 const hours=value.match(/^(\d+) hr ago$/);if(hours)return hours[1]+' घंटे पहले';
 return value;
}
export function useT(){const language=useContext(LanguageContext);return (value:string)=>translate(language,value);}
export function LocalizedText({text}:{text:string}){const t=useT();return <>{t(text)}</>;}

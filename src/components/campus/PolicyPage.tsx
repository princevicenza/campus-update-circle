import {Shell} from '@/components/Shell';
import {PageIntro} from './Forms';
export function PolicyPage({title,intro,sections}:{title:string;intro:string;sections:{title:string;text:string}[]}){return <Shell><div className="campus-container max-w-3xl"><PageIntro title={title} description={intro}/><div className="space-y-8">{sections.map(s=><section key={s.title}><h2 className="text-xl">{s.title}</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{s.text}</p></section>)}</div></div></Shell>;}

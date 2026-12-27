import {dayKey,dayInfo,localTime,addDays} from './activity.js';
export const defaults={id:'main',start:'22:00',end:'07:00',daily:true,missed:false,lecture:false,weekly:false,award:false};
export function reminder(stats,settings,prefs,awards,now){
  if(!prefs||prefs.deleted||!dayInfo(stats,stats.today).scheduled)return;
  const time=localTime(now,stats.zone),{start,end}=prefs;
  if(start<end?time>=start&&time<end:time>=start||time<end)return;
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const delay=minutes(time)-minutes(settings.time);
  if(delay<0||delay>=15)return;
  const previous=addDays(stats.today,-1);
  const message=(kind,title,body)=>({kind,title,body,day:stats.today});
  const recent=awards.find(a=>a.at>now-86400000&&dayKey(a.at,stats.zone)===stats.today);
  if(prefs.award&&recent)return message('award','Achievement unlocked · '+recent.name,'Bit unlocked '+recent.wear+'.');
  if(prefs.weekly&&new Date(stats.today+'T00:00Z').getUTCDay()===0)
    return message('weekly','Your week with Bit',Math.floor(stats.weekMs/60000)+' minutes of study and '+stats.weekCompleted+' completed items this week.');
  if(stats.dailyMet)return;
  if(prefs.lecture&&stats.plans.some(p=>p.status==='missed'&&p.end>now-86400000))
    return message('lecture','Bit saved your place','There’s a planned lecture you can revisit.');
  if(prefs.missed&&dayInfo(stats,previous).status==='missed'&&dayInfo(stats,stats.today).status!=='active')
    return message('missed','Bit misses you','I saved your place. Let’s continue whenever you’re ready.');
  if(prefs.daily)return message('daily','Bit is ready!','Our next computer science adventure is waiting.');
}

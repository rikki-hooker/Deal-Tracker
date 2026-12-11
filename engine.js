const excluded=v=>['waived','not applicable','n/a'].includes(String(v).toLowerCase());
const no=v=>v===false||String(v).toLowerCase()==='no';
function applicable(i,v){
 if((i>=6&&i<=24||i===58||i===59)&&v[3]==='Buyer')return false;
 if([42,43].includes(i)&&no(v[41]))return false;
 if([36,37].includes(i)&&no(v[35]))return false;
 if([45,46,47,48].includes(i)&&no(v[44]))return false;
 if([50,51].includes(i)&&no(v[49]))return false;
 if([53,54].includes(i)&&(String(v[53]).toLowerCase()==='no'||excluded(v[52])))return false;
 return true;
}
function progress(fields,v){let done=0,total=0,review=0;fields.forEach((f,i)=>{if(f.kind!=='task'||!applicable(i,v)||excluded(v[i]))return;total++;if(v[i]===true||v[i]==='Completed')done++;if(v[i]==null)review++;});return {done,total,review,percent:total?Math.round(100*done/total):null};}
if(typeof module!=='undefined')module.exports={progress,applicable};
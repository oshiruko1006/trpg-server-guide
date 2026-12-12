(function(){
'use strict';
const R=window.React,h=R.createElement;
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/g,'');
class Scenario extends R.Component{
 constructor(p){super(p);this.state={items:[],query:'',open:false,error:false};}
 componentDidMount(){fetch('/data/scenarios.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(items=>{if(!this.dead)this.setState({items})}).catch(()=>{if(!this.dead)this.setState({error:true})});}
 componentWillUnmount(){this.dead=true}
 render(){const s=this.state,p=this.props,chosen=s.items.find(x=>x.slug===p.value),q=norm(s.query),items=s.items.filter(x=>!q||[x.title,x.reading,x.author].some(v=>norm(v).includes(q)));
 return h('div',{className:'pl-admin','data-recruitment-scenario-selected':String(!!p.value)},h('div',{className:'pl-admin-scenario-selected'},h('span',null,chosen?.title||p.value||'選択なし'),h('button',{type:'button',onClick:()=>p.onChange('')},'解除')),h('input',{type:'search',value:s.query,placeholder:'シナリオ名・読み・作者で検索',onFocus:()=>this.setState({open:true}),onChange:e=>this.setState({query:e.target.value,open:true})}),s.error?h('p',null,'シナリオ一覧を取得できません。'):null,s.open?h('div',{className:'pl-admin-scenario-picker'},h('button',{type:'button',onClick:()=>this.setState({open:false})},'閉じる'),h('div',{className:'pl-admin-scenario-results'},...items.map(x=>h('button',{type:'button',key:x.slug,'aria-pressed':x.slug===p.value,onClick:()=>{p.onChange(x.slug);this.setState({open:false,query:''})}},x.title)))):null);}
}
class Share extends R.Component{
 render(){const m=location.hash.match(/\/collections\/recruitment\/entries\/([^/?#]+)/);const slug=m&&m[1].replace(/\.json$/,'');const url=slug&&/^[a-z0-9-]+$/.test(slug)?'https://trpg-server-guide.pages.dev/recruitment/'+slug+'/':'';
 return h('div',{className:'pl-admin'},url?h('div',{className:'pl-admin-link'},h('input',{readOnly:true,value:url,onFocus:e=>e.target.select()}),h('button',{type:'button',onClick:()=>navigator.clipboard.writeText(url).catch(()=>window.prompt('共有URLをコピーしてください',url))},'URLをコピー'),h('p',null,'公開処理完了後に閲覧できます。')):h('p',null,'新規保存後、編集画面を開くと共有URLが表示されます。'));}
}

const presets={
 people:['1人','2人','3人','4人','5人','6人','若干名'],
 schedule:['日程すり合わせ','要相談','未定','平日夜','土日祝','長期日程'],
 format:['ボイスセッション','テキストセッション','半テキストセッション','要相談'],
 system:['CoC6版','CoC7版','エモクロアTRPG','マーダーミステリー','その他TRPG'],
 duration:['1時間','2時間','3時間','4時間','5時間','6時間','7時間','8時間','10時間','12時間','短編','中編','長編','超長編','要相談']
};
const dateKind=k=>k==='schedule';
function dateValue(v){
 const m=String(v||'').match(/^(\d{4})[-年](\d{1,2})[-月](\d{1,2})日?$/);
 if(!m)return '';
 const iso=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
 const d=new Date(iso+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===iso?iso:'';
}
function formatDate(v){const iso=dateValue(v);if(!iso)return '';const [y,m,d]=iso.split('-');return y+'年'+Number(m)+'月'+Number(d)+'日';}
function formatWeekday(v){const iso=dateValue(v);return iso?formatDate(iso)+'（'+'日月火水木金土'[new Date(iso+'T00:00:00Z').getUTCDay()]+'）':'';}
function scheduleDates(v){const parts=String(v||'').trim().split(/[、，,／\n]+/).map(x=>dateValue(x.trim()));return parts.length&&parts.every(Boolean)?[...new Set(parts)].sort():[];}
function modeFor(v,k){return v?(presets[k]||[]).includes(v)?'preset':dateKind(k)&&scheduleDates(v).length?'date':'custom':dateKind(k)?'date':'blank';}
class Choice extends R.Component{
 constructor(p){super(p);this.state={mode:null};}
 render(){
  const p=this.props,k=p.field?.get?.('choice_kind')||'',v=String(p.value||''),opts=presets[k]||[],canDate=dateKind(k);
  if(k==='deadline')return renderDeadline(p);
  const mode=this.state.mode||modeFor(v,k);
  const chosen=mode==='preset'&&opts.includes(v)?v:mode==='date'?'__date':mode==='custom'?'__custom':'';
  const select=e=>{
   const x=e.target.value;
   if(x==='__date'){this.setState({mode:'date'});return;}
   if(x==='__custom'){this.setState({mode:'custom'});return;}
   this.setState({mode:x?'preset':'blank'});p.onChange(x);
  };
  return h('div',{className:'pl-admin-field recruitment-choice-control'},
   h('select',{id:p.forID,value:chosen,onChange:select,'aria-label':p.field?.get?.('label')||'選択'},
    h('option',{value:''},k==='system'||k==='duration'?'未設定（シナリオから引用）':'未設定'),
    ...opts.map(x=>h('option',{key:x,value:x},x)),
    canDate?h('option',{value:'__date'},'カレンダーから日付を選択（複数可）'):null,
    h('option',{value:'__custom'},'その他・自由入力')),
   mode==='date'?h(ScheduleCalendar,{value:v,onChange:p.onChange}):null,
   mode==='custom'?h('label',{className:'recruitment-custom-wrap'},h('span',null,'自由入力'),h('input',{className:'recruitment-custom-input',type:'text',value:v,onChange:e=>p.onChange(e.target.value),placeholder:k==='schedule'?'例：2027年4〜5月、複数日程など':'内容を入力','aria-label':'自由入力'})):null
  );
 }
}
class ScheduleCalendar extends R.Component{
 constructor(p){super(p);const first=scheduleDates(p.value)[0],now=new Date();this.state={open:false,year:first?Number(first.slice(0,4)):now.getFullYear(),month:first?Number(first.slice(5,7))-1:now.getMonth()};}
 move(n){this.setState(s=>{const next=new Date(0);next.setFullYear(s.year,s.month+n,1);return {year:next.getFullYear(),month:next.getMonth()};});}
 render(){
  const p=this.props,v=String(p.value||''),dates=scheduleDates(v),{open,year,month}=this.state;
  const save=next=>p.onChange([...new Set(next)].sort().map(formatDate).join('、'));
  const first=new Date(year,month,1).getDay(),count=new Date(year,month+1,0).getDate();
  const pad=n=>String(n).padStart(2,'0');
  const days=Array.from({length:Math.ceil((first+count)/7)*7},(_,i)=>{const day=i-first+1;if(day<1||day>count)return h('span',{key:'blank-'+i,'aria-hidden':true});const iso=String(year).padStart(4,'0')+'-'+pad(month+1)+'-'+pad(day),selected=dates.includes(iso);return h('button',{key:iso,type:'button','aria-label':formatWeekday(iso),'aria-pressed':selected,onClick:()=>save(selected?dates.filter(x=>x!==iso):[...dates,iso])},day);});
  return h('div',{className:'pl-admin-field recruitment-multi-dates'},
   h('button',{type:'button',className:'recruitment-calendar-toggle','aria-expanded':open,onClick:()=>this.setState({open:!open})},open?'カレンダーを閉じる':'カレンダーを開く（'+dates.length+'日選択中）'),
   open?h('div',{className:'recruitment-calendar'},
    h('div',{className:'recruitment-calendar-nav'},h('button',{type:'button','aria-label':'前の月',onClick:()=>this.move(-1)},'‹'),h('strong',{'aria-live':'polite'},year+'年'+(month+1)+'月'),h('button',{type:'button','aria-label':'次の月',onClick:()=>this.move(1)},'›')),
    h('div',{className:'recruitment-calendar-grid'},...['日','月','火','水','木','金','土'].map(x=>h('span',{key:x,className:'recruitment-calendar-week'},x)),...days),
    h('p',{className:'pl-admin-status'},'日付をタップして選択・解除（'+dates.length+'日）')):null,
   dates.length?h('div',{className:'recruitment-calendar-selected'},dates.map(formatWeekday).join('\n')):null,
   v&&!dates.length?h('p',{className:'pl-admin-status'},'現在の値：'+v+'（日付を選ぶまで保持されます）'):null);
 }
}
function renderDeadline(p){
  const v=String(p.value||''),iso=dateValue(v);
  return h('div',{className:'pl-admin recruitment-date-control'},
   h('div',{className:'recruitment-date-row'},
    h('div',{className:'recruitment-date-input'},
     h('input',{id:p.forID,type:'date',value:iso,'aria-label':'募集締切の日付',onChange:e=>p.onChange(formatDate(e.target.value))}),
     !iso?h('span',{className:'recruitment-date-placeholder','aria-hidden':true},'日付を選択'):null),
    v?h('button',{type:'button',onClick:()=>p.onChange(''),'aria-label':'募集締切をクリア'},'クリア'):null),
   v&&!iso?h('p',{className:'pl-admin-status'},'以前の設定：'+v+'（日付を選択するかクリアできます）'):null
  );
}
function memberRows(value){
 const raw=value&&typeof value.toJS==='function'?value.toJS():value;
 if(Array.isArray(raw))return raw.map(x=>({role:['KP','PL'].includes(x?.role)?x.role:'',name:String(x?.name??''),url:String(x?.url??'')}));
 const s=String(raw??'').trim();if(!s)return [];
 const parts=s.split(/(?:[／/\n]\s*|\s+)(?=(?:KP|PL)\s*[:：])/i);
 return parts.flatMap(part=>{const m=part.trim().match(/^(KP|PL)\s*[:：]\s*([\s\S]*)$/i);return m?m[2].split(/[、，,]/).map(name=>({role:m[1].toUpperCase(),name:name.trim(),url:''})).filter(x=>x.name):[{role:'',name:part.trim(),url:''}];});
}

class Members extends R.Component{
 render(){
  const p=this.props,rows=memberRows(p.value);
  const save=next=>p.onChange(next);
  const edit=(i,k,v)=>save(rows.map((r,j)=>j===i?{...r,[k]:v}:r));
  return h('div',{className:'recruitment-members-editor'},
   ...rows.map((r,i)=>h('div',{className:'recruitment-member-input-row',key:i},
    h('select',{value:r.role,'aria-label':'参加区分 '+(i+1),onChange:e=>edit(i,'role',e.target.value)},h('option',{value:''},'—'),h('option',{value:'KP'},'KP'),h('option',{value:'PL'},'PL')),
    h('input',{type:'text',value:r.name,placeholder:'名前','aria-label':'名前 '+(i+1),onChange:e=>edit(i,'name',e.target.value)}),
    h('input',{type:'text',inputMode:'url',value:r.url,placeholder:'リンク（任意）','aria-label':'リンク '+(i+1),onChange:e=>edit(i,'url',e.target.value)}),
    h('button',{type:'button','aria-label':'メンバー '+(i+1)+' を削除',onClick:()=>save(rows.filter((_,j)=>j!==i))},'×'))),
   h('button',{type:'button',className:'recruitment-member-add',onClick:()=>save([...rows,{role:'PL',name:'',url:''}])},'＋ メンバーを追加'));
 }
}
window.CMS.registerWidget('recruitment_members',Members);

class Deadline extends R.Component{render(){return renderDeadline(this.props)}}
window.CMS.registerWidget('recruitment_date',Deadline);
window.CMS.registerWidget('recruitment_choice',Choice);

window.CMS.registerWidget('recruitment_scenario',Scenario);
window.CMS.registerWidget('recruitment_url',Share);

/* Hide the optional quote control without unmounting it or changing saved values. */
const quoteStyle=document.createElement('style');
quoteStyle.textContent='#nc-root .recruitment-quotes-hidden{display:none!important}';
document.head.appendChild(quoteStyle);
let quoteQueued=false;
function syncQuotes(){
 quoteQueued=false;
 if(!/^#\/?collections\/recruitment(?:\/|$)/.test(location.hash))return;
 const root=document.getElementById('nc-root');if(!root)return;
 for(const label of root.querySelectorAll('label[for]')){
  if(!/^quotes-field-\d+$/.test(label.htmlFor))continue;
  const bar=label.parentElement,control=bar?.parentElement;
  if(!control?.hasAttribute('aria-label')||control.firstElementChild!==bar)continue;
  const scenario=control.parentElement?.querySelector('[data-recruitment-scenario-selected]');
  if(scenario)control.classList.toggle('recruitment-quotes-hidden',scenario.getAttribute('data-recruitment-scenario-selected')!=='true');
 }
}
function scheduleQuotes(){if(!quoteQueued){quoteQueued=true;requestAnimationFrame(syncQuotes);}}
new MutationObserver(scheduleQuotes).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-recruitment-scenario-selected']});
window.addEventListener('hashchange',scheduleQuotes);
scheduleQuotes();
})();

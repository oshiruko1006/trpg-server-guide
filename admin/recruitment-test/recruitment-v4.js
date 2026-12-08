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
 render(){const m=location.hash.match(/\/collections\/recruitment\/entries\/([^/?#]+)/);const slug=m&&m[1].replace(/\.json$/,'');const url=slug&&/^[a-z0-9-]+$/.test(slug)?'https://recruitment-test.trpg-server-guide.pages.dev/recruitment/'+slug+'/':'';
 return h('div',{className:'pl-admin'},url?h('div',{className:'pl-admin-link'},h('input',{readOnly:true,value:url,onFocus:e=>e.target.select()}),h('button',{type:'button',onClick:()=>navigator.clipboard.writeText(url).catch(()=>window.prompt('共有URLをコピーしてください',url))},'URLをコピー'),h('p',null,'公開処理完了後に閲覧できます。')):h('p',null,'新規保存後、編集画面を開くと共有URLが表示されます。'));}
}

const presets={
 people:['1人','2人','3人','4人','5人','6人','若干名','KP 1名','PL 1名','PL 2名','KP・PL 各1名'],
 schedule:['日程すり合わせ','日程固定','要相談','未定','平日夜','土日祝','長期日程'],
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
function modeFor(v,k){return v?(presets[k]||[]).includes(v)?'preset':dateKind(k)&&dateValue(v)?'date':'custom':dateKind(k)?'date':'blank';}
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
    canDate?h('option',{value:'__date'},'カレンダーから日付を選択'):null,
    h('option',{value:'__custom'},'その他・自由入力')),
   mode==='date'?h('div',{className:'pl-admin-field'},h('input',{type:'date',value:dateValue(v),onChange:e=>p.onChange(formatDate(e.target.value)),'aria-label':(p.field?.get?.('label')||'日付')+'の日付'}),v&&!dateValue(v)?h('p',{className:'pl-admin-status'},'現在の値：'+v+'（日付を選ぶまで保持されます）'):null):null,
   mode==='custom'?h('label',{className:'recruitment-custom-wrap'},h('span',null,'自由入力'),h('input',{className:'recruitment-custom-input',type:'text',value:v,onChange:e=>p.onChange(e.target.value),placeholder:k==='schedule'?'例：2027年4〜5月、複数日程など':'内容を入力','aria-label':'自由入力'})):null
  );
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
class Deadline extends R.Component{render(){return renderDeadline(this.props)}}
window.CMS.registerWidget('recruitment_date',Deadline);
window.CMS.registerWidget('recruitment_choice',Choice);

window.CMS.registerWidget('recruitment_scenario',Scenario);
window.CMS.registerWidget('recruitment_url',Share);
})();

/* Collapse the three optional native SNS fields without remounting their widgets. */
(function(){
 const names=['card_title','card_description','card_image'];let active=null,queued=false;
 function clear(){if(!active)return;active.button.remove();active.controls.forEach(c=>c.classList.remove('vanilla-field-group-lead','vanilla-field-group-member','vanilla-field-group-last','vanilla-field-group-folded'));active=null;}
 function refresh(){
  if(!/^#\/?collections\/recruitment\/(?:entries\/|new)/.test(location.hash)){clear();return}
  const controls=names.map(n=>{const label=[...document.querySelectorAll('#nc-root label[for]')].find(x=>new RegExp('^'+n+'-field-\\d+$').test(x.htmlFor));const bar=label?.parentElement,c=bar?.parentElement;return c?.hasAttribute('aria-label')&&c.firstElementChild===bar?c:null});
  if(controls.some(c=>!c)||!controls.every((c,i)=>i===0||controls[i-1].nextElementSibling===c)){clear();return}
  if(!active||active.controls.some((c,i)=>c!==controls[i])||!active.button.isConnected){const open=active?.open||false;clear();const button=document.createElement('button');button.type='button';button.className='vanilla-field-group-toggle';button.innerHTML='<span class="vanilla-field-group-title">SNSリンクカード設定</span><span class="vanilla-field-group-summary">任意・空欄で自動</span><span class="vanilla-field-group-arrow"></span>';controls[0].firstElementChild.appendChild(button);controls[0].classList.add('vanilla-field-group-lead');controls.slice(1).forEach(c=>c.classList.add('vanilla-field-group-member'));controls[2].classList.add('vanilla-field-group-last');active={controls,button,open};button.addEventListener('click',()=>{active.open=!active.open;refresh()});}
  if(controls.some(c=>c.querySelector('[aria-invalid="true"]')||c.firstElementChild?.querySelector('ul li')))active.open=true;
  for(const c of controls)c.classList.toggle('vanilla-field-group-folded',!active.open);
  active.button.setAttribute('aria-expanded',String(active.open));const arrow=active.button.lastElementChild,mark=active.open?'▴':'▾';if(arrow.textContent!==mark)arrow.textContent=mark;
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-invalid']});window.addEventListener('hashchange',schedule);schedule();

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

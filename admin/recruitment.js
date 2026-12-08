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
 render(){const m=location.hash.match(/\/collections\/recruitment\/entries\/([^/?#]+)/);const slug=m&&m[1].replace(/\.json$/,'');const url=slug&&/^[a-z0-9-]+$/.test(slug)?location.origin+'/recruitment/'+slug+'/':'';
 return h('div',{className:'pl-admin'},url?h('div',{className:'pl-admin-link'},h('input',{readOnly:true,value:url,onFocus:e=>e.target.select()}),h('button',{type:'button',onClick:()=>navigator.clipboard.writeText(url).catch(()=>window.prompt('共有URLをコピーしてください',url))},'URLをコピー'),h('p',null,'公開処理完了後に閲覧できます。')):h('p',null,'新規保存後、編集画面を開くと共有URLが表示されます。'));}
}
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

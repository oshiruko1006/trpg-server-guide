window.VanillaRecruitmentRender=function(d,{el,esc,markdown,sectionCard,scenarioGalleryHtml,bindScenarioGallery}){
 const safe=v=>typeof v==='string'&&(/^(?:\/assets\/images\/|https:\/\/)[^\s<>"\\]+$/.test(v))?v:'';
 const arr=v=>Array.isArray(v)?v:[];
 const imgs=v=>arr(v).flatMap(x=>Array.isArray(x)?imgs(x):[safe(typeof x==='object'?x?.image:x)]).filter(Boolean);
 const card=(heading,body,heading_en='',always_open=false)=>String(body||'').trim()?sectionCard({heading,body,heading_en,always_open}):'';
 const facts=rows=>rows.filter(([,v])=>String(v||'').trim()).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('');
 const factCard=(title,en,rows)=>{const r=facts(rows);return r?'<section class="rule-card pl-guide-info"><h2 class="pl-guide-heading"><small>'+en+'</small>'+title+'</h2><dl class="scenario-facts">'+r+'</dl></section>':''};
 const status=d.status||'募集中',open=status==='募集中',q=d.quoted||{};
 const booth=typeof d.booth_url==='string'&&/^https:\/\/booth\.pm\/ja\/items\/\d+$/.test(d.booth_url)?d.booth_url:'';
 const boothImg=safe(d.booth?.image);
 const boothCard=booth?'<a class="recruit-booth" href="'+esc(booth)+'" target="_blank" rel="noopener noreferrer">'+(d.trailer_mode==='booth'&&boothImg?'<img src="'+esc(boothImg)+'" alt="BOOTH商品画像" referrerpolicy="no-referrer">':'')+'<span><small>BOOTH</small><strong>'+esc(d.booth?.title||'シナリオ販売ページ')+'</strong><small>商品ページを見る ↗</small></span></a>':'';
function memberRows(value){
 const raw=value&&typeof value.toJS==='function'?value.toJS():value;
 if(Array.isArray(raw))return raw.map(x=>({role:['KP','PL'].includes(x?.role)?x.role:'',name:String(x?.name??''),url:String(x?.url??'')}));
 const s=String(raw??'').trim();if(!s)return [];
 const parts=s.split(/(?:[／/\n]\s*|\s+)(?=(?:KP|PL)\s*[:：])/i);
 return parts.flatMap(part=>{const m=part.trim().match(/^(KP|PL)\s*[:：]\s*([\s\S]*)$/i);return m?m[2].split(/[、，,]/).map(name=>({role:m[1].toUpperCase(),name:name.trim(),url:''})).filter(x=>x.name):[{role:'',name:part.trim(),url:''}];});
}
 const memberUrl=v=>{try{const u=new URL(String(v||'').trim());return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch(_){return '';}};
 const members=memberRows(d.confirmed_members!=null?d.confirmed_members:[d.confirmed_kp?'KP：'+d.confirmed_kp:'',d.confirmed_pl?'PL：'+d.confirmed_pl:''].filter(Boolean).join('／')).filter(x=>x.name.trim());
 const memberHtml=members.length?'<div><dt>決定済みメンバー</dt><dd class="recruit-member-list">'+members.map(x=>{const url=memberUrl(x.url);return '<span class="recruit-member-row">'+(x.role?'<span class="recruit-member-role">'+esc(x.role)+'：</span>':'')+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.name)+'</a>':esc(x.name))+'</span>';}).join('')+'</dd></div>':'';

 const dateWithWeekday=v=>{const s=String(v||'').trim(),m=s.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);if(!m)return null;const iso=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'),date=new Date(iso+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===iso?s+'（'+'日月火水木金土'[date.getUTCDay()]+'）':null;};
 const scheduleText=v=>{const s=String(v||'');const parts=s.trim().split(/[、，,／\n]+/).map(dateWithWeekday);return parts.every(Boolean)?parts.join('\n'):s;};
 const details=facts([['開催時期・日程',scheduleText(d.schedule)],['想定時間帯',d.session_hours],['セッション形式',d.format],['システム',d.system]])+memberHtml+facts([['募集締切',dateWithWeekday(d.deadline)||d.deadline]]);
 const highlight=(d.role||d.people)?'<div class="recruit-summary-highlight">'+(d.role?'<span>'+esc(d.role)+'</span>':'')+(d.people?'<strong>'+esc(d.people)+'</strong>':'')+'</div>':'';
 const overview=(highlight||details?'<section class="rule-card pl-guide-info recruit-summary"><h2 class="pl-guide-heading"><small>RECRUITMENT DETAILS</small>募集概要</h2>'+highlight+(details?'<dl class="recruit-summary-list">'+details+'</dl>':'')+'</section>':'')+card('募集概要',d.intro,'OVERVIEW',true)+card('募集条件',d.requirements,'REQUIREMENTS',true)+card('注意事項',d.notes,'NOTES',true)+card('応募方法',d.application,'APPLICATION',true);
 const quoted=factCard('シナリオ情報','SCENARIO INFORMATION',[['人数',q.players_display||q.players],['所要時間',q.duration_display||q.duration],['舞台',q.setting],['対象年齢',q.age_rating],['シナリオ形式',q.scenario_type],['新規・継続',q.character_policy],['ロスト率',q.loss_rate],['秘匿HO',q.secret_ho],['PvP',q.pvp]])+card('必須技能',q.required_skills,'',true)+card('推奨技能',q.recommended_skills,'',true)+card('準推奨技能',q.optional_skills,'',true)+card('概要',q.overview,'OVERVIEW',true)+card('あらすじ',q.summary,'STORY',true)+arr(q.handouts).map(x=>card(x.title||'HO',x.body,'',true)).join('');
 const extra=arr(d.tabs).flatMap(t=>arr(t.blocks).map(b=>{const imageLines=imgs(b.images).map(x=>'![添付画像]('+x+')').join('\n');return card(b.heading||t.title||'補足',[b.body,imageLines].filter(Boolean).join('\n\n'),b.heading_en,!!b.always_open)})).join('');
 const overviewBody=overview+extra||'<p class="pl-guide-empty">募集情報は準備中です。</p>';
 const tabs=[{title:'募集概要',body:overviewBody},...(quoted?[{title:'シナリオ情報',body:quoted}]:[])];
 const gallery=imgs(d.display_images);
 el.innerHTML='<div class="pl-guide-title"><small>SESSION RECRUITMENT</small><span class="recruit-status '+(open?'is-active':'')+'">'+esc(status)+'</span><h1>'+esc(d.title)+'</h1><p>'+esc([d.role,d.system,d.format].filter(Boolean).join(' ／ '))+'</p></div>'+scenarioGalleryHtml(gallery,d.title)+boothCard+(quoted?'<div class="pl-guide-tablist" role="tablist" aria-label="募集情報">'+tabs.map((t,i)=>'<button type="button" role="tab" id="recruit-tab-'+i+'" aria-controls="recruit-panel-'+i+'" aria-selected="'+(i===0)+'">'+esc(t.title)+'</button>').join('')+'</div>'+tabs.map((t,i)=>'<div class="pl-guide-tabpanel" role="tabpanel" id="recruit-panel-'+i+'" aria-labelledby="recruit-tab-'+i+'" '+(i?'hidden':'')+'>'+t.body+'</div>').join(''):'<div class="pl-guide-tabpanel">'+overviewBody+'</div>');
 const buttons=[...el.querySelectorAll('[role=tab]')],panels=[...el.querySelectorAll('[role=tabpanel]')];buttons.forEach((b,i)=>b.addEventListener('click',()=>{buttons.forEach((x,j)=>x.setAttribute('aria-selected',String(i===j)));panels.forEach((x,j)=>{x.hidden=i!==j;if(i===j){x.classList.remove('pl-guide-tab-enter');void x.offsetWidth;x.classList.add('pl-guide-tab-enter')}})}));
 el.querySelectorAll('.recruit-booth img').forEach(x=>x.addEventListener('error',()=>x.remove()));
 bindScenarioGallery(el,gallery,d.title);
};
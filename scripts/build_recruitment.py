"""Independent recruitment pages. Only published entries are emitted."""
import html, json, os, re, urllib.request, urllib.parse
from html.parser import HTMLParser

def text(v): return str(v or '').strip()
def esc(v): return html.escape(text(v), quote=True)
def safe_image(v):
    v=text(v)
    if re.fullmatch(r'/assets/images/[^<>"\s\\]+',v) and '..' not in urllib.parse.unquote(v).split('/'): return v
    if re.fullmatch(r'https://[^<>"\s\\]+',v): return v
    return ''
def images(v):
    if isinstance(v,list):
        return [s for x in v for s in images(x)]
    if isinstance(v,dict): return images(v.get('image'))
    s=safe_image(v)
    return [s] if s else []
def booth_url(v):
    try:
        u=urllib.parse.urlsplit(text(v))
        if u.scheme!='https' or u.username or u.password or u.port or not (u.hostname=='booth.pm' or u.hostname.endswith('.booth.pm')): return ''
        m=re.fullmatch(r'/(?:ja/|en/)?items/(\d+)/?',u.path)
        return 'https://booth.pm/ja/items/'+m[1] if m else ''
    except (ValueError,AttributeError): return ''
class Metadata(HTMLParser):
    def __init__(self): super().__init__(); self.meta={}
    def handle_starttag(self,tag,attrs):
        if tag=='meta':
            a=dict(attrs); k=a.get('property') or a.get('name')
            if k in ('og:title','og:image','twitter:image') and a.get('content'): self.meta.setdefault(k,a['content'])
class BoothRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not booth_url(newurl): raise ValueError('non-product redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def booth_metadata(url):
    if not url: return {}
    try:
        opener=urllib.request.build_opener(BoothRedirect())
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; RecruitmentCard/1.0)','Accept':'text/html'})
        with opener.open(req,timeout=4) as res:
            parser=Metadata(); parser.feed(res.read(1024*1024).decode('utf-8','replace'))
        image=safe_image(parser.meta.get('og:image') or parser.meta.get('twitter:image'))
        host=urllib.parse.urlsplit(image).hostname or ''
        if not (host=='pximg.net' or host.endswith('.pximg.net') or host=='booth.pm' or host.endswith('.booth.pm')): image=''
        return {'title':text(parser.meta.get('og:title'))[:300],'image':image}
    except Exception: return {}
def build_recruitment(root,out,scenarios):
    by_slug={s['slug']:s for s in scenarios}
    origin=os.environ.get('CF_PAGES_URL','https://trpg-server-guide.pages.dev').rstrip('/')
    # Production canonical URLs stay stable; preview uses its own origin.
    if os.environ.get('CF_PAGES_BRANCH')=='main': origin='https://trpg-server-guide.pages.dev'
    elif os.environ.get('CF_PAGES_BRANCH')=='recruitment-test': origin='https://recruitment-test.trpg-server-guide.pages.dev'
    cache={}
    for f in sorted((root/'content/recruitment').glob('*.json')):
        d=json.loads(f.read_text(encoding='utf-8'))
        if d.get('published') is not True: continue
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',f.stem): raise ValueError('invalid recruitment slug')
        s=by_slug.get(d.get('scenario'),{})
        d.pop('share_url',None)
        for key in ('card_title','card_description','card_image'): d.pop(key,None)
        d['title']=text(d.get('title')) or text(s.get('title')) or '卓募集'
        d['system']=text(d.get('system')) or text(s.get('system'))
        d['duration']=text(d.get('duration')) or text(s.get('duration_display') or s.get('duration'))
        d['booth_url']=booth_url(d.get('booth_url'))
        if d['booth_url'] and d.get('trailer_mode')=='booth':
            if d['booth_url'] not in cache: cache[d['booth_url']]=booth_metadata(d['booth_url']) if len(cache)<6 else {}
            d['booth']=cache[d['booth_url']]
        else: d['booth']={}
        mode=d.get('trailer_mode')
        d['display_images']=images(d.get('trailers')) if mode=='manual' else images(s.get('trailers') or s.get('trailer'))+images(s.get('trailer_batch')) if mode=='scenario' else []
        fields={'info':['players','players_display','duration','duration_display','setting','age_rating','scenario_type','character_policy','loss_rate','secret_ho','pvp'],'skills':['required_skills','recommended_skills','optional_skills'],'overview':['overview'],'story':['summary'],'ho':['handouts']}
        d['quoted']={k:s[k] for q in (d.get('quotes') or []) for k in fields.get(q,[]) if k in s}
        # SNS metadata always follows current recruitment and selected scenario.
        title='【卓募集】'+(text(s.get('title')) or d['title'])
        description=' ／ '.join(filter(None,[text(d.get(k)) for k in ('status','role','system','people','schedule','session_hours','format')])) or '卓募集の詳細はこちら。'
        image=next(iter(d['display_images']),'') or d['booth'].get('image','')
        if image.startswith('/'): image=origin+image
        url=origin+'/recruitment/'+f.stem+'/'
        imeta=f'<meta property="og:image" content="{esc(image)}"><meta name="twitter:image" content="{esc(image)}">' if image else ''
        target=out/'recruitment'/f.stem; target.mkdir(parents=True,exist_ok=True)
        (target/'recruitment.json').write_text(json.dumps(d,ensure_ascii=False),encoding='utf-8')
        (target/'index.html').write_text(f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><meta name="referrer" content="no-referrer"><title>{esc(title)}</title><meta name="description" content="{esc(description)}"><meta property="og:type" content="website"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{esc(url)}"><meta name="twitter:card" content="{'summary_large_image' if image else 'summary'}"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(description)}">{imeta}<script src="/assets/js/theme.js?v=recruitment-1"></script><link rel="stylesheet" href="/assets/css/style.css?v=theme-1"><link rel="stylesheet" href="/assets/css/pl-guide.css?v=theme-1"><link rel="stylesheet" href="/assets/css/theme.css?v=2"><link rel="stylesheet" href="/assets/css/recruitment.css?v=3"></head><body data-page="recruitment"><main id="content"><p>読み込み中…</p></main><script defer src="/assets/js/recruitment.js?v=10"></script><script defer src="/assets/js/site.js?v=recruitment-1"></script></body></html>''',encoding='utf-8')
    with (out/'_headers').open('a',encoding='utf-8') as f: f.write('\n/recruitment/*\n  X-Robots-Tag: noindex\n  Referrer-Policy: no-referrer\n')

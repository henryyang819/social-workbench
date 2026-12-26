# 用假的 Firebase 測合約和查看範圍。最後應印出 ERR []。資料庫規則要另外用模擬器或在正式網站確認。
import pathlib,sys,tempfile
from datetime import date,timedelta
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent;OUT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp());U=(HERE.parent/'index.html').as_uri()
D=lambda n:(date.today()+timedelta(n)).isoformat()
B,A,N,G='boss@test.com','amy@test.com','new@test.com','dee@test.com'
con=lambda s,e,**k:dict(start=D(s),end=D(e),until=0 if e<0 else 9e15,platforms=['fb','ig'],owner_fb=A,owner_ig=B,owner_th='',skip_fb='1',skip_ig='1',skip_th='',designer=G,ahead=2,quota=8,budget=None)|k
with sync_playwright() as p:
  b=p.chromium.launch();er=[]
  def ok(n,v):print('ok ' if v else 'BAD',n);v or er.append(n)
  def new(role,docs,w=390):
    g=b.new_context(viewport={'width':w,'height':800}).new_page();g.set_default_timeout(4000);g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file') else r.abort())
    g.add_init_script(path=str(HERE/'mock-firebase.js'));g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(200)
    g.evaluate("d=>{for(const k in d)__S.set(k,d[k])}",{f'members/{B}':dict(name='我',role=role),f'members/{A}':dict(name='Amy',role='editor'),f'members/{N}':dict(name='新人',role='editor'),f'members/{G}':dict(name='Dee',role='design'),**docs});g.click('[data-a=login]');g.wait_for_timeout(400);return g
  def tab(g,h):g.evaluate(f"location.hash='{h}'");g.wait_for_timeout(120)
  S=lambda g,k:g.evaluate("k=>__S.get(k)",k)
  post=lambda t,d,pf='fb',**k:dict(title=t,client='a',date=d,platforms=[pf],status='copy',owner=A if pf=='fb' else B,designer=G,images=[],copy='x')|k
  # 舊資料：主管登入時補上查看範圍
  g=new('lead',{'clients/a':dict(name='甲店',platforms=['fb','ig'],owner_fb=A,owner_ig=B,designer=G,ahead=2),'posts/old':post('去年的',D(-400),status='done'),'posts/f1':post('進行中',D(10)),'posts/i1':post('IG 的',D(12),'ig'),'posts/x':post('空窗',D(-150),status='done'),f'metrics/a_{D(0)[:7]}_fb':dict(client='a',month=D(0)[:7],platform='fb',reach=5)})
  ok('舊貼文補上查看範圍',S(g,'posts/old')['see']==[A,G] and set(S(g,'posts/i1')['see'])=={B,G} and set(S(g,'clients/a')['see'])=={A,B,G} and A in S(g,f'metrics/a_{D(0)[:7]}_fb')['see'])
  tab(g,'clients');ok('提醒建立合約','還沒有合約期間' in g.inner_text('#view'));g.click('[data-a=client][data-id=a]');g.click('#cons [data-a=con]');ok('帶入原本設定',g.input_value('#f-owner_fb')==A and g.input_value('#f-ahead')=='2')
  g.fill('#f-start',D(-500));g.fill('#f-end',D(-600));g.click('[data-a=save]');ok('結束不能早於開始','不能早於' in g.inner_text('#toast'));g.fill('#f-end',D(-300));g.click('[data-a=save]');ok('補登舊合約會先確認','不能再改' in g.inner_text('#toast') and not S(g,'clients/a').get('contracts'));g.click('[data-a=save]');g.wait_for_timeout(300);ok('存好回到顧客資料並列出合約','已結束' in g.inner_text('#cons'))
  g.fill('#f-contact','王先生');g.click('#cons [data-a=con]');ok('基本資料沒存會提醒','還沒儲存' in g.inner_text('#toast') and g.is_visible('#f-contact'));g.fill('#f-contact','');g.click('#cons [data-a=con]:not([data-id])');ok('續約帶入上一份並接續日期',g.input_value('#f-start')==D(-299) and g.input_value('#f-end')=='' and g.input_value('#f-designer')==G);g.fill('#f-start',D(-310));g.fill('#f-end',D(20));g.click('[data-a=save]');ok('重疊會擋','重疊' in g.inner_text('#toast'));g.fill('#f-start',D(-30));g.fill('#f-gv_fb','35000');g.fill('#f-gf_fb','2500');ok('只列出委託平台的目標',not g.is_visible('#f-gv_th'));g.click('[data-a=save]');g.wait_for_timeout(400)
  ok('合約目標存好',any(k.get('gv_fb')==35000 and k.get('gf_fb')==2500 and k.get('gv_ig') is None for k in S(g,'clients/a')['contracts'].values()) and '目標每月瀏覽數 35,000、追蹤 2,500' in g.inner_text('#cons'))
  c=S(g,'clients/a');K={k['start']:i for i,k in c['contracts'].items()};ok('兩份合約，貼文依日期歸位',len(K)==2 and S(g,'posts/old')['contract']==K[D(-500)] and S(g,'posts/f1')['contract']==K[D(-30)] and S(g,'posts/x')['contract']=='' and not c.get('sync'))
  ok('齒輪裡列出全部合約，舊的不能編輯',g.locator('#cons .pp').count()==2 and g.locator('#cons [data-id]').count()==1);g.evaluate("document.querySelector('#toast').hidden=true");g.screenshot(path=OUT/'gear.png');g.click('#dlg [data-a=close]');g.screenshot(path=OUT/'cards.png');ok('三顆按鈕在同一列',g.evaluate("new Set([...document.querySelectorAll('.acts button')].map(b=>b.offsetTop)).size===1&&[...document.querySelectorAll('.acts button')].every(b=>b.scrollWidth<=b.clientWidth)&&document.querySelectorAll('.acts button').length===3"));g.click('[data-a=copen]');g.wait_for_timeout(150);ok('帳號現況','本月累計瀏覽數' in g.inner_text('#view'))
  s=g.inner_text('#view');ok('頁面以合約呈現',all(x in s for x in('已結束','快到期','沒有合約','不在任何合約期間 1')) and g.evaluate("document.documentElement.scrollWidth<=innerWidth"));g.evaluate("scrollTo(0,0)");g.evaluate("document.querySelector('#toast').hidden=true");g.screenshot(path=OUT/'contracts.png',full_page=True)
  g.click('[data-a=client]');g.click(f'[data-a=con][data-id="{K[D(-30)]}"]');g.select_option('#f-owner_fb',N);g.click('[data-a=save]');g.wait_for_timeout(400)
  q=S(g,'posts/f1');ok('換小編：未發布的交給新人',q['owner']==N and N in q['see'] and A not in q['see']);q=S(g,'posts/old');ok('換小編：新人看得到以前的，原小編也還看得到',N in q['see'] and A in q['see'] and q['owner']==A);ok('IG 不受影響',N not in S(g,'posts/i1')['see'])
  g.evaluate("()=>firebase.firestore().doc('clients/a').update({sync:{con:'x',from:{}}})");g.evaluate("()=>firebase.firestore().doc('posts/f1').update({see:[]})");keep=g.evaluate("()=>Object.fromEntries([...__S].filter(x=>!x[0].startsWith('members')))");g=new('lead',keep);ok('中斷後下次登入接著整理',N in S(g,'posts/f1')['see'] and not S(g,'clients/a').get('sync'))
  # 主管也不能改已結束的合約
  g=new('lead',{'clients/a':dict(name='甲店',see=[A,B,G],contracts=dict(old=con(-500,-300),cur=con(-30,20,gv_fb=35000,gf_fb=2500))),f'metrics/a_{D(0)[:7]}_fb':dict(client='a',month=D(0)[:7],platform='fb',views=66160,fans=1651,see=[A]),'posts/ended':post('舊合約 FB',D(-400),contract='old',see=[A],status='done'),'posts/now':post('現在的',D(3),contract='cur',see=[A,G])});tab(g,'clients');ok('卡片不列追蹤數','1,651' not in g.inner_text('#view'));g.click('[data-a=copen]');g.wait_for_timeout(100);s=g.inner_text('#view');ok('顯示和目標的差距','還差 849' in s and '超過 31,160' in s)
  tab(g,'report');s=g.inner_text('.rep');ok('月報顯示目標','還差 849' in s and '超過 31,160' in s);tab(g,'clients');g.wait_for_timeout(100)
  if g.locator('[data-a=copen]').count():g.click('[data-a=copen]');g.wait_for_timeout(100)
  ok('到期後仍可更新成效',g.locator('[data-a=perf]').count()==1 and g.locator('[data-a=con]').count()==0);g.click('.con:has-text("已結束") summary');g.click('[data-a=post][data-id=ended]');g.wait_for_timeout(100);g.screenshot(path=OUT/'lead-locked.png')
  ok('主管也不能改舊貼文',g.is_disabled('#f-copy') and not any(g.locator(x).is_visible() for x in('[data-a=save]','#dlg [data-a=del]','#msg','.up')) and g.locator('#now [data-st]').count()==0 and '只能看' in g.inner_text('#warn') and '平台' not in g.inner_text('#warn'));g.click('[data-a=close]');ok('主管可以直接關',not g.evaluate("document.querySelector('#dlg').open"))
  g.click('[data-a=post][data-id=now]');g.fill('#f-date',D(-400));g.click('#dlg [data-a=save]');ok('貼文不能移進舊合約','已經結束的合約' in g.inner_text('#toast') and S(g,'posts/now')['date']==D(3));g.evaluate("document.querySelector('#toast').hidden=true");g.fill('#f-date',D(3));g.click('[data-a=close]')
  g.click('[data-a=plan]');g.fill('#f-d0',D(-400));g.fill('#f-t0','補登');g.check('#f-p-fb');g.click('[data-a=save]');ok('不能在舊合約排主題','換一天' in g.inner_text('#toast'))
  # 小編
  P={'clients/a':dict(name='甲店',see=[A,B,G],contracts=dict(old=con(-500,-300),cur=con(-30,60))),'clients/z':dict(name='別人的店',see=[A],contracts=dict(c=con(-30,60,owner_ig=A))),'posts/mine':post('我的 IG',D(5),'ig',contract='cur',see=[B,G],status='check'),'posts/his':post('同店 FB',D(5),contract='cur',see=[A,G]),'posts/ended':post('舊合約 IG',D(-400),'ig',contract='old',see=[B],status='check'),'posts/dee':post('指派美工',D(6),contract='cur',see=[A,B],designer=B,cn='甲店')}
  g=new('editor',{k:v for k,v in P.items() if k!='posts/dee'});s=g.inner_text('#view');ok('已結束合約不留在待辦','我的 IG' in s and '舊合約 IG' not in s);tab(g,'board');s=g.inner_text('#view');ok('小編只看到自己平台','我的 IG' in s and '同店 FB' not in s);tab(g,'clients');ok('看不到別人的顧客','甲店' in g.inner_text('#view') and '別人的店' not in g.inner_text('#view') and g.locator('[data-a=con]').count()==0)
  g.click('[data-a=copen]');g.wait_for_timeout(100);g.click('.con:has-text("已結束") summary');ok('看得到舊合約','只能看' in g.inner_text('#view'));g.screenshot(path=OUT/'editor.png',full_page=True);g.click('[data-a=post][data-id=ended]');g.wait_for_timeout(100)
  ok('舊合約不能改',g.is_disabled('#f-copy') and not g.is_visible('[data-a=save]') and not g.is_visible('#msg') and g.locator('#now [data-st]').count()==0 and '只能看' in g.inner_text('#warn'));g.screenshot(path=OUT/'locked.png');g.click('[data-a=close]');ok('可以直接關',not g.evaluate("document.querySelector('#dlg').open"))
  g.click('[data-a=post][data-id=mine]');g.wait_for_timeout(100);ok('現有合約可以改，免審照合約',g.is_enabled('#f-copy') and g.is_visible('[data-a=save]'));g.fill('#f-date',D(300));g.wait_for_timeout(50);ok('日期不在合約內會提醒','不在合約期間' in g.inner_text('#dlg'));g.click('[data-a=save]');g.wait_for_timeout(150);ok('改日期會重算合約',S(g,'posts/mine')['contract']=='')
  # 美工
  g=new('design',P|{'posts/mine':P['posts/mine']|dict(see=[A])}|{'posts/ended':P['posts/ended']|dict(see=[A])}|{'clients/a':P['clients/a']|dict(see=[A])});tab(g,'board');s=g.inner_text('#view');ok('美工只看被指派的貼文','指派美工' in s and '同店 FB' not in s and '甲店' in s);ok('美工沒有顧客、月報和新增貼文',not g.is_visible('nav a[href="#clients"]') and not g.is_visible('nav a[href="#report"]') and not g.is_visible('#np'));g.click('[data-a=post]');g.wait_for_timeout(100);g.fill('#msg','收到');g.click('[data-a=say]');g.wait_for_timeout(100);ok('美工可以留言','收到' in g.inner_text('#msgs'))
  g=new('design',{});ok('沒被指派時有說明','沒有指派給你的工作' in g.inner_text('#view'))
  g=new('ads',P);tab(g,'clients');ok('廣告投手看得到顧客，看不到貼文','我的 IG' not in g.content() and '同店 FB' not in g.content() and '別人的店' in g.inner_text('#view'))
  print('ERR',er);assert not er,er

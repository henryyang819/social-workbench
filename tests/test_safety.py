# 用假的 Firebase 測：草稿、同時編輯、留言、刪除權限、備份、登入提示。最後應印出 ERR []。
import json,pathlib
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent
U=(HERE.parent/'index.html').as_uri()
with sync_playwright() as p:
  b=p.chromium.launch();er=[]
  def new(ua=None):
    c=b.new_context(viewport={'width':390,'height':800},accept_downloads=True,**({'user_agent':ua} if ua else {}));g=c.new_page()
    g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob')) else r.abort())
    g.add_init_script(path=str(HERE/'mock-firebase.js'));g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(200);g.set_default_timeout(4000);return g
  def seed(g,role='lead'):
    g.evaluate("""r=>{const s=(k,v)=>__S.set(k,v);s('members/boss@test.com',{name:'老闆',role:r});s('members/amy@test.com',{name:'Amy',role:'editor'});s('clients/a',{name:'甲',platforms:['fb'],owner:'amy@test.com',see:['amy@test.com','boss@test.com']});s('posts/p1',{see:['amy@test.com','boss@test.com'],title:'貼文一',client:'a',status:'copy',platforms:['fb','ig'],copy:'原文',brief:'說明',date:'2099-01-01',images:[{id:'f1',th:''}]});s('files/f1',{data:'data:image/jpeg;base64,AAAA',post:'p1'});s('posts/p1/comments/c1',{by:'amy@test.com',text:'嗨',at:1});s('metrics/a_2026-01_fb',{client:'a',month:'2026-01',platform:'fb',reach:5})}""",role)
    g.click('[data-a=login]');g.wait_for_timeout(200)
  def tab(g,h):g.evaluate(f"location.hash='{h}'");g.wait_for_timeout(100)
  def op(g):tab(g,'board');g.click('[data-a=post][data-id=p1]');g.wait_for_timeout(100)
  def other(g,d):g.evaluate("d=>firebase.firestore().doc('posts/p1').update(d)",d);g.wait_for_timeout(100)
  P=lambda g:g.evaluate("__S.get('posts/p1')")
  opened=lambda g:g.evaluate("document.querySelector('#dlg').open")
  def ok(n,v):print('ok ' if v else 'BAD',n);v or er.append(n)

  g=new();seed(g);op(g)
  other(g,{'brief':'同事改的說明'});ok('沒動過的欄位會跟著更新',g.input_value('#f-brief')=='同事改的說明')
  g.fill('#f-copy','我的版本');other(g,{'copy':'同事的版本'});g.click('[data-a=save]');g.wait_for_timeout(100)
  ok('撞到時先不存',P(g)['copy']=='同事的版本' and '同事的版本' in g.inner_text('#warn'))
  ok('提示看得到',g.evaluate("(()=>{const r=document.querySelector('#toast').getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#toast')})()"))
  g.click('#now [data-st=review]');g.wait_for_timeout(100);ok('撞到時也不換階段',P(g)['status']=='copy')
  g.click('[data-a=mine]');g.click('[data-a=save]');g.wait_for_timeout(100);ok('留我的',P(g)['copy']=='我的版本' and not opened(g))
  op(g);g.fill('#f-copy','又改');other(g,{'copy':'同事二版'});g.click('[data-a=save]');g.click('[data-a=theirs]');ok('改用同事的',g.input_value('#f-copy')=='同事二版')
  g.click('[data-a=save]');g.wait_for_timeout(100);ok('存檔後關閉',P(g)['copy']=='同事二版' and not opened(g))
  op(g);g.fill('#f-copy','我三');g.select_option('#f-owner','boss@test.com');g.click('#f-p-ig');other(g,{'copy':'他三','owner':'amy@test.com','platforms':['ig']});g.click('[data-a=save]')
  g.click('[data-a=mine][data-f=copy]');g.click('[data-a=theirs][data-f=owner]');g.click('[data-a=theirs][data-f=platforms]');g.click('[data-a=save]');g.wait_for_timeout(100);q=P(g);ok('多個欄位各自選',(q['copy'],q['owner'],q['platforms'])==('我三','amy@test.com',['ig']))
  op(g);g.fill('#msg','還沒送出');g.click('[data-a=close]');ok('留言沒送出會攔下',opened(g))
  g.fill('#f-title','新主題');g.click('[data-a=save]');g.wait_for_timeout(100);ok('存檔不會吃掉留言',opened(g) and g.input_value('#msg')=='還沒送出' and P(g)['title']=='新主題')
  g.click('[data-a=say]');g.wait_for_timeout(100);g.click('[data-a=close]');ok('留言送出後可關閉',not opened(g))
  # 重新整理：假資料庫會清空，所以重新放資料
  op(g);g.fill('#f-copy','打到一半');g.fill('#msg','留言一半');g.reload(wait_until='domcontentloaded');g.wait_for_timeout(200);seed(g);g.wait_for_timeout(100)
  ok('重新整理後列出草稿','貼文一' in g.inner_text('#drafts'));g.click('#drafts button');g.wait_for_timeout(100)
  ok('草稿帶回來',g.input_value('#f-copy')=='打到一半' and g.input_value('#msg')=='留言一半' and P(g)['copy']=='原文')
  other(g,{'copy':'重整期間同事改'});g.click('[data-a=save]');g.wait_for_timeout(100);ok('草稿也會檢查同事的修改',P(g)['copy']=='重整期間同事改')
  g.click('[data-a=close]');g.click('[data-a=drop]');ok('放棄後草稿清掉',not g.is_visible('#drafts') and not g.evaluate("Object.keys(localStorage).some(k=>k.startsWith('draft|'))"))
  g.click('#np');g.fill('#f-title','新的一篇');g.reload(wait_until='domcontentloaded');g.wait_for_timeout(200);seed(g);g.click('#drafts button');ok('新貼文草稿',g.input_value('#f-title')=='新的一篇')
  g.select_option('#f-client','a');ok('只委託一個平台時自動選好',g.is_checked('#f-p-fb') and g.locator('#pfs input').count()==1 and g.input_value('#f-owner')=='amy@test.com');g.click('[data-a=save]');g.wait_for_timeout(150);g.click('[data-a=close]');ok('建立後草稿清掉，只建一篇',not g.is_visible('#drafts') and g.evaluate("[...__S.values()].filter(x=>x.title==='新的一篇').length")==1)
  tab(g,'report');g.click('[data-a=repedit]');g.fill('#f-summary','重點');g.evaluate("(()=>{const k=document.querySelector('#view h2').textContent.match(/(\\d+) 年 (\\d+)/),m=k[1]+'-'+k[2].padStart(2,'0');window.__m=m;return firebase.firestore().doc('metrics/a_'+m+'_fb').set({client:'a',month:m,platform:'fb',reach:77})})()");g.wait_for_timeout(100);g.click('[data-a=save]');g.wait_for_timeout(100)
  ok('月報不蓋掉同事填的數字',g.evaluate("__S.get('metrics/a_'+__m+'_fb').reach===77&&__S.get('reports/a_'+__m).summary==='重點'"))
  tab(g,'team')
  for img in (0,1):
    with g.expect_download() as d:g.click('[data-a=backup][data-img="1"]' if img else '[data-a=backup]:not([data-img])')
    j=json.load(open(d.value.path(),encoding='utf-8'));ok('備份'+('含圖' if img else ''),len(j['posts'])==2 and j['comments']['p1']['c1']['text']=='嗨' and len(j['members'])==2 and len(j['files'])==img)
  op(g);x=g.locator('[data-a=del]');g.evaluate("document.querySelector('#toast').hidden=true");x.dblclick();g.wait_for_timeout(750);ok('連點不會刪',P(g) is not None);x.click();g.wait_for_timeout(150);ok('主管可刪除',P(g) is None and not g.evaluate("[...__S.keys()].some(k=>k.startsWith('files/')||k.startsWith('posts/p1'))"))

  g=new();seed(g,'editor');op(g);ok('小編沒有刪除鈕',g.locator('[data-a=del]').count()==0);g.click('[data-a=close]');tab(g,'team');ok('小編沒有備份鈕',g.locator('[data-a=backup]').count()==0)

  g=new('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
  ok('Safari 登入前提醒','分頁' in g.inner_text('#view'));g.evaluate("firebase.auth().signInWithPopup=async()=>{throw{code:'auth/popup-closed-by-user'}};0");g.click('[data-a=login]');g.wait_for_timeout(100);ok('視窗關掉有說明','登入沒有完成' in g.inner_text('#lmsg'))
  print('ERR',er);assert not er,er

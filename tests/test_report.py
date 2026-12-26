# 月報：目標、累計篇數、每日趨勢、下月規劃、草擬、寄出後保留文字
import sys,pathlib,datetime as dt
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent;E=[];OUT=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else None
T=dt.date.today();M1=T.replace(day=1);M0=(M1-dt.timedelta(1)).replace(day=1);P0=(M0-dt.timedelta(1)).replace(day=1);m0,m1,p0=(x.isoformat()[:7] for x in(M0,M1,P0));n0=(M1-M0).days
def ok(n,v):
  if not v:E.append(n);print('BAD',n)
A,B='amy@test.com','boss@test.com';Y=lambda d,k:(d.replace(year=d.year+k)).isoformat()
start=P0.isoformat();end=(dt.date.fromisoformat(Y(P0,1))-dt.timedelta(1)).isoformat()
post=lambda t,d,**k:dict(title=t,client='a',contract='c',platforms=['fb'],date=d,status='done',owner=A,see=[A],images=[])|k
pf=lambda v,e:dict(views=v,eng=e,perf=dict(views=v,org=v-100,paid=100,eng=e,react=e,cmt=0,share=0,asof=T.isoformat()))
dv=[10]*n0;dv[4]=500
D={'members/'+B:dict(name='老闆',role='lead'),'members/'+A:dict(name='Amy',role='editor'),
 'clients/a':dict(name='甲店',page='https://www.facebook.com/x',see=[A],contracts=dict(c=dict(start=start,end=end,until=9e15,platforms=['fb'],owner_fb=A,quota=8,base=3,gv_fb=1000,gf_fb=2500,ahead=2))),
 'clients/j':dict(name='壞網址',page='javascript:alert(1)',see=[],contracts=dict(c=dict(start=start,end=end,until=9e15,platforms=['fb'],owner_fb=B,ahead=2))),
 f'metrics/a_{m0}_fb':dict(client='a',month=m0,platform='fb',views=sum(dv),dviews=dv,fans=1651,gain=30,visits=300,dvisits=[10]*n0,viewsto=(M1-dt.timedelta(1)).isoformat(),see=[A]),
 f'metrics/a_{p0}_fb':dict(client='a',month=p0,platform='fb',views=1580,fans=1472,visits=200,see=[A]),
 'posts/p':post('上上月的',P0.isoformat(),**pf(100,1)),'posts/q':post('<b>好文</b>',m0+'-05',**pf(1000,50)),'posts/r':post('普通',m0+'-09',**pf(500,10)),'posts/w':post('沒發的',m0+'-10',status='copy'),
 'posts/n':post('下月主題',m1+'-20',status='plan',idea='說明文字',brief='給美工的內部說明')}
with sync_playwright() as p:
  b=p.chromium.launch();g=b.new_context(viewport=dict(width=380,height=900)).new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:E.append(str(e)))
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob')) else r.abort());g.add_init_script(path=R/'tests/mock-firebase.js')
  def login():
    g.goto('file://'+str(R/'index.html'),wait_until='domcontentloaded');g.wait_for_timeout(150);g.evaluate("d=>{for(const k in d)__S.set(k,d[k])}",D);g.click('[data-a=login]');g.wait_for_timeout(250);g.evaluate("location.hash='report'");g.wait_for_timeout(150);g.click('[data-a=rm][data-n="-1"]');g.wait_for_timeout(300);g.click('[data-a=rc][data-id=a]');g.wait_for_timeout(300)
  login();s=g.inner_text('.rep')
  ok('瀏覽目標',f'還差 {1000-sum(dv)}' in s);ok('追蹤',('還差 849' in s) and '比上月 +179' in s and '30' in s)
  ok('累計含系統前的篇數',g.locator('.rep tr:has-text("合約累計貼文")').inner_text().split()[1:]==['96','6','還差','90']);ok('規劃與發布','規劃 3 篇，發布 2 篇' in s and '平均每篇瀏覽數 750，互動數 30，互動率 4.0%' in s and '1,300 來自自主，200 來自付費' in s)
  ok('最高的一天',g.locator('.rep .lc b').first.inner_text()==f'{M0.month}/5 500' and g.locator('.rep .lc').count()==2);ok('進入粉專','300 次進入 Facebook 粉專，比上月增加 50.0%' in s)
  ok('文字有跳脫','<b>好文</b>' in s);ok('下月規劃只給說明','下月主題' in s and '說明文字' in s and '內部說明' not in s);ok('沒寫的段落不出現','本月重點' not in s and '尚未填寫' not in s and '其他事項' not in s)
  ok('提醒還缺什麼','本月重點' in g.inner_text('#view') and '還缺' in g.inner_text('#view'));ok('粉專網址',g.locator('.rep .hd a').get_attribute('href')=='https://www.facebook.com/x')
  ok('不左右捲動',g.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.rep table')].every(x=>x.getBoundingClientRect().right<=x.closest('.rep').getBoundingClientRect().right)"))
  if OUT:OUT.mkdir(exist_ok=True);g.screenshot(path=OUT/'report.png',full_page=True)
  g.click('[data-a=repedit]');g.fill('#f-tposts','我自己寫的');g.fill('#f-other','換了封面');g.click('[data-a=auto]');ok('草擬只填空白',g.input_value('#f-tposts')=='我自己寫的' and '發布 2 篇' in g.input_value('#f-summary') and '500 次' in g.input_value('#f-tviews'));g.click('[data-a=save]');g.wait_for_timeout(200)
  if g.locator('#dlg[open]').count():g.click('#dlg [data-a=close]')
  g.wait_for_timeout(150);g.click('[data-a=repsent]');g.wait_for_timeout(200);r=g.evaluate("k=>__S.get(k)",f'reports/a_{m0}');ok('標記寄出不會洗掉文字',r['sent'] and r['tposts']=='我自己寫的' and r['other']=='換了封面' and r['summary']);ok('月報出現文字','換了封面' in g.inner_text('.rep'))
  g.click('[data-a=rc][data-id=j]');g.wait_for_timeout(300);ok('不安全的網址不放',g.locator('.rep .hd a').count()==0 and '甲店' not in g.inner_text('.rep'))
  g.evaluate("location.hash='calendar'");g.wait_for_timeout(100);g.click('[data-a=plan]');g.select_option('#f-client','a');g.fill('#f-d0',m1+'-25');g.fill('#f-t0','新主題');g.fill('#f-n0','給客戶的說明');g.click('[data-a=save]');g.wait_for_timeout(200);ok('排主題存說明',g.evaluate("[...__S].some(x=>x[1].title==='新主題'&&x[1].idea==='給客戶的說明')"))
  b.close()
print('ERR',E)

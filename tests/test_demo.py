# 專案進度頁只有最高管理者看得到；測試資料可以進出
import pathlib,sys
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()+'?demo';T=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
with sync_playwright() as p:
  b=p.chromium.launch();er=[];g=b.new_context(viewport={'width':1200,'height':900},device_scale_factor=2).new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)))
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort());g.goto(U,wait_until='domcontentloaded');g.wait_for_selector('.nums',timeout=20000)
  assert '各專案進度' not in g.inner_text('main') and '每個人的狀況' in g.inner_text('main');g.screenshot(path=T/'todo.png')
  g.click('#nav a[href="#progress"]');g.wait_for_selector('main tr[data-a=goplan]');n=g.locator('main tr[data-a=goplan]').count();assert n>=4,n;g.screenshot(path=T/'progress.png')
  assert g.locator('.prog thead th').all_inner_texts()[3]=='追蹤人數';R=lambda n:g.locator('.prog tr',has_text=n).first.inner_text().replace('\n',' ')
  x=R('巷口甜點店');assert 'N/A' in x and '27,450/36,000 達成率 76.25%' in x and '845/1,000 達成率 84.50%' in x,x;x=R('晨光');assert '5,230/6,000' in x and '/850' in x,x
  # 顧客：有合約、沒有合約分開；沒有合約的也能看以前的貼文
  g.evaluate("location.hash='client'");g.wait_for_timeout(200);assert g.locator('.sec').all_inner_texts()==['目前有合約（3）','目前沒有合約（1）'];assert g.locator('.box').last.inner_text().startswith('河畔')
  g.screenshot(path=T/'client.png',full_page=True);assert '合約備註' not in g.inner_text('main');B=lambda n:g.locator('.box',has_text=n).first
  for c in B('暖陽').locator('.con').all():assert c.locator('[data-a=proj][data-c],[data-a=con],[data-a=delcon]').count()==0
  k=B('巷口').locator('.con').first;assert '未開始' in k.inner_text() and k.locator('.sp button').all_inner_texts()==['編輯合約','新增專案','刪除合約'];k.locator('[data-a=delcon]').click();g.wait_for_selector('[data-a=delcongo]');g.screenshot(path=T/'delcon.png');g.click('[data-a=delcongo]');g.wait_for_timeout(300);assert B('巷口').locator('.con').count()==1
  B('巷口').locator('.gear').click();g.fill('#f-note','備註寫這裡');g.click('[data-a=save]');g.wait_for_timeout(300);assert '備註寫這裡' in B('巷口').inner_text()
  B('河畔').locator('[data-a=hist]').click();g.wait_for_timeout(500);assert '已結束' in g.inner_text('main') and g.locator('.hc').count()>0;g.evaluate("location.hash='client'");g.evaluate("location.hash='todo'")
  # 補登已開始的合約：剛建立時還能加專案
  g.evaluate("location.hash='client'");g.wait_for_timeout(200);B('河畔').locator('[data-a=con][data-c]').click();v=g.eval_on_selector('#f-start','s=>s.options[[...s.options].findIndex(o=>o.value===s.value)-2].value');g.select_option('#f-start',v);g.click('[data-a=save]');g.wait_for_timeout(300);k=B('河畔').locator('.con').first;assert k.locator('.sp button').all_inner_texts()==['新增專案','提前終止'],k.inner_text()
  for w in(390,380):
    g.set_viewport_size({'width':w,'height':800})
    for h in('todo','progress','client','setup'):g.evaluate(f"location.hash='{h}'");g.wait_for_timeout(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,h)
  g.evaluate("location.hash='progress'");g.wait_for_timeout(200);g.screenshot(path=T/'progress-m.png');g.evaluate("location.hash='client'");g.wait_for_timeout(200);g.screenshot(path=T/'client-m.png');g.evaluate("location.hash='progress'");g.wait_for_timeout(200);g.locator('main tr[data-a=goplan]').first.click();g.wait_for_selector('#cfby,#vp');assert g.evaluate('location.hash')=='#plan'
  for r in('yating','xiaoyu'):
    g.select_option('#as',r+'@example.com');g.wait_for_timeout(300);assert '專案進度' not in g.inner_text('#nav');g.evaluate("location.hash='progress'");g.wait_for_timeout(200);assert '各專案進度' not in g.inner_text('main')
  assert g.get_attribute('#demo a','href')=='./'
  g.select_option('#as','boss@example.com');g.evaluate("location.hash='todo'");g.wait_for_selector('.nums');assert '還沒按「已發文」' in g.inner_text('main');g.evaluate("location.hash='make'");g.wait_for_selector('text=其他月份的逾期')
  print('ERR',er);assert not er

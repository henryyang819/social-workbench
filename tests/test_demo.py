# 專案進度頁只有最高管理者看得到；測試資料可以進出
import pathlib,sys
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()+'?demo';T=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
with sync_playwright() as p:
  b=p.chromium.launch();er=[];g=b.new_context(viewport={'width':1200,'height':900},device_scale_factor=2).new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)))
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort());g.goto(U,wait_until='domcontentloaded');g.wait_for_selector('.nums',timeout=20000)
  assert '各專案進度' not in g.inner_text('main') and '每個人的狀況' in g.inner_text('main');g.screenshot(path=T/'todo.png')
  g.click('#nav a[href="#progress"]');g.wait_for_selector('main tr[data-a=goplan]');n=g.locator('main tr[data-a=goplan]').count();assert n>=4,n;g.screenshot(path=T/'progress.png')
  for w in(390,380):
    g.set_viewport_size({'width':w,'height':800})
    for h in('todo','progress','setup'):g.evaluate(f"location.hash='{h}'");g.wait_for_timeout(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,h)
  g.evaluate("location.hash='progress'");g.wait_for_timeout(200);g.screenshot(path=T/'progress-m.png');g.locator('main tr[data-a=goplan]').first.click();g.wait_for_selector('#cfby,#vp');assert g.evaluate('location.hash')=='#plan'
  for r in('yating','xiaoyu'):
    g.select_option('#as',r+'@example.com');g.wait_for_timeout(300);assert '專案進度' not in g.inner_text('#nav');g.evaluate("location.hash='progress'");g.wait_for_timeout(200);assert '各專案進度' not in g.inner_text('main')
  assert g.get_attribute('#demo a','href')=='./'
  print('ERR',er);assert not er

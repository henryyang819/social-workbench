# 用假的 Firebase 跑完整流程，不會碰到正式資料。
# 需要：pip install playwright && playwright install chromium，以及 ImageMagick（convert）
import os,pathlib,tempfile
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent
U=(HERE.parent/'index.html').as_uri()
os.chdir(tempfile.mkdtemp());print('截圖在',os.getcwd())
with sync_playwright() as p:
  b=p.chromium.launch();er=[]
  def new(ua=None,mock=True,deny=False):
    c=b.new_context(viewport={'width':1100,'height':800},accept_downloads=True,**({'user_agent':ua} if ua else {}));g=c.new_page()
    g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob')) else r.abort())
    if mock:g.add_init_script(path=str(HERE/'mock-firebase.js'))
    if deny:g.add_init_script('window.__deny=true')
    g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(300);return g
  print('nofb:',new(mock=False).inner_text('#view h2'))
  print('line:',new('Mozilla Line/14.0').inner_text('#view'))
  g=new(deny=True);g.click('[data-a=login]');g.wait_for_timeout(200);print('denied:',g.inner_text('#view p'))
  g=new();g.screenshot(path='l.png');print('nav hidden before login',not g.is_visible('nav'));g.click('[data-a=login]');g.wait_for_timeout(300);print('who',g.inner_text('#who'));g.screenshot(path='e.png')
  g.click('[data-a=demo]');g.wait_for_timeout(1500)
  for h in 'work board calendar clients ads report team'.split():
    for w in (1100,380):
      g.set_viewport_size({'width':w,'height':800});g.evaluate(f"location.hash='{h}'");g.wait_for_timeout(150);o=g.evaluate("document.documentElement.scrollWidth-innerWidth");o>0 and print('OVERFLOW',h,w,o);g.screenshot(path=f's-{h}{w}.png')
  g.set_viewport_size({'width':1100,'height':800})
  Q=lambda s:g.evaluate(s);n=Q("__S.size");g.evaluate("location.hash='team'");g.wait_for_timeout(150);g.click('[data-a=redemo]');g.wait_for_timeout(2500);assert Q("__S.size")==n,'重新載入後筆數應相同'
  assert Q("[...__S].filter(x=>x[0].startsWith('posts/demo')&&!x[0].includes('comments')&&x[1].status==='done').every(x=>{const f=x[1].perf;return f.views===f.org+f.paid&&f.eng===f.react+f.cmt+f.share&&f.viewers<=f.views&&x[1].images.length&&x[1].url&&x[1].copy})"),'已發布的範例要有完整成效'
  g.click('main [data-a=member]:not([data-id])');g.fill('#f-email','Amy@Gmail.com');g.fill('#f-name','Amy');g.select_option('#f-role','design');g.click('[data-a=save]');g.wait_for_timeout(200);print('member',g.evaluate("JSON.stringify(__S.get('members/amy@gmail.com'))"))
  g.click('#np');g.fill('#f-title','測試');g.select_option('#f-client','demo-1');g.check('#f-p-fb');print('owner auto:',g.input_value('#f-owner'));g.select_option('#f-designer','amy@gmail.com');g.click('[data-a=save]');g.wait_for_timeout(200)
  import subprocess;subprocess.run('convert -size 3000x3000 plasma:fractal big.png',shell=True)
  g.set_input_files('#up-file','big.png');g.wait_for_timeout(5000)
  print('files',g.evaluate("[...__S].filter(x=>x[0].startsWith('files/')&&!x[1].demo).map(x=>x[1].data.length)"),'thumb',g.evaluate("[...__S.values()].filter(x=>x.title=='測試').map(x=>x.images[0].th.length)"))
  print('imgsize',g.evaluate("document.querySelector('#imgs img').naturalWidth"))
  with g.expect_download() as d:g.click('[data-a=imgdl]')
  print(d.value.suggested_filename);g.fill('#msg','ok');g.click('[data-a=say]');g.wait_for_timeout(100)
  g.click('#now [data-st=design]');g.wait_for_timeout(200);print(g.inner_text('#now span:last-of-type'));g.screenshot(path='s-dlg.png')
  g.dblclick('#dlg [data-a=imgrm]');g.wait_for_timeout(750);assert g.evaluate("[...__S].filter(x=>x[0].startsWith('files/')&&!x[1].demo).length")==1,'連點兩下不應該刪除';g.click('#dlg [data-a=imgrm]');g.wait_for_timeout(200);print('files left',g.evaluate("[...__S].filter(x=>x[0].startsWith('files/')&&!x[1].demo).length"))
  for i in range(3):g.click('#now .go');g.wait_for_timeout(150)
  g.click('#now .go');g.wait_for_timeout(150);g.click('#now .go');g.wait_for_timeout(300);print('done, date filled:',g.input_value('#f-date'));g.click('[data-a=close]')
  g.evaluate("location.hash='report'");g.wait_for_timeout(200)
  with g.expect_download() as d:g.click('[data-a=repdl]')
  print(d.value.suggested_filename);[g.click('[data-a=rm][data-n="-1"]') for _ in range(5)];print(g.inner_text('#view h2'));g.pdf(path='r.pdf')
  g.evaluate("location.hash='team'");g.wait_for_timeout(200);g.click('[data-a=undemo]');g.wait_for_timeout(900);g.wait_for_timeout(600);print('left',g.evaluate("[...__S.keys()].filter(k=>!k.includes('comments'))"));assert not g.evaluate("[...__S.keys()].some(k=>k.includes('demo'))"),'範例要清乾淨'
  # non-lead view
  g.evaluate("__S.set('members/boss@test.com',{name:'小編甲',role:'editor'})");g.evaluate("__S.set('clients/a',{name:'甲',platforms:['fb']})");g.click('nav a[href=\"#clients\"]');g.wait_for_timeout(100)
  print('ERR',er)
  assert not er,er

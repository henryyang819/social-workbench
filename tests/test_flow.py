# 用試用模式（記憶體資料）跑完整流程，不會碰到正式資料。需要 playwright 和 ImageMagick 的 convert
import subprocess,pathlib,os,tempfile
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()+'?demo'
os.chdir(tempfile.mkdtemp());print('截圖在',os.getcwd())
with sync_playwright() as p:
  b=p.chromium.launch();er=[];c=b.new_context(viewport={'width':1200,'height':950},accept_downloads=True);g=c.new_page();g.set_default_timeout(8000);W=g.wait_for_timeout
  g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and er.append(m.text))
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort());g.goto(U,wait_until='domcontentloaded');W(3000)
  def go(h):g.evaluate(f"location.hash='{h}'");W(250)
  def role(r):g.select_option('#as',r+'@example.com');W(500)
  def lanes():return g.inner_text('#act h2')+' | '+' | '.join(g.locator('.lane>b').all_inner_texts())
  def op(t):go('make');g.locator('tr[data-a=post]',has_text=t).first.click();W(300)
  def cl():g.click('.dh [data-a=close]');W(100)
  try:
    for r in('boss','yating','xiaoyu'):
      role(r)
      for h in g.eval_on_selector_all('#nav a','a=>a.map(x=>x.hash.slice(1))'):
        for w in(1200,390):
          g.set_viewport_size({'width':w,'height':950});go(h);o=g.evaluate("document.documentElement.scrollWidth-innerWidth");o>0 and print('OVERFLOW',r,h,w);g.screenshot(path=f'v3-{r}-{h}-{w}.png',full_page=h in('make','setup'))
    g.set_viewport_size({'width':1200,'height':950})
    role('boss');go('todo');print(g.inner_text('.nums').replace('\n',' '));go('make');print([x.replace('\n','/') for x in g.eval_on_selector_all('td[data-l="目前狀態"]','a=>a.map(x=>x.innerText)')][:16])
    go('plan');print('meeting text gone','小會議' not in g.inner_text('main'));go('setup');print('no ABC',not any(k in g.inner_text('main') for k in('（A）','（B）','小會議')));print(g.inner_text('p.box'))
    role('yating');op('妊娠糖尿病');T='妊娠糖尿病';print('0',lanes())
    g.click('[data-a=briefok]');W(300);print('1 brief first',lanes(),'copy locked?',g.is_disabled('#p-copy'),'brief locked?',g.is_disabled('#p-brief'));g.fill('#p-copy','文案內容');cl()
    role('xiaoyu');op(T);subprocess.run('convert -size 1500x1500 plasma:fractal a.png',shell=True);g.set_input_files('#up','a.png');W(2500);g.fill('#v-reply','先這樣，請看');g.click('[data-a=imgdone]');W(300);print('2 designer done',lanes(),'reply logged','先這樣' in g.inner_text('#msgs'));cl()
    role('yating');go('todo');print('task:',g.locator('.task',has_text='看美工').count());op(T);g.click('[data-a=ask]');g.fill('#v-note','字放大');g.click('[data-a=askgo]');W(300);print('3 internal ask',lanes());cl()
    role('xiaoyu');op(T);g.click('[data-a=imgdone]');W(200);cl();role('yating');op(T);g.click('[data-a=imgok]');W(300);print('4 img ok, copy pending',lanes());g.click('[data-a=copyok]');W(300);print('5',g.inner_text('#act h2'))
    with g.expect_download() as d:g.click('[data-a=postpdf]')
    W(400);print('6',g.inner_text('#act h2'),d.value.suggested_filename);g.click('[data-a=rev]');g.fill('#v-text','兩個都改');g.click('#v-copy');g.click('#v-img');g.fill('#v-note','換底色');g.screenshot(path='v3-rev.png');g.click('[data-a=revgo]');W(300);print('7 both',lanes(),'copy editable',not g.is_disabled('#p-copy'));g.screenshot(path='v3-both.png');cl()
    role('xiaoyu');go('todo');print('designer has',g.locator('.task',has_text='修改圖片').filter(has_text=T).count());op(T);g.click('[data-a=imgdone]');W(200);cl()
    role('yating');go('todo');print('editor tasks',[x.replace('\n',' ')[:22] for x in g.locator('.task',has_text=T).all_inner_texts()]);op(T);g.click('[data-a=copyok]');W(200);print('8',lanes());g.click('[data-a=imgok]');W(300);print('9',g.inner_text('#act h2'))
    with g.expect_download() as d:g.click('[data-a=postpdf]')
    W(300);g.click('[data-a=postok]');g.click('[data-a=postok]');W(300);print('10',g.inner_text('#act h2'),'disabled',g.is_disabled('#pubb'));g.fill('#v-url','abc');assert g.is_hidden('#v-short');g.fill('#v-url','https://www.facebook.com/share/p/1/');assert g.is_visible('#v-short');g.fill('#v-url','abc');print('bad url disabled',g.is_disabled('#pubb'));g.fill('#v-url','https://www.facebook.com/x/posts/1');print('good enabled',not g.is_disabled('#pubb'));g.click('#pubb');W(300);print('11',g.inner_text('#act h2'));print(g.inner_text('#step').replace('\n',' '));cl()
    role('boss');go('setup');g.fill('#s-sendW','9');g.evaluate('document.activeElement.blur()');W(100);print(g.inner_text('#toast'),g.input_value('#s-sendW'));n=g.locator('[data-a=holrm]').count();g.fill('#hol','2027-07-01');g.click('[data-a=holadd]');W(200);print('hol',g.locator('[data-y][aria-pressed=true]').inner_text(),n,g.locator('[data-a=holrm]').count())
    for y in ('2028','2029'):
      go('setup');g.click(f'[data-y="{y}"]');W(100);print(y,g.locator('.tag:has([data-a=holrm])').all_inner_texts())
    g.screenshot(path='v4-hol.png',full_page=True);g.click('[data-a=holok]');g.click('[data-a=holok]');W(200);print('confirmed','已核對' in g.inner_text('main'))
    go('client');x=g.locator('.box',has_text='暖陽');x.locator('[data-a=stop]').click();print('opts',g.locator('#f-end option').count(),g.input_value('#f-end'));g.select_option('#f-end','2027-01');g.fill('#f-why','預算調整');g.click('[data-a=save]');W(400);print(x.locator('.con').first.inner_text().replace('\n',' ')[:170]);g.screenshot(path='v4-stop.png',full_page=True)
    role('yating');go('plan');g.click('[data-a=vm][data-n="1"]');W(200);print('Feb projects',g.locator('#vp option').all_inner_texts())
    role('boss');go('client');x.locator('[data-a=unstop]').click();x.locator('[data-a=unstop]').click();W(300);print('restored',x.locator('.con h3').first.inner_text())
    role('jiahao');go('make');g.locator('tr[data-a=post]',has_text='診間小知識').first.click();W(300);print('back:',lanes());g.screenshot(path='v4-back.png');cl()
    role('yating');go('make');g.locator('tr[data-a=post]',has_text='冬天手腳').first.click();W(300);g.click('[data-a=copyre]');g.click('[data-a=copyre]');W(200);print('internal from ready:',lanes());g.fill('#p-date','2027-01-08');g.locator('#p-date').blur();W(200);print('fri toast',g.inner_text('#toast'));cl()
  finally: g.screenshot(path='last.png');print('ERR',er)
  assert not er,er

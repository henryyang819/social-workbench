# 跨月的週、只算上班日的期限（固定日期 2026/12/27，試用模式）
import pathlib
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent;SRC=(R/'app.js').read_text();i=SRC.index('const cfBy = ');JS=SRC[:i]+'window.T_={before,weeks,S:()=>S};\n'+SRC[i:]
with sync_playwright() as p:
  b=p.chromium.launch();er=[];g=b.new_context(viewport={'width':1200,'height':900},timezone_id='Asia/Taipei').new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)));g.clock.set_fixed_time('2026-12-27T14:00:00+08:00');W=g.wait_for_timeout
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort());g.route('**/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=JS));g.goto((R/'index.html').as_uri()+'?demo',wait_until='domcontentloaded');g.wait_for_selector('.nums',timeout=20000)
  wk=lambda m:g.evaluate('m=>T_.weeks(m)',m);assert wk('2026-12')[-1]==wk('2027-01')[0]=='2026-12-27' and wk('2027-01')[-1]==wk('2027-02')[0]=='2027-01-31' and wk('2027-08')[0]=='2027-08-01'
  bf=lambda d:g.evaluate("d=>['brief','copy','img','send','reply'].map(k=>T_.before({date:d},k).slice(5))",d);assert bf('2027-02-12')==['01-26','01-29','02-01','02-02','02-11'],bf('2027-02-12')
  g.select_option('#as','yating@example.com');W(300);g.evaluate("location.hash='plan'");W(300);g.select_option('#vp',index=1);W(300)
  f=lambda:g.locator('.wk').nth(1);assert '12/27–1/2' in f().inner_text() and '1/1–1/2' in f().inner_text();x=f().locator('[data-k=title]').first;x.fill('元旦貼文');x.blur();W(300)
  d=f().locator('[data-k=date]').first;assert (d.get_attribute('min'),d.get_attribute('max'))==('2027-01-01','2027-01-02');d.fill('2026-12-30');d.blur();W(200);assert '切換到那個月' in g.inner_text('#toast');d.fill('2027-01-01');d.blur();W(300)
  assert g.evaluate("T_.S().posts.filter(p=>p.title==='元旦貼文').map(p=>[p.month,p.week,p.date])")==[['2027-01','2026-12-27','2027-01-01']]
  g.click('[data-a=vm][data-n="-1"]');W(300);l=g.locator('.wk').last;assert '12/27–12/31' in l.inner_text() and '元旦貼文' not in [v.input_value() for v in l.locator('[data-k=title]').all()]
  l.locator('[data-a=addrow]').click() if l.locator('[data-a=addrow]').count() else None;W(200);z=l.locator('.pr').last;z.locator('[data-k=title]').fill('跨年貼文');z.locator('[data-k=title]').blur();W(300);assert g.evaluate("T_.S().posts.filter(p=>p.title==='跨年貼文').map(p=>[p.month,p.week])")==[['2026-12','2026-12-27']]
  g.evaluate("location.hash='make'");W(300);assert '元旦貼文' not in g.inner_text('main');g.click('[data-a=vm][data-n="1"]');W(300);assert '元旦貼文' in g.inner_text('main')
  g.evaluate("location.hash='plan'");g.set_viewport_size({'width':380,'height':800});W(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print('ERR',er);assert not er

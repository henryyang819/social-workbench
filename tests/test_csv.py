# CSV 上傳、配對與歷史貼文頁。檔案是測試時產生的虛構內容；客戶的匯出檔不可放進儲存庫
import csv,io,pathlib,tempfile
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()+'?demo'
P=tempfile.mkdtemp()+'/';print('截圖在',P)
H='貼文編號,粉絲專頁編號,粉絲專頁名稱,標題,說明,時間長度（秒）,發佈時間,說明文字類型,永久連結,多文發佈貼文,是分享的貼文,貼文類型,語言,自訂標籤,贊助內容狀態,資料留言,日期,觀看次數,瀏覽人數,心情、留言和分享次數,心情數,留言,分享,總點擊次數,符合目標受眾的用戶瀏覽情形（Photo Click）,其他點擊次數,連結點擊次數,來自自主貼文的觀看次數,來自加強推廣的貼文的觀看次數,影片觀看 3 秒以上的次數,影片觀看 1 分鐘以上的次數'.split(',')
def mk(id,text,time,url,v=1000,typ='相片',v3=0):
  d=dict.fromkeys(H,'0');d.update({'貼文編號':id,'粉絲專頁編號':'777','粉絲專頁名稱':'暖陽中醫診所','標題':text,'發佈時間':time,'永久連結':url,'貼文類型':typ,'觀看次數':str(v),'來自自主貼文的觀看次數':str(v-300),'來自加強推廣的貼文的觀看次數':'300','瀏覽人數':'800','心情數':'50','留言':'3','分享':'2','心情、留言和分享次數':'55','影片觀看 3 秒以上的次數':str(v3)});return [d[k] for k in H]
rows=[H,
 mk('1001','冬天手腳冰冷怎麼辦？快來看看👇\n\n居家暖身三個穴位（圖解版）\n→ 氣海穴\n→ 關元穴\n→ 三陰交\n\n有問題歡迎留言或私訊我們喔！\n#暖陽中醫診所','12/08/2026 21:00','https://www.facebook.com/x/posts/pfbidAAA',5000),
 mk('1002','完全改寫過的內容，跟平台上寫的一點都不像，但是同一天','12/14/2026 20:00','https://www.facebook.com/x/posts/pfbidBBB',6000,'影片',900),
 mk('1003','毫無關係的臨時貼文','12/17/2026 20:00','https://www.facebook.com/x/posts/pfbidCCC',700)]
w=io.StringIO();csv.writer(w,lineterminator='\n').writerows(rows);open(P+'match.csv','w',encoding='utf-8-sig',newline='').write(w.getvalue())
with sync_playwright() as p:
  b=p.chromium.launch();er=[];c=b.new_context(viewport={'width':1200,'height':950});g=c.new_page();g.set_default_timeout(8000);W=g.wait_for_timeout
  g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and er.append(m.text))
  g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob','data')) else r.abort());g.goto(U,wait_until='domcontentloaded');W(4500)
  def go(h):g.evaluate(f"location.hash='{h}'");W(250)
  def role(r):g.select_option('#as',r+'@example.com');W(500)
  def up(*f):g.set_input_files('#csv',[P+x for x in f]);W(600);return g.inner_text('#dlg')
  try:
    role('boss');go('client');g.locator('.box',has_text='暖陽').locator('[data-a=hist]').click();W(600);g.screenshot(path=P+'j1.png');print(g.inner_text('.accs').replace('\n',' '));print('unpub shown?',any(k in g.inner_text('main') for k in('待發文','製作中')));print([x.replace('\n',' ')[:90] for x in g.locator('.hcon summary').all_inner_texts()])
    g.set_viewport_size({'width':390,'height':900});W(150);print('overflow',g.evaluate("document.documentElement.scrollWidth-innerWidth"));g.screenshot(path=P+'j1m.png');g.set_viewport_size({'width':1200,'height':950})
    print(up('match.csv'));g.click('[data-a=csvgo]');W(700)
    for t in('快來看看','完全改寫','毫無關係'):
      x=g.locator('.hc',has_text=t);print(t,x.count(),x.first.inner_text().replace('\n',' | ')[:230])
    g.screenshot(path=P+'j2.png')
    x=g.locator('.hc',has_text='還沒有成效').first;print('unmatched',x.inner_text()[:40].replace('\n',' '));x.locator('[data-a=pair]').click();print('nearest',g.locator('#f-h option').nth(1).inner_text());g.select_option('#f-h',index=1);g.click('[data-a=save]');W(400);x=g.locator('.hc',has_text='毫無關係').first;print('after pair:',x.locator('button').all_inner_texts());print('re-upload:',[l for l in up('match.csv').split('\n') if '對應到' in l or '新增' in l]);g.click('.dh [data-a=close]')
    g.click('[data-a=nums][data-f=ig]');g.fill('#f-fans','2850');g.fill('#f-v0','12000');g.click('[data-a=save]');W(300);print(g.locator('.acc').nth(1).inner_text().replace('\n',' '))
    g.select_option('#hf','ig');W(150);print('ig only',g.locator('.hc').count());g.locator('.hc [data-a=post]').first.click();W(300);print('dialog',g.inner_text('#act h2'));g.click('.dh [data-a=close]')
    role('yating');go('client');g.locator('.box',has_text='暖陽').locator('[data-a=hist]').click();W(300);print('editor platforms',g.locator('.acc h3').all_inner_texts())
  finally: g.screenshot(path=P+'last.png');print('ERR',er)
  assert not er,er

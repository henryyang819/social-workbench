# CSV 上傳、配對與歷史貼文頁。檔案是測試時產生的虛構內容；客戶的匯出檔不可放進儲存庫
import csv,datetime,io,pathlib,re,tempfile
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
    x=g.locator('.hc',has_text='快來看看');assert x.count()==1 and x.locator('[data-a=post]').count()==0 and '不是從平台發布' in x.inner_text(),'內文相似不可以配對'
    # 配不到的留空：小編改 FB 連結，或刪除平台上的貼文（範例裡的晨光固定有一篇）
    def hosp():go('todo');go('client');g.locator('.box',has_text='晨光').locator('[data-a=hist]').click();W(500)
    hosp();assert g.locator('[data-a=pair]').count()==0;U_=g.locator('.hc',has_text='找不到這篇');assert U_.count()==1,U_.count();g.screenshot(path=P+'j3.png',full_page=True)
    m,d=map(int,re.match(r'(\d+)/(\d+)',U_.locator('.r').inner_text()).groups());t=datetime.date.today();D=datetime.date(t.year-(m>t.month),m,d)
    r=mk('2001','完全無關的一段字','%s 01:00'%(D+datetime.timedelta(1)).strftime('%m/%d/%Y'),'https://www.facebook.com/x/posts/pfbidDDD',888);r[1]='888';w=io.StringIO();csv.writer(w,lineterminator='\n').writerows([H,r]);open(P+'link.csv','w',encoding='utf-8-sig',newline='').write(w.getvalue());up('link.csv');g.click('[data-a=csvgo]');W(500);assert U_.count()==1
    U_.locator('[data-a=url]').click();g.fill('#f-url','https://example.com/1');g.click('[data-a=save]');assert 'Facebook' in g.inner_text('#toast');g.fill('#f-url','https://www.facebook.com/share/p/1AbC/');g.click('[data-a=save]');assert '短網址' in g.inner_text('#toast');g.fill('#f-url','https://m.facebook.com/permalink.php?story_fbid=pfbidDDD&id=777');g.screenshot(path=P+'j4.png');g.click('[data-a=save]');W(500);assert '配對好了' in g.inner_text('#toast') and U_.count()==0
    x=g.locator('.hc',has_text='完全無關的一段字');assert x.count()==1 and '888 瀏覽數' in x.inner_text() and x.locator('[data-a=post]').count()==1;print('link fixed')
    g.reload(wait_until='domcontentloaded');W(4500);hosp();n=g.locator('.hc').count();x=U_.locator('[data-a=delgone]');x.click();x.click();W(500);assert U_.count()==0;print('deleted')
    role('boss');go('todo');go('client');g.locator('.box',has_text='暖陽').locator('[data-a=hist]').click();W(500)
    g.click('[data-a=nums][data-f=ig]');g.fill('#f-fans','2850');g.fill('#f-v0','12000');g.fill('#f-e0','400');g.fill('#f-e1','500');g.click('[data-a=save]');W(300);print(g.locator('.acc').nth(1).inner_text().replace('\n',' '));x=g.locator('.acc').nth(1).inner_text();assert '（達成率 42.86%）' in x and '400 本月互動數' in x and '500 上月互動數' in x and '達成率' not in x.split('上月瀏覽數')[1].split('本月互動數')[0],x
    x=g.locator('.acc').first;assert x.locator('.ac5>div').count()==5 and '今年' not in x.inner_text() and '填寫，' not in x.inner_text() and '貼文互動加總' not in x.inner_text() and '— 本月互動數' in x.inner_text() and '— 上月互動數' in x.inner_text(),x.inner_text()
    g.click('[data-a=nums][data-f=fb]');assert g.locator('#f-fans').count()==1 and g.locator('#f-v0,#f-v1,#f-e0,#f-e1').count()==0;g.click('.dh [data-a=close]')
    d=datetime.date.today().replace(day=1);open(P+'eng.csv','wb').write(('sep=,\n"內容互動次數"\n"日期","Primary"\n"%sT00:00:00","77"\n'%d).encode('utf-16'));q=up('eng.csv');assert ('下載到今天' in q)==(d.month>1),q;g.click('[data-a=csvgo]');W(400);assert '77 本月互動數' in x.inner_text()
    # 合約開始之前的日子自動略過
    s=min(re.match(r'\d{4}/\d\d',z).group() for z in g.locator('.hcon summary>b').all_inner_texts()).replace('/','-');a=datetime.date.fromisoformat(s+'-01');mkd=lambda n,L:open(P+n,'wb').write(('sep=,\n"內容互動次數"\n"日期","Primary"\n'+''.join('"%sT00:00:00","%d"\n'%z for z in L)).encode('utf-16'))
    mkd('cut.csv',[(a-datetime.timedelta(2),1000),(a-datetime.timedelta(1),1000),(a,5),(d,78)]);q=up('cut.csv');assert '更早的 2 天已略過' in q and '合計 83' in q and '下載到今天' not in q,q
    g.click('[data-a=csvgo]');W(400);assert '78 本月互動數' in x.inner_text();assert (a-datetime.timedelta(1)).strftime('%Y/%m') not in x.inner_text()
    mkd('old.csv',[(a-datetime.timedelta(9),1)]);assert '不能匯入' in up('old.csv') and g.locator('[data-a=csvgo]').count()==0;g.click('.dh [data-a=close]')
    g.select_option('#hf','ig');W(150);print('ig only',g.locator('.hc').count());g.locator('.hc [data-a=post]').first.click();W(300);print('dialog',g.inner_text('#act h2'));g.click('.dh [data-a=close]')
    role('yating');go('client');g.locator('.box',has_text='暖陽').locator('[data-a=hist]').click();W(300);print('editor platforms',g.locator('.acc h3').all_inner_texts())
  finally: g.screenshot(path=P+'last.png');print('ERR',er)
  assert not er,er

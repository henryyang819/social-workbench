# 用假的 Firebase 和虛構的 CSV 測「更新成效」。最後應印出 ERR []。
# 給一個 Meta 匯出檔當參數，會另外用它的文案造貼文來測配對（不要把真的檔案放進這個儲存庫）。
import csv,io,json,pathlib,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent;OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else tempfile.mkdtemp());U=(HERE.parent/'index.html').as_uri()
H='貼文編號,粉絲專頁編號,粉絲專頁名稱,標題,說明,發佈時間,永久連結,日期,觀看次數,瀏覽人數,心情、留言和分享次數,心情數,留言,分享,來自自主貼文的觀看次數,來自加強推廣的貼文的觀看次數,影片觀看 3 秒以上的次數,影片觀看 1 分鐘以上的次數'.split(',')
def row(i,text,time,views=100,paid=40,page='900',v3=0):return [str(1000+i),page,'測試粉專',text,'',time,f'https://www.facebook.com/test/posts/pfbid{i}','總期間',views,80,12,7,3,2,views-paid,paid,v3,0]
def make(name,rows,head=H):
  s=io.StringIO();w=csv.writer(s,lineterminator='\n');w.writerow(head);w.writerows(rows);f=OUT/name;f.write_bytes(b'\xef\xbb\xbf'+s.getvalue().encode());return str(f)
LONG='新品上市，"草莓"蛋糕限量開賣，\n每天只做二十個，賣完就沒有了，歡迎來店選購。'
with sync_playwright() as p:
  b=p.chromium.launch();er=[]
  def ok(n,v):print('ok ' if v else 'BAD',n);v or er.append(n)
  def new(role,posts,owner='boss@test.com'):
    g=b.new_context(viewport={'width':390,'height':800}).new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file') else r.abort())
    g.add_init_script(path=str(HERE/'mock-firebase.js'));g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(200)
    g.evaluate("([r,o,P])=>{__S.set('members/boss@test.com',{name:'我',role:r});__S.set('clients/a',{name:'甲店',platforms:['fb','ig'],owner_fb:o,owner_ig:'boss@test.com',ahead:2,see:['boss@test.com',o]});P.forEach((p,i)=>__S.set('posts/p'+i,{client:'a',platforms:['fb'],status:'done',images:[],see:['boss@test.com'],...p}))}",[role,owner,posts]);g.click('[data-a=login]');g.wait_for_timeout(200);g.evaluate("location.hash='clients'");g.wait_for_timeout(100);g.click('[data-a=copen]');g.wait_for_timeout(150);return g
  def up(g,f):
    if not g.evaluate("document.querySelector('#pdfd').open"):g.click('[data-a=perf]')
    g.set_input_files('#perf-file',f);g.wait_for_timeout(300);return g.inner_text('#pdfd')
  P=lambda g,i:g.evaluate("i=>__S.get('posts/p'+i)",i)
  posts=[dict(title='蛋糕',copy=LONG,date='2020-01-03'),dict(title='同日不同文',copy='完全不一樣的內容在這裡',date='2020-02-10'),dict(title='IG 的',copy=LONG,date='2020-01-03',platforms=['ig']),dict(title='夏令',copy='七月的時候日期換算也要正確才可以喔這是夏令時間',date='2020-07-02',url='https://www.facebook.com/keep'),dict(title='重複甲',copy='每週固定的營業時間公告請大家留意一下',date='2020-03-01'),dict(title='重複乙',copy='每週固定的營業時間公告請大家留意一下',date='2020-03-08')]
  R=[row(1,LONG,'01/02/2020 20:00',5000,1500),row(2,'文案後來整個重寫過了跟原本不同','02/09/2020 20:00'),row(3,'七月的時候日期換算也要正確才可以喔這是夏令時間','07/01/2020 09:30',v3=33),row(4,'每週固定的營業時間公告請大家留意一下','03/07/2020 18:00',800),row(5,'每週固定的營業時間公告請大家留意一下','02/29/2020 18:00',300),row(6,'系統裡沒有的舊貼文','05/05/2019 10:00')]
  g=new('lead',posts);g.screenshot(path=OUT/'client-page.png');ok('看得到超過三個月的貼文','已發布 6' in g.inner_text('#view'))
  f=make('Jan-01-2020_Aug-31-2020_1.csv',R);s=up(g,f);ok('預覽',all(x in s for x in('測試粉專','對到 4 篇','不確定 1 篇','略過 1 篇','第一次上傳')));ok('確認前不寫入',not P(g,0).get('perf'));g.screenshot(path=OUT/'confirm.png')
  g.select_option('[data-u="0"]','p1');g.click('[data-a=perfgo]');g.wait_for_timeout(300);q=P(g,0)
  ok('數字正確',{k:q['perf'][k] for k in('views','org','paid','viewers','eng','react','cmt','share')}==dict(views=5000,org=3500,paid=1500,viewers=80,eng=12,react=7,cmt=3,share=2) and q['perf']['asof']=='2020-08-31')
  ok('補網址',q['url'].endswith('pfbid1') and q['mid']=='1001');ok('原有網址不動',P(g,3)['url'].endswith('/keep') and P(g,3)['perf']['v3']==33);ok('手動對應',P(g,1)['mid']=='1002');ok('相同文案用日期分辨',(P(g,4)['mid'],P(g,5)['mid'])==('1005','1004'));ok('不動 IG',not P(g,2).get('perf'))
  s=g.inner_text('#view');ok('每篇的數字固定三欄對齊',g.evaluate("(L=>L.length>2&&[0,1].every(i=>new Set(L.map(n=>Math.round(n.children[i].getBoundingClientRect().x))).size===1)&&L.some(n=>n.children.length===3)&&L.some(n=>n.children.length===2))([...document.querySelectorAll('.pp .perf')].filter(n=>n.textContent.includes('互動數')))"));ok('不顯示瀏覽者','瀏覽者' not in g.inner_text('#view') and P(g,0)['views']==5000);ok('頁面顯示成效',all(x in s for x in('5,000','自主 3,500','付費 1,500','心情 7','留言 3','分享 2','開啟 Facebook 貼文')));ok('不左右捲動',g.evaluate("document.documentElement.scrollWidth<=innerWidth"));g.evaluate("scrollTo(0,200)");g.wait_for_timeout(100);g.screenshot(path=OUT/'perf.png')
  g.click('[data-a=post][data-id=p0]');g.wait_for_timeout(100);ok('貼文裡也有成效和連結','5,000' in g.inner_text('#now') and g.locator('#now a.go').get_attribute('href').endswith('pfbid1') and g.locator('#f-views').count()==0);g.click('#dlg [data-a=close]')
  R[0][8]=9000;s=up(g,make('Jan-01-2020_Sep-30-2020_1.csv',R));ok('再上傳靠編號對應','對到 5 篇' in s and '第一次' not in s);g.click('[data-a=perfgo]');g.wait_for_timeout(300);ok('蓋掉不累加',P(g,0)['perf']['views']==9000)
  ok('舊檔案會提醒','比上次上傳的舊' in up(g,f));g.click('[data-a=perf][data-id]:visible >> nth=-1')
  ok('別的粉專會擋','粉專不同' in up(g,make('b.csv',[row(1,LONG,'01/02/2020 20:00',page='901')])));ok('每日資料會擋','總期間' in up(g,make('c.csv',[R[0],R[0]])));ok('不對的檔案會說明','少了這些欄位' in up(g,make('d.csv',[['1']],['Post ID'])));g.click('[data-a=pdfx]')
  g=new('editor',posts,'amy@test.com');ok('不是負責的小編不能更新',g.locator('[data-a=perf]').count()==0);g=new('editor',posts);ok('負責的小編可以更新',g.locator('[data-a=perf]').count()==1)
  g.evaluate("()=>{const c=(a,b)=>({start:a,end:b,until:1,platforms:['fb'],owner_fb:'boss@test.com'});__S.set('clients/a',{name:'甲店',see:['boss@test.com'],contracts:{x:c('2019-12-01','2020-12-31')}});__S.set('posts/p0',{...__S.get('posts/p0'),contract:'x',status:'ready'});return firebase.firestore().doc('posts/p1').update({contract:'x'})}");g.wait_for_timeout(150)
  s=up(g,f);ok('合約結束後仍可更新，待發布會改成已發布','改成「已發布」' in s);g.click('[data-a=perfgo]');g.wait_for_timeout(300);q=P(g,0);ok('舊合約成效寫入',q['status']=='done' and q['perf']['views']==5000 and q['copy']==LONG)
  if len(sys.argv)>1:
    L=list(csv.DictReader(open(sys.argv[1],encoding='utf-8-sig',newline='')));from datetime import datetime;from zoneinfo import ZoneInfo as Z
    N=30;ps=[dict(title=f'真{i}',copy=r['標題'],date=datetime.strptime(r['發佈時間'],'%m/%d/%Y %H:%M').replace(tzinfo=Z('America/Los_Angeles')).astimezone(Z('Asia/Taipei')).strftime('%Y-%m-%d')) for i,r in enumerate(L[:N])]
    g=new('lead',ps);t0=g.evaluate('performance.now()');s=up(g,sys.argv[1]);print('實檔：',[x for x in s.split('\n') if x.startswith('檔案有')]);g.click('[data-a=perfgo]');g.wait_for_timeout(400)
    ok('實檔全部對應正確',all(P(g,i).get('mid')==L[i]['貼文編號'] and P(g,i)['perf']['views']==int(L[i]['觀看次數']) and P(g,i)['perf']['paid']==int(L[i]['來自加強推廣的貼文的觀看次數']) for i in range(N)))
  print('ERR',er);assert not er,er

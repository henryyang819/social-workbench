# 用 Firebase 模擬器和正式的規則走完整流程：登入、建檔、交接、同時修改、斷線、備份、成效。由 tests/firebase.sh 執行
import csv,functools,http.server,io,json,os,pathlib,subprocess,tempfile,threading,urllib.request
from datetime import date
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent;N=pathlib.Path(os.environ['SP_EMU'])/'node_modules/firebase';T=pathlib.Path(tempfile.mkdtemp());print('截圖在',T)
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(R)));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/index.html'
# 只在測試時把 SDK 指到模擬器，並用假的 Google 憑證代替彈出視窗；網站程式本身不變
HOOK="""
;(()=>{const F=firebase,i=F.initializeApp.bind(F);F.initializeApp=c=>{const a=i({...c,projectId:'demo-sp'});F.firestore().useEmulator('127.0.0.1',8080);const A=F.auth();A.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});A.signInWithPopup=()=>A.signInWithCredential(F.auth.GoogleAuthProvider.credential(JSON.stringify({sub:window.__m,email:window.__m,email_verified:true,name:'測試'})));return a}})();"""
E=lambda m:m+'@example.com';er=[];ok=0
def t(c,n):
  global ok
  assert c,n
  ok+=1;print('✓',n)
def rest(p,b=None,m=None):
  q=urllib.request.Request('http://127.0.0.1:8080/v1/projects/demo-sp/databases/(default)/documents'+p,json.dumps(b).encode() if b is not None else None,{'Authorization':'Bearer owner','Content-Type':'application/json'},method=m);return json.load(urllib.request.urlopen(q))
val=lambda d,k:next(iter(d['fields'][k].values())) if k in d['fields'] else None
docs=lambda c:rest(f'/sp_{c}?pageSize=300').get('documents',[])
with sync_playwright() as p:
  b=p.chromium.launch();CT=[]
  def enter(m):
    c=b.new_context(viewport={'width':1200,'height':950},accept_downloads=True);CT.append(c);g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:er.append(f'{m} {e}'));g.on('console',lambda x:x.type=='error' and 'ERR_' not in x.text and 'Failed to load' not in x.text and er.append(f'{m} {x.text[:300]}'))
    def rt(r):
      u=r.request.url
      if 'gstatic.com/firebasejs' in u:
        f=u.split('/')[-1];r.fulfill(body=(N/f).read_text()+(HOOK if 'firestore' in f else ''),content_type='application/javascript')
      elif u.startswith(('http://127.0.0.1','blob','data')):r.continue_()
      else:r.abort()
    c.route('**/*',rt);c.add_init_script(f"window.__m='{E(m)}'");g.goto(U,wait_until='domcontentloaded');g.click('[data-a=login]');g.wait_for_function("document.querySelector('#nav a')||/不能使用/.test(document.body.innerText)");return g
  def go(g,h):g.evaluate(f"location.hash='{h}'");g.wait_for_selector(f'#nav a[href="#{h}"][aria-current]');g.wait_for_timeout(250)
  def save(g,**k):
    for i,v in k.items():
      n=g.locator('#f-'+i);n.select_option(v) if n.evaluate('n=>n.tagName')=='SELECT' else n.fill(v)
    g.click('.dh [data-a=save]');g.wait_for_selector('#dlg:not([open])',state='attached')
  def op(g,x):go(g,'make');g.locator('tr[data-a=post]',has_text=x).first.click();g.wait_for_selector('#p-copy')
  def cl(g):g.click('.dh [data-a=close]');g.wait_for_timeout(150)
  def see(g,s,x):g.wait_for_function('([s,x])=>[...document.querySelectorAll(s)].some(n=>n.innerText.includes(x)||n.value===x)',arg=[s,x])
  def sure(g,s):g.click(s);g.click(s)
  try:
    g=enter('nobody');t('不能使用' in g.inner_text('main') and not docs('members'),'路人登入被擋，也沒有寫入資料')
    o=enter('owner');t('設定' in o.inner_text('#nav') and '專案進度' in o.inner_text('#nav'),'負責人第一次登入自動成為最高管理者')
    go(o,'setup')
    for m,r in(('ed','editor'),('ed2','editor'),('art','design')):o.click('button.pri[data-a=mem]');save(o,email=E(m),name={'ed':'小編甲','ed2':'小編乙','art':'美工丙'}[m],role=r)
    y=date.today();cm=y.strftime('%Y-%m');nm=f'{y.year+y.month//12}-{y.month%12+1:02d}'
    go(o,'client');o.click('[data-a=cli]');save(o,name='測試診所',contact='王先生');o.click('[data-a=con][data-c]');save(o,start=cm,end=f'{y.year+1}-12')
    o.click('[data-a=proj][data-c]');save(o,name='測試粉專',owner=E('ed'),designer=E('art'),perMonth='2');o.click('[data-a=proj][data-c]');save(o,platform='ig',name='測試IG',owner=E('ed2'),designer=E('art'));t(len(docs('projects'))==2,'建立成員、顧客、合約、專案')
    e=enter('ed');a=enter('art');t([x for x in e.locator('#nav a').all_inner_texts()]==['待辦','主題規劃','貼文製作','顧客'] and a.locator('#nav a').all_inner_texts()==['待辦','貼文製作'],'各身分的選單正確')
    go(e,'plan');t(e.locator('#vp option').count()==1,'小編只看得到自己的專案')
    ti=e.locator('[data-k=title]')
    for i,x in enumerate(('第一篇主題','第二篇主題')):
      ti.nth(i).fill(x);ti.nth(i).blur();e.wait_for_timeout(500);d=e.locator('[data-k=date]').nth(i);d.fill(d.get_attribute('max'));d.blur();e.wait_for_timeout(500)
    P={val(x,'title'):x for x in docs('posts')};t(len(P)==2 and all(val(x,'date') for x in P.values()),'填主題和日期都存進資料庫')
    with e.expect_download():e.click('[data-a=planpdf]')
    see(e,'main','等顧客回覆');sure(e,'[data-a=planok]');see(e,'#toast','已記錄顧客確認時間');t([val(x,'kind') for x in docs('planlog')].count('ok')==1,'主題 PDF 與顧客確認紀錄')
    # 兩條線與美工
    op(e,'第一篇');e.fill('#p-brief','畫一張圖');e.click('[data-a=briefok]');see(e,'#act','製圖中');e.fill('#p-copy','貼文內容一');e.wait_for_function("document.querySelector('#sv').textContent==='已儲存'")
    op(a,'第一篇');subprocess.run(['convert','-size','900x900','plasma:fractal',str(T/'a.png')],check=True);a.set_input_files('#up',str(T/'a.png'));a.wait_for_selector('#imgs [data-a=imgrm]')
    a.fill('#p-src','https://drive.example/x');a.locator('#p-src').blur();see(a,'#sv','已儲存');t(True,'美工可以填原始檔連結');a.fill('#v-reply','請看圖');a.click('[data-a=imgdone]');see(a,'#act','等小編看圖');see(e,'#act','請看圖');t(True,'美工交圖，小編畫面即時更新')
    e.fill('#msg','收到');e.click('[data-a=say]');see(a,'#msgs','收到');t(True,'留言即時出現在另一人的畫面')
    # 同時修改
    op(o,'第一篇');e.click('#p-copy');e.locator('#p-copy').press_sequentially('（小編');o.fill('#p-copy','主管改的版本');o.locator('#p-copy').blur();see(o,'#sv','已儲存');e.locator('#p-copy').press_sequentially('改）');e.wait_for_selector('#dk [data-a=kput]')
    t('主管改的版本' in e.inner_text('#dk') and e.input_value('#p-copy')=='貼文內容一（小編改）' and any(val(x,'copy')=='主管改的版本' for x in docs('posts')),'兩人改同一欄：提醒選擇，沒有蓋掉');e.screenshot(path=T/'clash.png')
    e.set_viewport_size({'width':380,'height':800});t(e.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("#dlg").scrollWidth<=innerWidth'),'手機寬度沒有左右捲動');e.screenshot(path=T/'clash-m.png');e.set_viewport_size({'width':1200,'height':950})
    e.click('#dk [data-a=kput]');see(o,'#p-copy','貼文內容一（小編改）');t(e.is_hidden('#dk'),'選「用我的」後才寫入，提醒消失')
    e.click('[data-a=copyok]');see(e,'#act','文案完成');e.click('[data-a=imgok]');see(e,'#act','待傳顧客')
    with e.expect_download():e.click('[data-a=postpdf]')
    see(e,'#act','等顧客回覆');e.click('[data-a=rev]');e.fill('#v-text','字要大一點');e.reload(wait_until='domcontentloaded');e.wait_for_selector('#nav a');see(e,'#keep','字要大一點');t(True,'意見寫到一半重新整理，會提醒還沒送出');e.screenshot(path=T/'keep.png')
    e.click('#keep [data-a=post]');t(e.input_value('#v-text')=='字要大一點','打開貼文，意見自動帶回');e.check('#v-img');e.fill('#v-note','放大');e.click('[data-a=revgo]');see(e,'#act','改圖中');see(a,'#act','放大');a.click('[data-a=imgdone]');see(e,'#act','美工');e.click('[data-a=imgok]');see(e,'#act','待傳顧客')
    with e.expect_download():e.click('[data-a=postpdf]')
    see(e,'#act','等顧客回覆');sure(e,'[data-a=postok]');see(e,'#act','待發文');e.fill('#v-url','https://www.facebook.com/x/posts/1');e.click('#pubb');see(e,'#act','記錄發文');cl(e);cl(a);cl(o)
    go(e,'todo');t('還沒' not in e.inner_text('#keep') and e.is_hidden('#keep'),'完整走到已發文，沒有留下多餘提醒')
    # 斷線
    op(e,'第二篇');CT[2].set_offline(True);e.fill('#p-copy','斷線時寫的長文章');e.wait_for_selector('#dk [data-a=kput]',timeout=20000);CT[2].set_offline(False)
    e.reload(wait_until='domcontentloaded');e.wait_for_selector('#nav a');e.wait_for_timeout(1500);k=e.locator('#keep [data-a=kput]')
    if k.count():k.click()
    e.wait_for_timeout(1200);t(any(val(x,'copy')=='斷線時寫的長文章' for x in docs('posts')) and e.is_hidden('#keep'),'斷線寫的文章重開後可以存進去')
    # 主題表格撞改；沒存成的舊內容不會被新打的字蓋掉
    go(e,'plan');go(o,'plan');o.select_option('#vp',label=[x for x in o.locator('#vp option').all_inner_texts() if 'FB' in x][0]);o.wait_for_timeout(200);D=lambda g:g.locator('[data-row]').filter(has=g.locator('textarea',has_text='第二篇')).locator('[data-k=desc]')
    D(e).click();D(e).press_sequentially('小編寫');D(o).fill('主管寫');D(o).blur();o.wait_for_timeout(700);D(e).press_sequentially('的說明');D(e).blur();e.wait_for_selector('#keep [data-a=kput]');t('主管寫' in e.inner_text('#keep') and '小編寫的說明' in e.inner_text('#keep'),'主題表格撞改也會問');e.screenshot(path=T/'plan.png')
    e.reload(wait_until='domcontentloaded');e.wait_for_selector('#nav a');see(e,'#keep','小編寫的說明');go(e,'plan');D(e).fill('主管寫，再補充');D(e).blur();e.wait_for_timeout(900);t('小編寫的說明' in e.inner_text('#keep') and any(val(x,'desc')=='主管寫，再補充' for x in docs('posts')),'舊草稿還在，新打的字也有存');sure(e,'#keep [data-a=kdrop]');t(e.is_hidden('#keep'),'選「用同事的」後提醒消失')
    # 表單草稿與同時修改
    go(o,'client');o.locator('[data-a=cli][data-id]').click();o.fill('#f-note','寫到一半');o.keyboard.press('Escape');see(o,'#keep','編輯顧客');o.click('#keep [data-a=kform]');t(o.input_value('#f-note')=='寫到一半' and o.input_value('#f-name')=='測試診所','表單草稿帶回')
    o2=enter('owner');go(o2,'client');o2.locator('[data-a=cli][data-id]').click();save(o2,contact='李小姐',note='別人寫的');o.click('.dh [data-a=save]');see(o,'#dk','別人寫的');o.click('[data-a=fmine]');save(o);c=docs('clients')[0];t(val(c,'note')=='寫到一半' and val(c,'contact')=='李小姐','表單撞改會問，沒動過的欄位保留同事的');o.wait_for_timeout(200);t(o.is_hidden('#keep'),'存好後草稿清掉')
    # 成效
    HD='貼文編號,粉絲專頁編號,粉絲專頁名稱,標題,發佈時間,永久連結,貼文類型,觀看次數,心情數,留言,分享,來自自主貼文的觀看次數,來自加強推廣的貼文的觀看次數'.split(',')
    w=io.StringIO();csv.writer(w).writerows([HD,['1001','777','測試粉專','貼文內容一（小編改）',y.strftime('%m/%d/%Y')+' 01:00','https://www.facebook.com/x/posts/1','相片','500','5','1','1','400','100']]);(T/'p.csv').write_text(w.getvalue(),encoding='utf-8-sig')
    dl=lambda n,k:(T/n).write_bytes(('sep=,\n"瀏覽次數"\n"日期","Primary"\n'+''.join(f'"{cm}-{i:02d}T00:00:00","{i*k}"\n' for i in range(1,11))).encode('utf-16'));dl('v.csv',100);dl('w.csv',7)
    go(e,'client');e.click('[data-a=hist]');e.wait_for_timeout(1200);up=lambda *f:(e.set_input_files('#csv',[str(T/x) for x in f]),e.wait_for_selector('[data-a=csvgo]'),e.click('[data-a=csvgo]') if f==('p.csv',) else None)
    up('p.csv');e.wait_for_selector('#dlg:not([open])',state='attached');h=docs('history');t(len(h)==1 and val(h[0],'how')=='url' and val(docs('projects')[0],'page') or val(docs('projects')[1],'page'),'小編上傳貼文成效並記下粉專')
    up('v.csv','w.csv');e.click('[data-a=csvgo]');see(e,'#toast','請先選');t(not docs('daily'),'沒選是哪張圖表就不會存');S1,S2=e.locator('[data-vw]').all();e.wait_for_timeout(100)
    S1.select_option('進入粉專次數');S2.select_option('瀏覽次數');see(e,'#dlg','可能選反了');e.click('[data-a=csvgo]');e.wait_for_timeout(200);t(not docs('daily'),'兩張選反會擋下來');e.screenshot(path=T/'vw.png');S1.select_option('瀏覽次數');S2.select_option('進入粉專次數');t('可能' not in e.inner_text('#dlg'),'選對後提醒消失')
    e.click('[data-a=csvgo]');e.wait_for_selector('#dlg:not([open])',state='attached');D={val(x,'title'):sum(int(v['integerValue']) for v in x['fields']['d']['mapValue']['fields'].values()) for x in docs('daily')};t(D=={'瀏覽次數':5500,'進入粉專次數':385},'兩種瀏覽次數分開存')
    up('w.csv');e.locator('[data-vw]').select_option('瀏覽次數');see(e,'#dlg','幾乎一樣');t(True,'之後再傳錯也會提醒');e.click('.dh [data-a=close]');e.click('[data-a=nums]');save(e,fans='1234');e.wait_for_timeout(400);t('1,234' in e.inner_text('.accs') and '5,500' in e.inner_text('.accs'),'整體數字可以手動填');e.locator('.acc details summary').click();e.screenshot(path=T/'hist.png')
    # 連結填錯：數字留空，小編改好連結就配對；已從 FB 刪除的可以刪掉
    F=lambda i,x,u:[i,'777','測試粉專',x,y.strftime('%m/%d/%Y')+' 01:00',u,'相片','900','5','1','1','800','100'];k=[x['name'].split('/')[-1] for x in docs('posts') if val(x,'title')=='第一篇主題'][0]
    rest(f'/sp_history/{h[0]["name"].split("/")[-1]}?updateMask.fieldPaths=post',{'fields':{'post':{'stringValue':''}}},'PATCH');rest(f'/sp_posts/{k}?updateMask.fieldPaths=url&updateMask.fieldPaths=date',{'fields':{'url':{'stringValue':'https://www.facebook.com/wrong'},'date':{'stringValue':val(h[0],'date')}}},'PATCH')
    e.wait_for_selector('[data-a=delgone]');t(e.locator('.hc',has_text='找不到這篇').count()==1 and e.locator('[data-a=pair]').count()==0,'配不到的貼文留空並提醒');e.click('[data-a=url]');save(e,url='https://www.facebook.com/x/posts/1');see(e,'#toast','配對好了');t(val(docs('history')[0],'post')==k and e.locator('.hc',has_text='找不到這篇').count()==0,'小編改好連結，立刻配對到數字')
    # 備份
    go(o,'setup')
    with o.expect_download() as d:o.click('[data-a=backup][data-img]')
    j=json.load(open(d.value.path()));t(len(j['posts'])==2 and len(j['files'])==1 and len(j['members'])==4 and any(len(x)>5 for x in j['comments'].values()) and j['daily'] and next(iter(j['posts'].values()))['at']>1e12,'備份檔完整，含留言和圖片');o.screenshot(path=T/'setup.png',full_page=True);t('備份' not in e.inner_text('main'),'小編沒有備份')
    # 刪除、換小編、停用
    go(e,'plan');e.click('[data-a=vm][data-n="-1"]') if '第二篇主題' not in [x.input_value() for x in e.locator('[data-k=title]').all()] else None
    x=e.locator('[data-row]').filter(has=e.locator('textarea',has_text='第二篇'));x.locator('[data-a=delpost]').click();x.locator('[data-a=delpost]').click();e.wait_for_timeout(700);t(len(docs('posts'))==1,'小編刪除還沒開始的貼文')
    go(o,'client');o.locator('.prj',has_text='測試粉專').locator('[data-a=proj]').click();save(o,owner=E('ed2'));o.wait_for_timeout(600);t(all(val(x,'owner')==E('ed2') for c in('posts','plans','planlog','history','daily','files') for x in docs(c)),'換小編：所有資料一起轉給新小編')
    go(e,'make');t('第一篇' not in e.inner_text('main'),'舊小編立刻看不到');e2=enter('ed2');go(e2,'make');e2.click('[data-a=vm][data-n="-1"]') if not e2.locator('tr[data-a=post]').count() else None;see(e2,'main','第一篇');t(True,'新小編看得到')
    go(o,'setup');o.locator('tr[data-a=mem]',has_text='小編甲').click();save(o,off='1');see(e,'#note','權限已變更');e.reload(wait_until='domcontentloaded');see(e,'main','不能使用');t(True,'停用後立刻失去權限')
    go(e2,'client');e2.click('[data-a=hist]');rest(f'/sp_history/{h[0]["name"].split("/")[-1]}?updateMask.fieldPaths=post',{'fields':{'post':{'stringValue':''}}},'PATCH');e2.wait_for_selector('[data-a=delgone]');sure(e2,'[data-a=delgone]');see(e2,'#toast','已刪除平台');t(not docs('posts') and not docs('files') and len(docs('history'))==1,'小編刪除已從 FB 刪掉的貼文，連圖片一起清掉')
    # 還沒開始的合約：新增、加專案、整份刪除；已開始的看不到新增專案（這份剛建立，24 小時內仍可以）
    go(o,'client');n0=[len(docs(k)) for k in('contracts','projects')];fy=y.year+3;o.click('[data-a=con][data-c]');save(o,start=f'{y.year+2}-01',end=f'{y.year+2}-06');o.wait_for_selector('[data-a=delcon]');K=o.locator('.con',has=o.locator('[data-a=delcon]'));K.locator('[data-a=proj][data-c]').click();save(o,name='刪除用',owner=E('ed2'),designer=E('art'));o.wait_for_timeout(300);t([len(docs(k)) for k in('contracts','projects')]==[n0[0]+1,n0[1]+1],'未開始的合約可以加專案')
    k9=[x['name'].split('/')[-1] for x in docs('projects') if val(x,'name')=='刪除用'][0];rest(f'/sp_planlog/zz',{'fields':{'project':{'stringValue':k9},'owner':{'stringValue':E('ed2')},'month':{'stringValue':f'{y.year+2}-01'}}},'PATCH');rest(f'/sp_posts/zz',{'fields':{'project':{'stringValue':k9},'owner':{'stringValue':E('ed2')},'designer':{'stringValue':E('art')},'month':{'stringValue':f'{y.year+2}-01'},'title':{'stringValue':'要刪的'},'status':{'stringValue':'make'},'copyS':{'stringValue':'todo'},'imgS':{'stringValue':'none'}}},'PATCH')
    L0=len(docs('planlog'));o.click('[data-a=delcon]');see(o,'#dlg','1 篇貼文主題');o.click('[data-a=delcongo]');see(o,'#toast','已刪除合約');t([len(docs(k)) for k in('contracts','projects')]==n0 and len(docs('planlog'))==L0-1 and not docs('posts'),'刪除未開始的合約，專案、主題、紀錄一起清掉')
    go(o,'progress');see(o,'main','N/A');go(o,'client');o.locator('.prj',has_text='測試粉專').locator('[data-a=proj]').click();save(o,tFans='2000',tViews='11000');go(o,'progress');see(o,'main','1,234/2,000');see(o,'main','5,500/11,000');see(o,'main','達成率 50.00%');t(True,'專案進度顯示追蹤人數、瀏覽和達成率')
    c=rest(':listCollectionIds',{})['collectionIds'];t(all(x.startswith('sp_') for x in c),'所有集合都是 sp_ 開頭：'+' '.join(c))
  except BaseException:
    for i,c in enumerate(CT):
      for q in c.pages:
        try:q.screenshot(path=T/f'fail{i}.png');print(i,'toast:',q.inner_text('#toast') if q.is_visible('#toast') else '')
        except Exception:pass
    print('ERR',er);raise
  print('完整流程',ok,'項');print('ERR',er);assert not er

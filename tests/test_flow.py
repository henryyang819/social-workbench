# 用假的 Firebase 測接力流程：每平台一位小編、文案與製圖同步、退圖說明、審稿與免審、給客戶的 PDF。最後應印出 ERR []。
# 給一個資料夾當參數，會把 PDF 和截圖存在那裡。
import pathlib,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).resolve().parent;OUT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp())
U=(HERE.parent/'index.html').as_uri()
with sync_playwright() as p:
  b=p.chromium.launch();er=[]
  def ok(n,v):print('ok ' if v else 'BAD',n);v or er.append(n)
  def new(who,role):
    g=b.new_context(viewport={'width':390,'height':800},accept_downloads=True).new_page();g.set_default_timeout(4000)
    g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file','blob')) else r.abort())
    g.add_init_script(path=str(HERE/'mock-firebase.js'));g.goto(U,wait_until='domcontentloaded');g.wait_for_timeout(200)
    g.evaluate("""([who,role])=>{const s=(k,v)=>__S.set(k,v);
     for(const[m,n,r]of[['amy','Amy','editor'],['dee','Dee','design'],['lin','林主管','lead']])s('members/'+m+'@test.com',{name:n,role:r});s('members/boss@test.com',{name:who,role});
     s('clients/a',{name:'甲店',platforms:['fb','ig'],owner_fb:'amy@test.com',owner_ig:'boss@test.com',designer:'dee@test.com',see:['amy@test.com','boss@test.com','dee@test.com']});s('clients/b',{name:'乙店',platforms:['fb'],owner:'boss@test.com',designer:'dee@test.com',see:['amy@test.com','boss@test.com','dee@test.com']});}""",[who,role])
    g.click('[data-a=login]');g.wait_for_timeout(200);return g
  one=lambda g,t:g.evaluate("t=>[...__S].filter(x=>x[0].startsWith('posts/')&&x[1].title===t).map(x=>({...x[1],id:x[0].slice(6)}))[0]",t)
  now=lambda g:g.inner_text('#now')
  def act(g,s):g.click(s);g.wait_for_timeout(120)

  def drag(g,st):
    g.evaluate("st=>{scrollTo(0,0);const c=document.querySelector('.cols');c.style.scrollSnapType='none';c.scrollLeft=document.querySelector('.card').offsetLeft-c.offsetLeft-(['client','ready'].includes(st)?0:700)}",st);a=g.locator('.card').first.bounding_box();b=g.locator(f'.col[data-st={st}]').bounding_box();m=g.mouse
    m.move(a['x']+40,a['y']+20);m.down();m.move(a['x']+60,a['y']+30,steps=4);m.move(b['x']+60,b['y']+60,steps=8);m.move(b['x']+64,b['y']+64,steps=3);m.up();g.wait_for_timeout(200)

  # 一般小編（Ig 是自己負責）
  g=new('小編','editor');g.click('#np');ok('沒選顧客時只列自己負責的平台',g.locator('#pfs input').count()==2)
  g.fill('#f-title','貼文');act(g,'[data-a=save]');ok('要選顧客',one(g,'貼文') is None)
  g.select_option('#f-client','a');ok('小編只能選自己負責的平台',g.locator('#pfs input').count()==1 and g.is_checked('#f-p-ig') and g.input_value('#f-owner')=='boss@test.com')
  g.reload(wait_until='domcontentloaded');g.wait_for_timeout(200)
  g.evaluate("""()=>{const s=(k,v)=>__S.set(k,v);s('members/boss@test.com',{name:'小編',role:'editor'});s('members/amy@test.com',{name:'Amy',role:'editor'});s('members/dee@test.com',{name:'Dee',role:'design'});s('members/lin@test.com',{name:'林主管',role:'lead'});s('clients/a',{name:'甲店',platforms:['fb','ig'],owner_fb:'amy@test.com',owner_ig:'boss@test.com',designer:'dee@test.com',see:['amy@test.com','boss@test.com','dee@test.com']});s('clients/b',{name:'乙店',platforms:['fb'],owner:'boss@test.com',designer:'dee@test.com',see:['amy@test.com','boss@test.com','dee@test.com']})}""")
  g.click('[data-a=login]');g.wait_for_timeout(200);g.click('#drafts button');ok('新貼文草稿記得平台',g.is_checked('#f-p-ig'))
  act(g,'[data-a=save]');q=one(g,'貼文');ok('一篇一個平台',q['platforms']==['ig'])
  act(g,'[data-a=art][data-v=ask]');ok('沒寫說明不能請美工',not one(g,'貼文').get('art'))
  g.fill('#f-brief','方形，放價格');act(g,'[data-a=art][data-v=ask]');q=one(g,'貼文');ok('文案中就能請美工',q['art']=='ask' and q['status']=='copy' and q['brief']=='方形，放價格');ok('兩人同時負責','小編' in now(g) and 'Dee' in now(g) and '方形，放價格' in now(g))
  act(g,'[data-a=art][data-v=done]');act(g,'#now [data-v=making]');act(g,'[data-a=rejgo]');ok('沒寫原因不能退',one(g,'貼文')['art']=='done')
  g.fill('#why','字大一點');g.click('[data-a=close]');ok('退回說明沒送出會攔下',g.evaluate("document.querySelector('#dlg').open"))
  act(g,'[data-a=rejgo]');q=one(g,'貼文');ok('文案中也能退圖',(q['status'],q['art'],q['fix'],q['fixn'])==('copy','ask','字大一點',1) and '第 1 次修改' in now(g))
  act(g,'#now [data-st=making]');act(g,'#now [data-st=check]');ok('圖完成先給小編看','小編看圖' in now(g) and '輪到 小編' in now(g))
  act(g,'#now [data-v=making]');g.fill('#why','換暖色');act(g,'[data-a=rejgo]');q=one(g,'貼文');ok('再退一次',(q['status'],q['fixn'])==('making',2) and '換暖色' in now(g) and 'Dee' in now(g));ok('退回原因留在紀錄','換暖色' in g.inner_text('#msgs'))
  g.screenshot(path=OUT/'reject.png')
  act(g,'#now [data-st=check]');act(g,'#now [data-st=review]');ok('小編不能自己過審',g.locator('#now [data-st=client]').count()==0 and '等主管審稿' in now(g));g.click('[data-a=close]')
  g.evaluate("location.hash='board'");g.set_viewport_size({'width':2200,'height':900});g.wait_for_timeout(100);drag(g,'ready');ok('拖曳也不能跳過審稿',one(g,'貼文')['status']=='review' and '先由主管審稿' in g.inner_text('#toast'))
  drag(g,'making');ok('拖回製圖會要求寫原因',g.is_visible('#why') and one(g,'貼文')['status']=='review');g.click('[data-a=close]');ok('空白的可以直接關',not g.evaluate("document.querySelector('#dlg').open"))
  g.evaluate("location.hash='clients'");g.wait_for_timeout(100);g.click('[data-a=client][data-id=a]');ok('小編不能改免審',g.locator('#f-skip_ig').count()==0);g.click('[data-a=close]')
  # 設成免審後
  g.evaluate("firebase.firestore().doc('clients/a').update({skip_ig:'1'})");g.wait_for_timeout(100);g.evaluate("location.hash='board'");g.wait_for_timeout(100);act(g,'.card');ok('免審小編可直接送客戶',g.locator('#now [data-st=client]').count()==1)
  g.select_option('#f-owner','amy@test.com');act(g,'[data-a=save]');act(g,'.card');ok('換成別的小編就不免審',g.locator('#now [data-st=client]').count()==0)

  # 主管設定與 PDF
  g=new('老闆','lead');g.click('#np');g.fill('#f-title','選平台');g.select_option('#f-client','a');ok('主管可選委託的平台',g.locator('#pfs input').count()==2);act(g,'[data-a=save]');ok('要選平台',one(g,'選平台') is None)
  g.check('#f-p-fb');ok('FB 帶入 FB 小編',g.input_value('#f-owner')=='amy@test.com');g.check('#f-p-ig');ok('換平台就換小編',g.input_value('#f-owner')=='boss@test.com' and g.input_value('#f-designer')=='dee@test.com');g.click('[data-a=close]');g.click('[data-a=drop]') if g.locator('[data-a=drop]').is_visible() else None
  D=lambda n:g.evaluate("n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}",n)
  g.evaluate("location.hash='clients'");g.wait_for_timeout(100);g.click('[data-a=client][data-id=a]');g.click('#cons [data-a=con]');ok('沒委託的平台不顯示',not g.is_visible('#f-owner_th') and g.is_visible('#f-owner_ig'))
  g.select_option('#f-skip_fb','1');g.select_option('#f-owner_fb','boss@test.com');ok('換小編會取消免審',g.input_value('#f-skip_fb')=='');g.select_option('#f-skip_fb','1');g.fill('#f-start',D(-30));g.fill('#f-end',D(300));g.fill('#f-ahead','2');g.screenshot(path=OUT/'client.png');act(g,'[data-a=save]');g.wait_for_timeout(200);ok('免審存好',g.evaluate("(k=>k.skip_fb+k.owner_fb)(Object.values(__S.get('clients/a').contracts)[0])")=='1boss@test.com');g.click('#dlg [data-a=close]')
  g.evaluate("""async()=>{const im=(w,h,c,t)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 200px sans-serif';x.fillText(t,80,300);return k.toDataURL('image/jpeg',.8)};
   [['f1',1200,1200,'#b0460b'],['f2',1080,1350,'#08706b'],['f3',1600,900,'#6b45b8']].forEach((f,i)=>__S.set('files/'+f[0],{data:im(f[1],f[2],f[3],String(i+1))}));
   const d=firebase.firestore(),P={client:'a',status:'client',owner:'boss@test.com',time:'19:30'};
   await d.doc('posts/x').set({...P,title:'三張圖',platforms:['ig'],date:'2026-12-30',copy:'耶誕限定草莓蛋糕開賣囉🍓！酥脆的塔皮，配上滿滿的大湖草莓，每天只做二十個，賣完就沒有了。\\n\\n📍門市自取，或到 https://example.com/order/2026/christmas-strawberry-cake-preorder-very-long-link-that-needs-wrapping-somewhere 預訂。\\n#草莓蛋糕 #耶誕節',images:['f1','f2','f3'].map(id=>({id,th:''}))});
   await d.doc('posts/y').set({...P,title:'長文',platforms:['fb'],date:'2027-01-03',copy:'這是一段很長的文案，用來測試換頁是否正常，標點符號不該跑到行首。'.repeat(75),images:[{id:'f1',th:''}]});
   await d.doc('posts/z').set({...P,title:'還沒審',platforms:['fb'],status:'review',copy:'x'})}""");g.wait_for_timeout(150)
  act(g,'[data-a=pdfall]');g.wait_for_selector('#pdfd[open]',timeout=15000);ok('只放待客戶確認的','共 2 篇' in g.inner_text('#pdfd'));g.wait_for_timeout(200);g.screenshot(path=OUT/'pdf-dialog.png')
  ok('PDF 視窗不左右捲動',g.evaluate("document.querySelector('#pdfd').scrollWidth<=document.querySelector('#pdfd').clientWidth"))
  with g.expect_download() as d:g.click('[data-a=pdfget]')
  d.value.save_as(OUT/'out.pdf');raw=(OUT/'out.pdf').read_bytes();ok('是 PDF 檔',raw.startswith(b'%PDF-1.4') and raw.endswith(b'%%EOF') and d.value.suggested_filename.endswith('.pdf'))
  g.click('[data-a=pdfx]');g.evaluate("location.hash='board'");g.wait_for_timeout(100);act(g,'[data-a=post][data-id=x]');act(g,'[data-a=pdf]');g.wait_for_selector('#pdfd[open]',timeout=15000);ok('單篇 PDF','共 1 篇' in g.inner_text('#pdfd'))
  # 客戶修改：只改文案、只改圖、兩個都改
  g.click('[data-a=pdfx]');X=lambda:g.evaluate("__S.get('posts/x')")
  def back(c,a):
    g.evaluate("firebase.firestore().doc('posts/x').update({status:'client',art:'done'})");g.wait_for_timeout(120);act(g,'#now [data-v=pick]');g.fill('#whyc',c);g.fill('#why',a);act(g,'[data-a=rejgo]');return X()
  q=back('改日期','');ok('只改文案',(q['status'],q['art'])==('copy','done') and '改日期' in now(g) and '改圖方向' not in now(g) and '文案和圖都好了' in now(g))
  q=back('','換背景');ok('只改圖',(q['status'],q['art'])==('making','ask') and '換背景' in now(g) and '文案修改方向' not in now(g))
  q=back('縮短','放大');ok('兩個都改',(q['status'],q['art'],q['fixn'])==('copy','ask',2) and all(x in now(g) for x in('縮短','放大','老闆')));g.screenshot(path=OUT/'both.png')
  act(g,'#now [data-v=pick]') if g.locator('#now [data-v=pick]').count() else None;g.click('[data-a=close]')
  # 給客戶看的期限
  g.evaluate("location.hash='clients'");g.wait_for_timeout(100);ok('舊顧客提醒設定','還沒設定發布前幾天' in g.inner_text('#view'));g.click('[data-a=client]:not([data-id])');g.fill('#f-name','丙店');g.fill('#f-start',D(-5));g.fill('#f-end',D(200));act(g,'[data-a=save]');ok('新顧客必填天數',g.evaluate("document.querySelector('#dlg').open") and '例如 3' in g.inner_text('#toast'))
  g.fill('#f-ahead','3');g.uncheck('#f-p-ig');g.uncheck('#f-p-th');g.select_option('#f-owner_fb','amy@test.com');act(g,'[data-a=save]');ok('天數存好',g.evaluate("Object.values([...__S.values()].find(x=>x.name==='丙店').contracts).map(k=>k.ahead)[0]")==3)
  D=lambda n:g.evaluate("n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}",n)
  # 一次排多篇
  g.locator('article',has_text='丙店').locator('[data-a=plan]').click();ok('自動選平台',g.is_checked('#f-p-fb'));g.fill('#f-d0',D(2));act(g,'[data-a=save]');ok('少主題會說明','第 1 篇還少主題' in g.inner_text('#toast'))
  g.fill('#f-t0','快到了');g.fill('#f-d1',D(40));g.fill('#f-t1','還很久');g.fill('#f-d2',D(3));g.fill('#f-t2','今天要給看');g.screenshot(path=OUT/'plan.png');act(g,'[data-a=save]');g.wait_for_timeout(200)
  q=one(g,'還很久');ok('一次建立三篇',q and q['status']=='plan' and q['owner']=='amy@test.com' and q['platforms']==['fb'] and one(g,'快到了') and one(g,'今天要給看'));ok('排好後到行事曆','月排程' in g.inner_text('#view') and '快到了' in g.inner_text('#view'));ok('草稿清掉',not g.is_visible('#drafts'));g.evaluate("scrollTo(0,520)");g.screenshot(path=OUT/'month.png')
  g.evaluate("location.hash='work'");g.wait_for_timeout(100);g.click('[data-a=as][data-id="amy@test.com"]');v=g.inner_text('#view').split('每個人手上')[0];L=[v.find(x) for x in('逾期','快到了','今天要給看','還不用開始','還很久')];ok('依給客戶看的日期排急件',-1 not in L and L==sorted(L));ok('太早的主題不算手上件數','：2 件' in v)
  act(g,'.item:has-text("快到了")');ok('貼文顯示期限','最晚' in now(g) and '已經過了' in g.inner_text('#cby'));act(g,'#now [data-st=copy]');ok('開始寫文案',one(g,'快到了')['status']=='copy')
  g.click('[data-a=close]');g.evaluate("location.hash='calendar'");g.wait_for_timeout(100);g.click('[data-a=plan]');g.select_option('#f-client','b');ok('選顧客後帶入唯一平台',g.is_checked('#f-p-fb'));g.fill('#f-t0','草稿主題');g.click('[data-a=prow]');g.fill('#f-t4','第五篇');g.evaluate("document.querySelector('#dlg').close()");g.evaluate("location.reload()");g.wait_for_timeout(400)
  g.evaluate("()=>{__S.set('members/boss@test.com',{name:'老闆',role:'lead'});__S.set('clients/b',{name:'乙店',platforms:['fb'],owner:'boss@test.com',see:['amy@test.com','boss@test.com','dee@test.com']})}");g.click('[data-a=login]');g.wait_for_timeout(200);g.click('#drafts button');ok('排主題草稿帶回來',g.input_value('#f-t0')=='草稿主題' and g.is_visible('#f-t4') and g.is_checked('#f-p-fb'))
  print('ERR',er,OUT);assert not er,er

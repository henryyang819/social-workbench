# 社群專案平台：開發說明與交接

社群代操公司的內部工具。負責人和夥伴討論後，決定用這一版**取代**原本的「社群經營工作台」。
舊版完整保留在 `old-workbench` 分支。介面與回覆都用台灣繁體中文；回覆負責人請用白話、可直接照做的步驟，他常用手機。

正式網址：https://henryyang819.github.io/social-workbench/

## 目前進度（接手先看）
`new-platform` 分支的是**已上線**的版本（`main` 和它同步）。權限規則、Firebase 讀寫、草稿、同時修改、備份、瀏覽次數防呆都已完成，並在 Firebase 官方模擬器上用三種身分跑過完整流程。功能還在依負責人的意見增修：

1. 修改先放 `new-platform`，負責人確認後才合併到 `main`。**`main` 一更新，正式網站約兩分鐘後就換掉**，沒有他明確說「上線」不要合併。
2. 真正的 Google 登入和正式資料庫模擬器測不到，要由負責人在正式網站確認（還沒回報結果）。
3. 負責人用 `?demo` 的測試資料決定要改什麼，登入頁和設定頁都有入口。新功能要一起補 `demo.js`。測試資料不可寫進正式資料庫（規則也會擋）。

規則有改時，照負責人要求**把他的 email 填好，用檔案傳給他**（不可提交到儲存庫）。步驟：負責人到 Firebase 主控台「規則」貼上整份規則、發布，再合併。規則檔裡**保留了舊版規則**，所以先發布規則不會影響舊網站；舊網站確定不用後才能刪那一段。新平台一開始是空的，成員、顧客、合約要重新建立。要換回舊版，就把 `main` 還原成 `old-workbench` 的內容，規則不用動。

## 絕對不要做
- 這是**公開**儲存庫。不可放入顧客資料、客戶的匯出檔、員工 email、密碼、服務帳戶金鑰。
- 規則裡的負責人 email 維持 `owner@example.com`，真正的值只在 Firebase 主控台。
- 不要刪除或改寫舊版的 Firestore 資料。新版集合一律加 `sp_` 前綴（`store.js` 的 `X()`），兩邊分開。
- 不做一鍵發文、不做月報（都是負責人決定先不做）。

## 檔案
純靜態，沒有建置步驟。`index.html` 外殼、`style.css`、`app.js` 畫面與流程、`store.js` 資料層（正式＝Firestore，試用＝記憶體，介面相同）、`demo.js` 虛構資料、`pdf.js` 給顧客的 PDF、`csv.js` 解析 Meta 匯出檔、`config.js` Firebase 設定（可公開）。
Firebase 是 Spark 免費方案，SDK 12.15.0 compat，從 gstatic 載入。網址加 `?demo` 可進試用模式並切換身分。

## 角色與權限
| | 最高管理者 admin | 小編 editor | 美工 design |
|---|---|---|---|
| 專案進度 | 全部 | 看不到 | 看不到 |
| 待辦、貼文製作 | 全部 | 自己負責的專案 | 指派給自己的貼文 |
| 主題規劃 | 全部 | 自己負責的專案 | 看不到 |
| 顧客、合約、專案 | 可改 | 只能看自己的 | 看不到 |
| 上傳成效 | 可 | 自己的專案（合約結束後也可） | 不可 |
| 設定、成員 | 可改 | 看不到 | 看不到 |

規則至少要做到：
- 未列名或 `off == '1'` 的人什麼都讀不到。負責人（規則裡的 email）第一次登入會自動建立自己的 admin 資料。
- 非 admin 的查詢一定帶 `owner == 自己`（小編）或 `designer == 自己`（美工），見 `own()`；規則要能放行這種查詢，並擋掉其他範圍。
- `sentAt、okAt、copyAt、briefAt、imgAt、pubAt、stopAt`、`planlog.at`、留言的 `at` 必須等於 `request.time`，人不能自己填日期（負責人特別要求）。確認紀錄只有 admin 能取消。
- `planlog` 和留言只能新增、不能改（刪除還沒開始的合約時，admin 可連同 planlog 一起刪）。
- **合約開始後不能新增專案；還沒開始的合約才能刪除**（連同專案、plans、planlog、posts，見 `delcon`）。補登已經開始的合約時，靠 `madeAt`（伺服器時間）在建立後 24 小時內仍可加專案，見 `canAdd()` 和規則的 `adding()`。
- 合約的月份達到開始月後，`start`／`end` 不能改，只有「提前終止」（`end` 變小且同時寫入 `end0、stopWhy、stopAt、stopBy`）和取消終止例外。
- 小編不能改貼文的 `owner`、`project`；美工只能改 `images、imgS、imgAt、imgSay、last、src`（`src` 是參考或原始檔連結，負責人同意）。
- 小編首次上傳貼文 CSV 時會寫專案的 `page、pageName`（防止傳錯粉專），只開放這兩個欄位。
- 免費方案每天 5 萬次讀取，貼文只讀需要的月份（`months`、`want()`）。查詢只用等於和 `in`，不必另建索引。

另外由規則把關：貼文階段只能照流程走；給顧客確認的內容（copy、brief、images）只有製作中能改；小編只能刪還沒開始的、或已發文的 FB 貼文；留言只有在整篇貼文刪除時才一起刪（`wipe`，同一批寫入）；負責人的成員資料別人不能動。改了規則要跑 `tests/firebase.sh`，並請負責人重新貼上發布。

## 存檔的安全機制
- **草稿**：打字時由 `note()`、`keepSay()`、`keepForm()` 記在 localStorage（`sp-draft|帳號|種類|編號|欄位`，30 天），存成功才刪。沒存成的由 `keepUI()` 顯示在頁面最上面（`#keep`）或視窗裡（`#dk`）。
- **同時修改**：欄位經 `saveKey()` → `putField()`，表單經 `formPut()`，都用 `db.mod`（交易）先讀最新的再寫。資料庫的值和開始編輯時不同就丟出 `clash`，請使用者選，不直接覆蓋。新增可編輯的欄位要走這套，不要直接 `upd`。
- 圖片清單和「完成其中一條線」用 `modPost()`，避免蓋掉同事剛存的。
- **備份**：設定頁，只有 admin。JSON 檔，時間是毫秒，只含 `sp_` 資料，沒有還原功能。
- `Store.fire` 的 `sub` 一定要 `includeMetadataChanges`，否則資料和暫存相同時收不到伺服器確認，畫面會停在讀取中。

## 資料（Firestore，實際名稱前面都有 `sp_`）
| 集合 | 內容 |
|---|---|
| `members/{email 小寫}` | name、role、off |
| `settings/app` | briefW、copyW、imgW、sendW、replyW（發文前幾個上班日）、topic（每月幾日）、hols：{年: [平日放假日]}、brand |
| `clients/{id}` | name、contact、note |
| `contracts/{id}` | client、start、end（YYYY-MM）、madeAt、note（舊欄位，只顯示；備註改寫在顧客）、提前終止：end0、stopWhy、stopAt、stopBy |
| `projects/{id}` | contract、client、cname、name、platform（fb/ig）、start、end、owner、designer、perMonth、tViews、tEng、tFans、tOut、tGroups、needTopic、page、pageName。FB 和 IG 是不同專案 |
| `plans/{專案}_{YYYY-MM}` | n（第幾版）、sentAt、fbAt、confirmBy、okAt、okBy、editAt |
| `planlog/{id}` | 每月主題的確認紀錄：kind（sent/fb/ok/undo）、n、text、confirmBy、by、at |
| `posts/{id}` | project、owner、designer、cname、platform、month、week、date、title、desc、material、copy、brief、src、images[]、status、copyS、imgS、copyAt、briefAt、imgAt、sentAt、replyBy、okAt、okBy、pubAt、url、revN、rev、fix、ask、imgSay、last |
| `posts/{id}/comments` | kind（c 留言／rev 修改意見／log 階段紀錄）、by、text、at。只有一層 |
| `files/{id}` | data（JPEG data URL，70 萬字元以內）、post、owner、designer |
| `history/{專案}_{FB 貼文編號}` | 貼文 CSV 的每篇成效，post 是對應的平台貼文，how 是對應方式 |
| `daily/{專案}_{年}_{雜湊}` | 帳號整體每日數據，title 是圖表名稱，d 是 {日期: 數字} |

## 流程規則（都是負責人確認過的）
- **週次**：週日到週六。跨月的那一週**兩個月都會列出**，貼文歸到**發文日所在的月份**（負責人的決定：1/1 的貼文在 1 月規劃）。例如 12/27–1/2 是 12 月最後一列，也是 1 月第一列；各列只能填 `wr_()` 範圍內的日期。貼文的 `month` 看 `date`，還沒填日期就看是在哪個月新增的；`got()` 會把舊規則存的 month 照日期更正。
- **逾期**：待辦列用 `why()` 說明期限怎麼算的；貼文製作最上面列出其他月份的逾期，避免待辦有、列表卻找不到。
- **每月主題**：填寫 → 產生第 N 版 PDF 傳 LINE → 顧客有意見就改完再產生下一版（各有確認期限）→ 小編按「顧客已確認」。專案可設定不需確認。
- **貼文整體**：製作中 make → 待傳顧客 send → 等顧客回覆 client → 待發文 ready → 已發文 done。
- **製作中有兩條線同時進行**：文案 copyS（todo/done）；圖片 imgS（none 待描述 → doing 製圖 → check 小編看圖 → done，或 skip）。圖片描述可先給美工，不必等文案。兩條都完成由 `settle()` 進到 send。
- **修改中只指顧客有意見**（`fix` 為 true）；小編自己退回美工仍是製作中。顧客可同時要求改文案和圖片，兩人同時改。
- 顧客確認後又改，必須重新確認。成品一律要顧客確認。
- 沒填貼文網址不能按「已發文」。週五發文只提醒、不擋。
- **製作期限只算上班日**（`before()`，週末和平日放假日不算），設定存在 `briefW、copyW、imgW、sendW、replyW`，預設 8、5、4、3、1。以前的 `brief、copy…` 是日曆天，已不使用。每月主題的期限（`topicBy()`）遇到週末或放假日仍是提前（`early()`）。2027 用官方日期，其他年份由 `guess()` 推算並請 admin 核對；農曆表 `LUN` 到 2035 年。
- 顧客不使用這個系統，都由小編用 LINE 溝通後記錄。

## 成效 CSV
- 貼文檔是 UTF-8；每日檔是 UTF-16、第一列 `sep=,`、第二列圖表名稱。
- 貼文檔的時間是**美國太平洋時間**，`pacific()` 換成台灣時間（用節日貼文驗證過）。
- 「Facebook 追蹤人數」是每天新增數，不是總數。
- 瀏覽數＝觀看次數（自主＋加強推廣）；觀看數＝影片觀看 3 秒以上，只給影片。
- **FB 網址是唯一的配對依據**（負責人的決定），見 `matchUp()`、`ukey()`：平台貼文的 `url` 對 CSV 的「永久連結」或「貼文編號」。不用內文或日期猜。「分享」短網址（`shortUrl()`）對不到，會提醒。還沒用真實檔案驗證：FB 的 `pfbid` 網址同一篇可能有不同寫法。
- **配不到就留空，不做手動對應**（負責人的決定）。CSV 涵蓋那一天卻沒有那篇（`inCsv()`），多半是 FB 連結填錯或貼文已從 FB 刪除，由小編自己「修改 FB 連結」或刪除平台上的貼文。改完連結會立刻和已上傳的數字比對。
- 「進入粉專頁面的次數」匯出檔的圖表名稱也叫「瀏覽次數」，檔案本身分不出來。上傳時一定要選是哪一張，分開存成 `瀏覽次數`（總瀏覽）和 `進入粉專次數`；`vkind()` 再和已有的數字比對，可疑時要勾選「核對過了」才能更新。還沒拿到真正的粉專次數檔驗證。
- **單篇貼文的數字只能由 CSV 更新**，不提供手動填。帳號整體數字（FB、IG）先開放「填寫數字」（負責人的決定，之後可能再收回）。FB 的總瀏覽、互動已找到 CSV；追蹤總數沒有 CSV，仍要手動填；IG 還沒有檔案。
- 帳號現況固定五格：追蹤人數（只寫目標）、本月瀏覽、上月瀏覽、本月互動、上月互動；達成率只算本月。互動數的來源見 `mint()`：標題含「互動」的每日檔。**沒有檔案就留空，不用貼文加總代替**（負責人的決定）。FB 的總瀏覽、互動只認上傳的檔案，「填寫數字」只剩追蹤人數；IG 還沒有檔案，先手動填。
- **顧客的「歷史貼文與成效」一次只看一份合約的一個月**（負責人的決定）：預設是進行中的合約、本月（`hnow()`、`hdef()`）；只能切換合約涵蓋且不超過本月的月份（`hms()`）；以前的合約列在最下面，點進去才讀那幾個月的貼文，從最後一個月開始看。帳號現況、貼文和「填寫數字」都跟著選的月份；整份合約的合計在「每月明細」。
- **專案進度頁**（只有 admin）：本月已發、下月主題、追蹤人數、本月瀏覽、本月互動，都是「目前/目標」，沒目標顯示 N/A，沒數字顯示「—」。第一次打開才用 `openPd()` 讀今年和去年的 `daily`（`S.pd`）。
- 每次上傳都是整年度（1/1 至今）的檔案。`cutDaily()` 略過不在合約期間的日子；`gapDaily()`、`gapPosts()` 在上傳前提醒正在看的合約還缺哪幾個月（進行中的合約也檢查上個月，因為 1 月時要含去年 12 月）。只提醒、不擋。貼文檔由合約期間決定，期間外略過。
- 已用真實的「內容互動次數」「瀏覽次數」「Facebook 追蹤人數」匯出檔驗證，加總一致。
- IG 的檔案格式待負責人提供。據公開專案 instapipe 的程式，IG 貼文檔有永久連結、瀏覽、觸及、讚、留言、分享、儲存、追蹤；每日檔和 FB 一樣是 UTF-16。沒看到「3 秒觀看」欄位。未用真實檔案驗證。

## 寫程式的規則
- 資料庫或檔案來的文字放進 HTML 前要經過 `e()`；網址用 `web()` 檢查。寫入一律經過 `wr()`。
- 使用者正在輸入時不可重畫畫面（`typing()`、`pend`），中文輸入法才不會中斷。
- 380px 寬不能左右捲動；淺色、深色都要能讀。
- 圖片放 Firestore 是因為 Cloud Storage 要綁信用卡。
- LINE、FB、IG 內建瀏覽器不能用 Google 登入，由 `loginPage()` 引導。

## 測試
`python3 tests/test_flow.py`、`python3 tests/test_csv.py`、`python3 tests/test_demo.py`、`python3 tests/test_month.py`（跨月的週、上班日期限）：只測試用模式。
`tests/firebase.sh`：在 Firebase 官方模擬器上跑 `test_rules.cjs`（權限，允許和拒絕都測）和 `test_fire.py`（多人同時操作的完整流程）。第一次會下載工具到 `~/.cache/sp-emulator`，需要 Java 21。
最後都應印出 `ERR []`。真正的 Google 登入測不到。


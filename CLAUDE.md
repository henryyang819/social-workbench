# 社群經營工作台：開發說明

社群代操團隊的內部工具，管理 Facebook、Instagram、Threads 貼文從文案到發布的接力，
另有行事曆、顧客、廣告追蹤和每月成果報告。規模約 20 個帳號，每個客戶每週 1–3 篇。
使用者與介面都是台灣繁體中文。回覆負責人時請用繁體中文、白話、給可直接照做的步驟；他常用手機操作。

正式網址：https://henryyang819.github.io/social-workbench/

## 絕對不要做
- 這是**公開**儲存庫。不可放入顧客資料、員工 email、密碼、服務帳戶金鑰。
- `firestore.rules` 裡的負責人 email 維持 `owner@example.com`，真正的值只存在 Firebase 主控台。
- 不要要求或儲存粉專密碼。粉專權限走 Meta 商業管理平台。
- `config.js` 的 Firebase 網頁設定可以公開，保護資料的是規則，不是藏住它。

## 架構
- 純靜態，沒有建置步驟。推到 `main` 就由 GitHub Pages 上線，約一兩分鐘生效。
- `index.html`：全部的樣式、畫面和程式。`config.js`：Firebase 設定。`firestore.rules`：規則範本。
- Firebase（Spark 免費方案）：Google 登入 + Firestore。SDK 用 12.15.0 的 compat 版，從 gstatic 載入。
- **改了 `firestore.rules` 不會自動生效**，要請負責人到主控台「規則」貼上並發布，並提醒他換回自己的 email。

## 資料（Firestore）
| 集合 | 內容 |
|---|---|
| `members/{email 小寫}` | name、role（lead 主管／editor 小編／design 美工／ads 廣告投手）、off（'1' 停用） |
| `clients/{id}` | name、page（粉專網址，月報用）、contact、note、fbpage（匯出檔的粉專編號，防止傳錯檔）、see、sync（還沒整理完的合約變更）、contracts：{合約編號: start、end、until（結束時刻毫秒，給規則用）、platforms（fb/ig/th，委託的平台）、owner_fb／owner_ig／owner_th（各平台小編）、skip_fb／skip_ig／skip_th（'1' 該小編免審）、designer、ahead（發布前幾天要給客戶看）、quota、base（用系統前這份合約已發幾篇）、budget、gv_fb／gv_ig／gv_th（每月瀏覽數目標）、gf_fb／gf_ig／gf_th（合約結束前的目標追蹤人數）}。舊顧客沒有 contracts，條件和 off 直接放在顧客上 |
| `posts/{id}` | title、client、contract（合約編號，空白是不在合約期間）、see、cn（顧客名稱，給看不到顧客資料的美工用）、date、time、due、platforms（陣列，只放一個平台）、status、art（'' 未請美工／ask 製圖中／done 圖好了）、owner、designer、copy、idea（主題說明，會給客戶看）、brief（給美工的內部說明，不給客戶）、fix（改圖方向）、fixc（改文案方向）、fixn（改圖次數）、fixto（舊資料用）、src、images[]、last、views、reach（舊資料）、eng、url、mid（FB 貼文編號）、perf（views、org、paid、viewers、eng、react、cmt、share、v3、v60、asof） |
| `posts/{id}/comments` | by、text、at、sys（階段變更紀錄） |
| `files/{id}` | data（JPEG data URL）、post |
| `metrics/{client}_{YYYY-MM}_{平台}` | fans（追蹤總人數，上傳匯出檔時一起填）、views、gain（新增追蹤）、visits（進入粉專頁面的次數）、viewsto／gainto／visitsto（各自資料到哪天）、dviews／dvisits（當月每日數字的陣列，從 1 日開始）、asof、eng、clicks、reach（舊資料，不再顯示） |
| `ads/{id}` | 走期、預算、花費、成效；以開始日計入月份 |
| `reports/{client}_{YYYY-MM}` | summary、tviews、tposts、tvisits、other、next（各段文字，欄位列在 `RT`）、sent |
| `settings/app` | brand（月報上的公司名稱） |

貼文階段：plan 已排主題 → copy 文案中 → design 待製圖 → making 製圖中 → check 小編看圖 → review 內部審稿 → client 客戶確認 → ready 待發布 → done 已發布。
`ST` 陣列定義每一階段輪到誰，「待辦」頁就是依它算出來的。

接力規則：
- 一篇貼文只屬於一個平台；同一客戶的每個平台只有一位小編。舊顧客只有 `owner`、舊貼文可能有多個平台和 `copyth`，用 `own()` 和 `pfs()` 相容。
- 文案和製圖可以同時進行：`status` 留在 copy，`art` 為 ask 時美工也有待辦。
- 小編可用 `O.plan` 一次排多篇日期和主題（status 為 plan），主管在行事曆的整月排程先看。期限超過七天的主題由 `idle()` 排除，不算手上的件數。
- 檢核點：發布日減 `ahead` 就是最晚給客戶看的日子（`cby()`）。送客戶前以它為期限，製圖時若交圖日更早就用交圖日，見 `goal()`。
- 主管審稿和客戶確認時可只改文案、只改圖或兩者都改：有文案要改就回 copy，只有圖就回 making，都改則 copy 且 `art` 為 ask。
- 退回一律經過 `reject()`，必須寫修改方向，會顯示在階段框最上面並留在紀錄。
- 送客戶前要主管審稿；`skips()` 判斷免審（客戶＋平台＋小編），換小編就失效。畫面的 `gated()` 和規則的 `skips` 要一起改。
- 給客戶的 PDF 由 `makePdf()` 在瀏覽器產生（畫布轉圖片，文字不能複製），只在客戶確認階段出現，不依賴外部服務。

合約：
- 顧客可有多份合約，期間不能重疊，中間可以間斷。貼文依發布日歸到合約，由 `stamp()` 寫入。過往貼文不補登。
- `flat()` 把目前的合約條件攤平到顧客上，所以多數程式直接用 `c.platforms`、`own(c,k)`；跟某一天有關的用 `at(c,日期)`，月報用 `inMonth(c,月份)`。全部合約都結束時 `off` 自動為 '1'。
- 合約結束後，合約和貼文（含留言、圖片）**所有人都只能看，包括主管**；客戶臨時要改就直接到平台上改，系統紀錄不動。唯一能更新的是成效，而且只能透過上傳匯出檔（規則的 `resultsOnly()`），因為月底貼文的完整數字要到期後才有。畫面用 `over()`、`locked()`、`inOver()`，規則用 `open()`、`contractsKept()`。例外只有 `sync()` 更新 see／cn／contract，以及範例資料。月報不受影響，因為最後一個月要到期後才做。
- 規則一次只允許改一份合約，且要在 `sync.con` 寫明是哪一份。補登已結束的合約可以新增，存檔後就鎖住，所以存檔前會再確認一次。

查看範圍（主管看全部；小編看自己負責的平台；美工看被指派的貼文；廣告投手看顧客和廣告）：
- posts、clients、metrics、reports、ads 都有 `see`（email 陣列），規則和查詢都靠它。非主管的查詢一定要帶 `where('see','array-contains',me)`，否則整個查詢會被規則拒絕。新增或修改這些資料時要寫 `see`（`seeP()`、`seeM()`、`seeC()`）。
- 一份貼文的 see 是那份合約和之後各份合約裡同平台的小編、美工，未發布時再加上目前負責的人。所以新小編看得到同平台以前的貼文，新合約換人後舊小編仍看得到舊合約。同一份合約中途換人，舊小編就看不到。
- 合約變更後由主管的瀏覽器執行 `sync()` 重算；中斷時 `sync` 欄位會留著，下次主管登入由 `sweep()` 接續。沒有 `see` 的舊資料也由 `sweep()` 補。
- 小編和美工會讀自己看得到的全部貼文（加日期條件需要另建索引）。貼文累積到讀取量有壓力時再處理。

顧客卡片右上角的齒輪（`gear()`）是編輯入口：基本資料加上所有合約的清單（`conrows()`），新增、編輯合約都從這裡進去，關掉合約視窗會回到顧客視窗。
顧客頁的「帳號現況」（`acct()`）顯示各平台追蹤人數、本月與上月瀏覽數，資料來自 `metrics`。Facebook 由 `acctRead()` 上傳「成果」頁的圖表 CSV：UTF-16 或 UTF-8、第一列 `sep=,`、第二列圖表名稱、之後每天一筆，按月加總。檔案沒有粉專名稱，所以和已存的月份、其他顧客比對來防呆；沒有追蹤總數，上傳時一起填；進入粉專頁面的次數（`visits`）是另一張也叫「瀏覽次數」的圖表，所以有自己的選檔按鈕，並和總瀏覽數比對防呆（還沒看過實際檔案）；不是從 1 日開始的月份不更新；舊檔不蓋新資料。**平台數字只能靠上傳匯出檔更新，不提供手動填寫**（負責人的決定，月報視窗也只填摘要），所以 IG、Threads 要等匯出檔支援。和目標的差距由 `gap()` 顯示。月報的互動沒有平台數字時，用當月貼文的互動加總。

月報（`calc()` 算數字、`repBody()` 排版、`autoT()` 草擬文字、`repText()` 文字版）：
- 順序：目標達成、本月重點、追蹤與瀏覽、貼文成效、進入粉專、其他事項、下月規劃。沒寫的段落不出現，還缺什麼由 `repTodo()` 顯示在月報上方，不會給客戶看到。廣告暫緩，不放進月報。
- 合約累計篇數要讀那位顧客的全部貼文（`withAll()`），並加上 `base`；合約是整數個月時才算總目標，避免給客戶不確定的數字。
- 追蹤總人數上傳時要選算在哪個月，因為月報通常隔月初才做。
- 每日圖表 `line()` 是線圖，文字用 HTML 才不會在手機縮小。粉絲年齡、性別、城市只能截圖，決定不放。

更新成效（顧客頁的 `cpage()`）：
- 上傳 Meta Business Suite 的 Facebook 貼文 CSV（中文欄位、總期間）。`readPerf()` 解析，`pair()` 配對：先看貼文編號，再看網址，最後看文案相似度和日期；不確定的由使用者選，不在系統裡的略過。確認後才寫入。
- 數字是累計值，重傳是覆蓋不是相加。匯出檔的時間看起來是美國太平洋時間，由 `twDate()` 換成台灣日期（這是從實際檔案的發文時段推定）。
- 同時把觀看次數寫進 `views`、互動寫進 `eng`，供月報的「互動最高的貼文」使用。
- 顧客頁用 `allOf()` 只讀那一位顧客的全部貼文。只有主管和該顧客的 FB 小編看得到按鈕。
- 已結束合約的貼文也能更新成效。匯出檔裡有的貼文一定已經發布，所以對到的「待發布」會一起改成「已發布」。
- **畫面只用瀏覽數（次數），不用瀏覽者（人數）**：次數可以跨天、跨貼文相加，人數不行。`perf.viewers` 有存但不顯示。廣告仍用「觸及」，那是廣告後台的名稱。
- IG、Threads 尚未支援，等負責人提供匯出檔。**客戶的匯出檔不可放進儲存庫。**

## 為什麼這樣做
- **圖片存在 Firestore**：Cloud Storage 需要綁信用卡的 Blaze 方案。所以上傳時縮到長邊 1600、70 萬字元以內（單一文件上限 1 MiB），並在貼文裡存小縮圖，清單不必讀大圖。影片和原始檔用雲端硬碟連結（`src`）。
- **只讀未完成的貼文和近幾個月**：免費方案每天 5 萬次讀取。翻到更早的月份時由 `need()` 擴大範圍。不要改成一次讀全部。
- **圖片陣列用 arrayUnion / arrayRemove**，避免兩人同時上傳互相覆蓋。
- **LINE、FB、IG 內建瀏覽器不能用 Google 登入**，`loginPage()` 會引導改用外部瀏覽器。
- 負責人第一次登入會自動建立自己的主管資料；其他人要先由主管加入名單。

## 寫程式的規則
- 所有資料庫來的文字放進 HTML 前要經過 `e()`；圖片來源要符合 `JPG` 格式。
- 寫入一律經過 `wr()`，它負責排隊和錯誤訊息。
- 中文輸入法選字時不可重畫畫面（`comp` 旗標）。
- 編輯視窗：沒存的內容由 `keep()` 存在本機草稿（localStorage，30 天），`thaw()` 帶回；`clash()` 在儲存前檢查同事是否改了同一欄，撞到就請使用者選，不可直接覆蓋；`follow()` 讓沒動過的欄位跟著資料庫更新。新增可編輯的欄位要能走這套流程。
- 顏色：底色只用黑白灰，彩色保留給貼文階段（`.s-copy` 到 `.s-done` 設定 `--s`）。逾期用 `--hot`。
- 380px 寬的手機不能左右捲動；淺色、深色都要能讀。
- 新增集合時，`COL`、`firestore.rules` 和這份說明要一起改。

## 測試
`python3 tests/test.py`：用假的 Firebase 跑登入、建立、交接、傳圖、月報，最後應印出 `ERR []`。
`python3 tests/test_safety.py`：測草稿、同時編輯、留言、刪除權限、備份、登入提示，同樣應印出 `ERR []`。
`python3 tests/test_flow.py [資料夾]`：測各平台小編、排主題、給客戶看的期限、同步製圖、退回說明、審稿與免審、PDF，同樣應印出 `ERR []`。
`python3 tests/test_perf.py [匯出檔]`：測更新成效的解析、配對和防呆，同樣應印出 `ERR []`。
`python3 tests/test_scope.py [資料夾]`：測合約、續約、換小編和查看範圍，同樣應印出 `ERR []`。
`python3 tests/test_report.py [資料夾]`：測月報的目標、累計、趨勢圖、草擬和下月規劃，同樣應印出 `ERR []`。
它們測不到真正的 Google 登入和 Firestore 規則，這兩項要在正式網站上手動確認。

## 現況與之後的方向
- 目前是試用版。查看範圍見上面。只有主管能管理成員、新增或刪除顧客、管理合約、指定各平台小編與免審。
- 試用期間只有主管能刪除貼文（規則和畫面都有擋），備份也只有主管看得到按鈕。備份是 JSON 檔，還沒有還原功能。
- 範例資料在 `loadDemo()`，每筆都有 `demo: true`，全部虛構；`wipeDemo()` 連留言和圖片一起清掉。新增欄位時，範例也要補上。
- 登入維持彈出視窗。網站在 github.io 時，整頁跳轉登入會被 Safari 擋，要搬到 Firebase Hosting 才適合改。
- 已決定**先不做一鍵發文**。發布時複製文案、下載圖片，再到 Meta Business Suite 發。
- 可能的下一步：輪到誰就通知（LINE 或 email）、給顧客的確認連結、自動備份。
- GitHub Pages 不適合長期營運公司網站，正式使用時同一套檔案可搬到 Firebase Hosting。

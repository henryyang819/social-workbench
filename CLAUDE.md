# 社群專案平台：開發說明與交接

社群代操公司的內部工具。負責人和夥伴討論後，決定用這一版**取代**原本的「社群經營工作台」。
舊版完整保留在 `old-workbench` 分支。介面與回覆都用台灣繁體中文；回覆負責人請用白話、可直接照做的步驟，他常用手機。

正式網址：https://henryyang819.github.io/social-workbench/

## 目前進度（接手先看）
`new-platform` 分支是**已由負責人試用、確認過流程的版本**，但只在試用模式（`?demo`，資料在記憶體）測過。還沒完成：

1. **寫新的 `firestore.rules`**（見「權限」）。舊規則不適用：角色、集合都不同。
2. 用真正的 Firebase 走過一次登入和讀寫。`store.js` 的 Firestore 部分還沒對真的資料庫跑過。
3. 從舊版帶回安全機制：未儲存草稿、兩人同時改同一欄的提醒、備份（舊版的 `keep()`、`clash()` 可參考）。
4. 負責人確認後才合併到 `main`。**`main` 一更新，正式網站約兩分鐘後就換掉**，沒有他明確說「上線」不要合併。

上線步驟要一起說明：負責人到 Firebase 主控台「規則」貼上新規則、換回自己的 email、發布，再合併。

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
| 待辦、貼文製作 | 全部 | 自己負責的專案 | 指派給自己的貼文 |
| 主題規劃 | 全部 | 自己負責的專案 | 看不到 |
| 顧客、合約、專案 | 可改 | 只能看自己的 | 看不到 |
| 上傳成效 | 可 | 自己的專案（合約結束後也可） | 不可 |
| 設定、成員 | 可改 | 看不到 | 看不到 |

規則至少要做到：
- 未列名或 `off == '1'` 的人什麼都讀不到。負責人（規則裡的 email）第一次登入會自動建立自己的 admin 資料。
- 非 admin 的查詢一定帶 `owner == 自己`（小編）或 `designer == 自己`（美工），見 `own()`；規則要能放行這種查詢，並擋掉其他範圍。
- `sentAt、okAt、copyAt、briefAt、imgAt、pubAt、stopAt`、`planlog.at`、留言的 `at` 必須等於 `request.time`，人不能自己填日期（負責人特別要求）。確認紀錄只有 admin 能取消。
- `planlog` 和留言只能新增、不能改。
- 合約的月份達到開始月後，`start`／`end` 不能改，只有「提前終止」（`end` 變小且同時寫入 `end0、stopWhy、stopAt、stopBy`）和取消終止例外。
- 小編不能改貼文的 `owner`、`project`；美工只能改 `images、imgS、imgAt、imgSay、last`。
- 小編首次上傳貼文 CSV 時會寫專案的 `page、pageName`（防止傳錯粉專），只開放這兩個欄位。
- 免費方案每天 5 萬次讀取，貼文只讀需要的月份（`months`、`want()`）。查詢只用等於和 `in`，不必另建索引。

## 資料（Firestore，實際名稱前面都有 `sp_`）
| 集合 | 內容 |
|---|---|
| `members/{email 小寫}` | name、role、off |
| `settings/app` | brief、copy、img、send、reply（發文前幾天）、topic（每月幾日）、hols：{年: [平日放假日]}、brand |
| `clients/{id}` | name、contact、note |
| `contracts/{id}` | client、start、end（YYYY-MM）、note、提前終止：end0、stopWhy、stopAt、stopBy |
| `projects/{id}` | contract、client、cname、name、platform（fb/ig）、start、end、owner、designer、perMonth、tViews、tEng、tFans、tOut、tGroups、needTopic、page、pageName。FB 和 IG 是不同專案 |
| `plans/{專案}_{YYYY-MM}` | n（第幾版）、sentAt、fbAt、confirmBy、okAt、okBy、editAt |
| `planlog/{id}` | 每月主題的確認紀錄：kind（sent/fb/ok/undo）、n、text、confirmBy、by、at |
| `posts/{id}` | project、owner、designer、cname、platform、month、week、date、title、desc、material、copy、brief、src、images[]、status、copyS、imgS、copyAt、briefAt、imgAt、sentAt、replyBy、okAt、okBy、pubAt、url、revN、rev、fix、ask、imgSay、last |
| `posts/{id}/comments` | kind（c 留言／rev 修改意見／log 階段紀錄）、by、text、at。只有一層 |
| `files/{id}` | data（JPEG data URL，70 萬字元以內）、post、owner、designer |
| `history/{專案}_{FB 貼文編號}` | 貼文 CSV 的每篇成效，post 是對應的平台貼文，how 是對應方式 |
| `daily/{專案}_{年}_{雜湊}` | 帳號整體每日數據，title 是圖表名稱，d 是 {日期: 數字} |

## 流程規則（都是負責人確認過的）
- **週次**：週日到週六，跨月的週歸到起始日的月份。
- **每月主題**：填寫 → 產生第 N 版 PDF 傳 LINE → 顧客有意見就改完再產生下一版（各有確認期限）→ 小編按「顧客已確認」。專案可設定不需確認。
- **貼文整體**：製作中 make → 待傳顧客 send → 等顧客回覆 client → 待發文 ready → 已發文 done。
- **製作中有兩條線同時進行**：文案 copyS（todo/done）；圖片 imgS（none 待描述 → doing 製圖 → check 小編看圖 → done，或 skip）。圖片描述可先給美工，不必等文案。兩條都完成由 `settle()` 進到 send。
- **修改中只指顧客有意見**（`fix` 為 true）；小編自己退回美工仍是製作中。顧客可同時要求改文案和圖片，兩人同時改。
- 顧客確認後又改，必須重新確認。成品一律要顧客確認。
- 沒填貼文網址不能按「已發文」。週五發文只提醒、不擋。
- 期限遇到週末或平日放假日，提前到前一個上班日（`early()`）。2027 用官方日期，其他年份由 `guess()` 推算並請 admin 核對；農曆表 `LUN` 到 2035 年。
- 顧客不使用這個系統，都由小編用 LINE 溝通後記錄。

## 成效 CSV
- 貼文檔是 UTF-8；每日檔是 UTF-16、第一列 `sep=,`、第二列圖表名稱。
- 貼文檔的時間是**美國太平洋時間**，`pacific()` 換成台灣時間（用節日貼文驗證過）。
- 「Facebook 追蹤人數」是每天新增數，不是總數。
- 瀏覽數＝觀看次數（自主＋加強推廣）；觀看數＝影片觀看 3 秒以上，只給影片。
- 比對順序見 `matchUp()`：以前對過的、網址、內文相似度（7 天內）、同一天只有一篇、手動。
- **已知風險**：舊版發現「進入粉專頁面的次數」匯出檔的圖表名稱也叫「瀏覽次數」，而新版只用圖表名稱區分，傳到這張圖會蓋掉總瀏覽數。上線前要加防呆。
- IG 的檔案格式待負責人提供。

## 寫程式的規則
- 資料庫或檔案來的文字放進 HTML 前要經過 `e()`；網址用 `web()` 檢查。寫入一律經過 `wr()`。
- 使用者正在輸入時不可重畫畫面（`typing()`、`pend`），中文輸入法才不會中斷。
- 380px 寬不能左右捲動；淺色、深色都要能讀。
- 圖片放 Firestore 是因為 Cloud Storage 要綁信用卡。
- LINE、FB、IG 內建瀏覽器不能用 Google 登入，由 `loginPage()` 引導。

## 測試
`python3 tests/test_flow.py`、`python3 tests/test_csv.py`，最後都應印出 `ERR []`。只測試用模式，測不到 Google 登入和 Firestore 規則。

## 待負責人決定
- 舊版曾決定「帳號數字只能靠匯出檔更新、不能手動填」，新版為了 IG 和追蹤總數開放「填寫數字」。要不要保留？

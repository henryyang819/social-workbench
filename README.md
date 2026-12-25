# 社群經營工作台

社群代操團隊的內部工作台：貼文接力、行事曆、顧客、廣告、月報。
網頁放在 GitHub Pages；Google 登入和資料由 Firebase 處理。

## 第一次設定（約需 Firebase 與 GitHub 各一個帳號）

### 1. 建立 Firebase 專案
1. 到 https://console.firebase.google.com 新增專案，方案維持免費的 Spark，不用綁信用卡。
2. 「Authentication」→ 開始使用 → 登入方式 → 啟用 **Google**。
3. 「Firestore Database」→ 建立資料庫 → 標準版 → 選離台灣近的地區（例如 asia-east1）→ **正式版模式**。地區選定後不能改。
4. 在 Firestore 的「規則」分頁，貼上 `firestore.rules` 的全部內容，把 `owner@example.com` 換成你的 Google 帳號（小寫），按「發布」。

### 2. 連接網頁
1. 「專案設定」→「一般」→「你的應用程式」→ 新增網頁應用程式。
2. 把畫面上的 `apiKey`、`authDomain`、`projectId`、`appId` 貼到 `config.js`。這些值可以公開。

### 3. 放上 GitHub
1. 建立新的**公開**儲存庫，把這個資料夾的檔案都放進去。
2. Settings → Pages → Source 選 **Deploy from a branch**，分支選 `main`、`/ (root)`。
3. 回到 Firebase「Authentication」→「設定」→「授權網域」，新增 `你的帳號.github.io`。

### 4. 開始使用
1. 你先登入。第一次登入會自動成為主管。
2. 到「團隊」新增同事的 Google 帳號 email，再把網址傳給他們。

## 權限
- 沒在名單上的人：能打開網址，但看不到任何資料。
- 成員：看得到所有顧客，可以更新貼文、廣告、月報。
- 主管：另外可以管理成員、新增或刪除顧客、指定各平台的小編與免審、審稿、刪除貼文、下載備份。

## 注意
- 儲存庫是公開的，**不要**把顧客資料、密碼或同事 email 放進來。資料都在 Firebase。
- 免費方案上限：資料 1 GiB，每天讀取 5 萬次、寫入 2 萬次。圖片會壓縮後存進資料庫，最占空間。
- 免費方案沒有自動備份。主管可到「團隊」→「備份」下載，建議每週一次。備份檔含顧客資料，不要放進這個儲存庫。

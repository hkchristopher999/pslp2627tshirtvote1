# 2026–2027 聯校親子運動會 · 供應商資料及投票系統

目標網站：`https://pslp2627tshirtvote1.vercel.app`

這是以**原本 Vercel + Neon Postgres 版**為基礎的增量更新。包含以下四個頁面：

| 網址 | 權限 | 用途 |
|---|---|---|
| `/index.html` | 公開 | 原有 16 款服裝設計圖片展示（保留） |
| `/vote.html` | 班代表登入 | 原有 16 款設計投票（保留） |
| `/suppliers.html` | 公開 | **新增**三間運動衫供應商資料及比較（包括圖片、價錢、尺碼表及連結） |
| `/supplier-vote.html` | 班代表登入 | **新增**三間供應商票數填報、修改、總票數、排名及班別進度 |

> **重要：**不需要重新建立 Vercel Project / Neon 資料庫，不要刪除原來的 Neon 資料庫或 `class_votes` 表。新的 `supplier_votes` 表在首次使用時自動建立，原來的 16 款設計票數不受影響。

## A. 上傳 GitHub 舊有 Repository

1. 先備份目前 Repository（尤其是 `images/`），保留你的原有 16 款設計圖片檔。
2. 將 ZIP 內**下列檔案及資料夾**按原路徑放進已連接 Vercel 的 GitHub Repository 根目錄，取代同名的舊版本（如有）：

```text
index.html                          ← 更新選單，原內容保留
vote.html                           ← 更新選單，原功能保留
suppliers.html                      ← 新增公開供應商資料
supplier-vote.html                  ← 新增供應商投票
assets/
  supplier-pages.css                ← 新增樣式
  supplier-info.js                  ← 新增放大圖片操作
  supplier-vote.js                  ← 新增投票介面
  suppliers/                       ← 新增供應商圖片
    vendor-*.webp
api/
  supplier-votes.js                 ← 新增 API
  supplier-summary.js               ← 新增 API
  login.js                          ← 原有登入 API
  logout.js                         ← 原有登出 API
  me.js                             ← 原有登入狀態 API
  votes.js                          ← 原有設計票數 API
  summary.js                        ← 原有設計總結果 API
lib/
  voting.js                         ← 加入供應商資料表及統計函數
package.json                        ← 原有 Neon 依賴
vercel.json                         ← 原有 Vercel 設定
images/                             ← **保留舊網站圖片，不在此 ZIP 內**
```

3. 將修改 Commit 到 Vercel 正在部署的分支。Vercel 自動 Deploy，或到 Deployments 對最新版本執行 Redeploy。
4. 如果原來網站使用另一套代碼或 API，**請先比對**再覆蓋，以免舊版改動流失。此更新基於先前交付的 Vercel + Neon 原始版本。

## B. Vercel 重要設定

維持原本 Production 環境的：

- `DATABASE_URL`：現有 Neon PostgreSQL 連線字串
- `VOTE_SESSION_SECRET`：既有的登入 Cookie 簽署密鑰，至少 32 字元
- `VOTE_PASSWORD_SUFFIX`：如原來自訂過便維持，預設為 `111111`

**不要更改 `DATABASE_URL`／Neon Project，亦不要改掉 `VOTE_SESSION_SECRET`**，否則可能造成資料庫不同或之前登入 Cookie 失效。新增頁面沿用原 API `/api/login` 及同一組班別登入資料。

需要有權建立資料表的 DB 帳戶：首度讀取新 API 時程式會自動執行：

```sql
CREATE TABLE IF NOT EXISTS supplier_votes (
  class_id TEXT PRIMARY KEY,
  votes JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

新表 `supplier_votes` 與原表 `class_votes` 完全分開；提交某班的新供應商票數，只會更新其 `supplier_votes` 紀錄，**不會改動原來的 16 件設計票數**。

## C. 部署完成後的網址

- 家長供應商資料：**https://pslp2627tshirtvote1.vercel.app/suppliers.html**
- 班代表供應商投票：**https://pslp2627tshirtvote1.vercel.app/supplier-vote.html**

從首頁也可直接進入兩個新頁面。

## D. 測試方法（請勿在正式選票中留下示範數字）

1. 打開 `/suppliers.html`，檢查三間供應商和圖片能正常顯示。
2. 打開 `/supplier-vote.html`，選班別（例如 `K2C`），輸入你原來的班別登入密碼（預設 `K2C111111`）。
3. 輸入三間供應商票數，例如 2、3、1，按「儲存票數」。總票數應顯示 6。
4. 登出；以另一個班別登入，填報 4、0、2。總票數應增加至 12，供應商各累計為 6、3、3。
5. 重新以第一個班別登入，將原來 2、3、1 修改為 1、3、1，總票數應變成 11，而非重複增加。
6. **正式開始投票前請將測試數字改回正確數字或清除資料表的示範紀錄。**注意：將數字全部改為 0 仍會顯示「已填報」，如果要恢復「未填報」，需要從 `supplier_votes` 表刪除對應班別測試紀錄。

## E. 常見錯誤

| 現象 | 處理 |
|---|---|
| 404 / 找不到 `suppliers.html` | 檢查 GitHub 根目錄和 Vercel Root Directory 是否一致；確認部署是最新 Commit |
| 登入頁面顯示伺服器回應無效 | 檢查 `api/`、`lib/voting.js`、`package.json` 已上傳；到 Vercel Functions Logs 查看錯誤 |
| 登入成功但供應商投票讀取錯誤 | 確認 `DATABASE_URL` 有效、Neon 角色有建立表格權限；檢查 `/api/supplier-votes` 的回應 |
| 新頁面票數是 0 | 原設計票數不會匯入供應商投票（兩輪獨立）；先登入儲存新投票 |
| 圖片 404 | 確認 `assets/suppliers/*.webp` 已連同 HTML 上傳；`images/` 仍需保留 |
| Production 和 Preview 票數不同 | 檢查 Vercel Environment Variables 及 Neon Branch，兩個環境可能使用不同分支 |

## F. 供應商報價備註

資料由附件《2027 年 Sports Day Tee 供應商》整理，**並非已核實的最新報價**。

- **廣州吉川**：以 RMB ¥26 × 500 件計為 RMB ¥13,000，按附件使用的 1.2 換算系數為 **HK$15,600（未計運費）**，與原附件比較表的 HK$14,560 不同。須向供應商確認最終報價及運費。
- **4orsports**：報價文段為 HK$150／件樣板費（確認下單退回），附件最後一頁另有 $153 字樣；需核實。
- **印衫研究所**：附有 210g 款式報價，同時另提及「210G 棉料 +HK$5／件」，建議確認是否包含在基礎報價中。另外附件連結寫 `gildan-76000`，圖片則標示 `HA00 Hammer 210G`，應確認產品型號。

## G. 安全與公平性提醒

班別密碼依既有需求為「班別 + 111111」，容易推測。系統沿用原有登入保護及登入失敗限制，但這並不等同每班獨立隨機密碼。若需正式確認投票人身分，建議改成每班獨立隨機密碼及設定投票截止／鎖定機制。此版**未加入投票截止自動鎖定**，不會自行停收選票。

---

製作項目：新增兩個頁面 + 兩個 API + 供應商資料、圖片與操作介面。沒有更改原 16 款設計的投票紀錄，也沒有直接替你操作 Vercel 生產環境。

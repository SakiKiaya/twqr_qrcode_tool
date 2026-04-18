# TWQR 浮動產生器（Tampermonkey Userscript）

這是一個參考 `showmethemoney` 概念所製作的 Tampermonkey 油猴腳本，目的是在任何網頁中提供一個可快速輸入資料並產生 **TWQR / TWQRP 轉帳 QR Code** 的浮動工具。

使用者可以透過右下角浮動按鈕開啟面板，輸入：

- 銀行代碼
- 帳號
- 金額（可選）

接著快速產生對應的 TWQRP 字串與 QR Code，方便使用手機銀行或支援 TWQR 的 App 進行掃描。

---

## 功能特色

- 以 **Tampermonkey Userscript** 形式運作
- 在任意網頁右下角顯示浮動工具按鈕
- 支援輸入銀行代碼、帳號、金額
- 產生對應的 **TWQRP** 字串
- 顯示 QR Code
- 支援一鍵複製 TWQRP 內容
- 自動保存上次輸入資料
- 使用 `MutationObserver` 等待頁面可用，避免單純使用 `setTimeout`
- 採用 ES6+ 語法與必要錯誤處理

---

## 適用情境

適合以下需求：

- 快速產生 TWQR 收款碼
- 測試不同銀行 App 對 TWQRP 格式的支援程度
- 在桌面瀏覽器中快速建立可掃描的轉帳資訊
- 作為研究與驗證 TWQR 格式的前端工具

---

## 安裝方式

1. 先安裝瀏覽器擴充套件：
   - Tampermonkey
2. 在 Tampermonkey 中建立新腳本
3. 將本專案提供的 userscript 程式碼貼上並儲存
4. 重新整理任意網頁
5. 右下角應會出現 `TWQR` 浮動按鈕

---

## 使用方式

1. 點擊右下角 `TWQR` 按鈕
2. 輸入以下資料：
   - 銀行代碼（3 碼）
   - 帳號（最多 16 碼）
   - 金額（可留空）
3. 點擊「產生 QR」
4. 取得：
   - QR Code
   - 對應的 TWQRP 字串
5. 若需要分享或除錯，可點擊「複製 TWQRP」

---

## 注意事項

- 部分銀行 App 對 **金額欄位** 的支援可能不一致。
- 若掃描失敗，可先測試：
  - 不填金額
  - 改用其他支援 TWQR 的 App
- 若使用外部 QR 函式庫版本遇到載入問題，可改用：
  - 內嵌版 QR encoder
  - 或不依賴外部 JS 的 QR 顯示方式

---

## 專案結構建議

```text
project/
├─ README.md
└─ twqr_qrcode_tool.user.js

```

---

## 開發重點

本腳本開發時遵循以下原則：

- **標準 Metadata Header**
- **避免 unsafeWindow 依賴**
- **符合動態頁面需求**
- **加上錯誤處理與例外保護**
- **以 ES6+ 語法撰寫，提高可讀性與維護性**

---

## 參考資料

以下為本專案相關的參考網址：

1. TWPay API / TWQR 相關參考  
   https://github.com/jefflin555/twpay_api?tab=CC0-1.0-1-ov-file

2. TWQR 格式分析文章  
   https://blog.tzing.tw/posts/twqr-format-86f19eba

3. quickchart.io 作為內建產生QR Code的引擎
   https://quickchart.io/
   

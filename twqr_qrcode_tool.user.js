// ==UserScript==
// @name         TWQR 浮動產生器（無外部 QR JS 版）
// @namespace    https://github.com/SakiKiaya/twqr_qrcode_tool
// @version      1.1.0
// @author       OpenAI
// @description  在任何網頁右下角加入 TWQR / TWQRP 轉帳 QR Code 產生器，移除外部 qrcode JS 相依。
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @license      MIT
// ==/UserScript==

(() => {
  'use strict';

  const STORAGE_KEYS = {
    bankCode: 'twqr_bank_code',
    accountId: 'twqr_account_id',
    amount: 'twqr_amount',
    collapsed: 'twqr_collapsed',
  };

  const DEFAULTS = {
    bankCode: '',
    accountId: '',
    amount: '',
    collapsed: true,
  };

  const safeGet = (key, fallback = '') => {
    try {
      const value = GM_getValue(key, fallback);
      return value ?? fallback;
    } catch (error) {
      console.error('[TWQR] GM_getValue failed:', error);
      return fallback;
    }
  };

  const safeSet = (key, value) => {
    try {
      GM_setValue(key, value);
    } catch (error) {
      console.error('[TWQR] GM_setValue failed:', error);
    }
  };

  const waitForBody = async () => {
    if (document.body) return document.body;

    return new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        if (document.body) {
          observer.disconnect();
          resolve(document.body);
        }
      });

      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    });
  };

  const normalizeBankCode = (value) => value.replace(/\D/g, '').slice(0, 3);

  const normalizeAccountId = (value) => value.replace(/\D/g, '').slice(0, 16);

  const normalizeAmount = (value) => {
    const cleaned = value.replace(/[^\d.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length <= 1) return cleaned;
    return `${parts[0]}.${parts.slice(1).join('')}`;
  };

  const generateTWQRPUrl = ({ bankCode, accountId, amount }) => {
    const cleanBankCode = normalizeBankCode(bankCode);
    const cleanAccountId = normalizeAccountId(accountId);

    if (!/^\d{3}$/.test(cleanBankCode)) {
      throw new Error('銀行代碼必須為 3 碼數字');
    }

    if (!/^\d{1,16}$/.test(cleanAccountId)) {
      throw new Error('帳號必須為 1~16 碼數字');
    }

    const baseUrl = 'TWQRP://xn--gmqw5ax42ad01c/158/02/V1';
    const params = new URLSearchParams();

    params.append('D5', cleanBankCode);
    params.append('D6', cleanAccountId.padStart(16, '0'));

    if (amount !== '' && amount != null) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error('金額必須為大於 0 的數字');
      }

      params.append('D10', '901');
      params.append('D1', Math.floor(numericAmount * 100).toString());
    }

    return `${baseUrl}?${params.toString()}`;
  };

  const buildQrImageUrl = (content) => {
    // 使用圖片 URL 直接產生 QR，避免 @require / sandbox 問題
    return `https://quickchart.io/qr?text=${encodeURIComponent(content)}&size=220&margin=2`;
  };

  const injectStyles = () => {
    GM_addStyle(`
      #tm-twqr-root {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2147483646;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans TC", Arial, sans-serif;
        color: #111827;
      }

      #tm-twqr-fab {
        width: 56px;
        height: 56px;
        border: none;
        border-radius: 999px;
        background: #2563eb;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 10px 24px rgba(0,0,0,0.24);
      }

      #tm-twqr-fab:hover {
        filter: brightness(1.05);
      }

      #tm-twqr-panel {
        width: 360px;
        max-width: calc(100vw - 24px);
        margin-top: 12px;
        background: #ffffff;
        border: 1px solid rgba(0,0,0,0.08);
        border-radius: 16px;
        box-shadow: 0 16px 48px rgba(0,0,0,0.22);
        overflow: hidden;
      }

      .tm-twqr-hidden {
        display: none !important;
      }

      .tm-twqr-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px;
        border-bottom: 1px solid rgba(0,0,0,0.08);
        background: #f8fafc;
      }

      .tm-twqr-title {
        font-size: 15px;
        font-weight: 700;
      }

      .tm-twqr-subtitle {
        margin-top: 2px;
        font-size: 12px;
        color: #6b7280;
      }

      .tm-twqr-close {
        border: none;
        background: transparent;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
        color: #374151;
      }

      .tm-twqr-body {
        padding: 16px;
      }

      .tm-twqr-field {
        display: block;
        margin-bottom: 12px;
      }

      .tm-twqr-label {
        display: block;
        margin-bottom: 6px;
        font-size: 13px;
        font-weight: 600;
        color: #374151;
      }

      .tm-twqr-input {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid #d1d5db;
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 14px;
        outline: none;
        background: #fff;
        color: #111827;
      }

      .tm-twqr-input:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 3px rgba(37,99,235,0.15);
      }

      .tm-twqr-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 8px;
      }

      .tm-twqr-btn {
        border: none;
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
      }

      .tm-twqr-btn-primary {
        background: #2563eb;
        color: #fff;
      }

      .tm-twqr-btn-secondary {
        background: #e5e7eb;
        color: #111827;
      }

      .tm-twqr-output {
        margin-top: 16px;
        padding: 14px;
        border-radius: 12px;
        background: #f9fafb;
        border: 1px solid rgba(0,0,0,0.06);
      }

      .tm-twqr-qrcode-wrap {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 220px;
        margin-bottom: 12px;
        border: 1px dashed #cbd5e1;
        border-radius: 12px;
        background: #fff;
      }

      .tm-twqr-qrcode-img {
        width: 220px;
        height: 220px;
        object-fit: contain;
        display: none;
      }

      .tm-twqr-qrcode-placeholder {
        font-size: 13px;
        color: #6b7280;
      }

      .tm-twqr-url {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        line-height: 1.5;
        word-break: break-all;
        color: #1f2937;
        white-space: pre-wrap;
      }

      .tm-twqr-status {
        min-height: 20px;
        margin-top: 10px;
        font-size: 12px;
      }

      .tm-twqr-status.ok {
        color: #047857;
      }

      .tm-twqr-status.error {
        color: #b91c1c;
      }

      .tm-twqr-note {
        margin-top: 12px;
        font-size: 12px;
        line-height: 1.6;
        color: #6b7280;
      }

      .tm-twqr-footer {
        margin-top: 10px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        color: #6b7280;
      }

      .tm-twqr-mini-btn {
        border: 1px solid #d1d5db;
        background: #fff;
        border-radius: 8px;
        padding: 6px 8px;
        cursor: pointer;
        font-size: 12px;
      }
    `);
  };

  const createUI = () => {
    const root = document.createElement('div');
    root.id = 'tm-twqr-root';

    root.innerHTML = `
      <button id="tm-twqr-fab" type="button" title="開啟 TWQR 工具">TWQR</button>

      <section id="tm-twqr-panel" class="tm-twqr-hidden" aria-label="TWQR 產生器">
        <div class="tm-twqr-header">
          <div>
            <div class="tm-twqr-title">TWQR 轉帳 QR 產生器</div>
            <div class="tm-twqr-subtitle">移除外部 qrcode JS 相依版本</div>
          </div>
          <button class="tm-twqr-close" type="button" title="關閉">×</button>
        </div>

        <div class="tm-twqr-body">
          <label class="tm-twqr-field">
            <span class="tm-twqr-label">銀行代碼（3 碼）</span>
            <input id="tm-twqr-bankCode" class="tm-twqr-input" type="text" inputmode="numeric" maxlength="3" placeholder="例如 808" />
          </label>

          <label class="tm-twqr-field">
            <span class="tm-twqr-label">帳號（最多 16 碼）</span>
            <input id="tm-twqr-accountId" class="tm-twqr-input" type="text" inputmode="numeric" maxlength="19" placeholder="例如 1234567890123" />
          </label>

          <label class="tm-twqr-field">
            <span class="tm-twqr-label">金額（可留空）</span>
            <input id="tm-twqr-amount" class="tm-twqr-input" type="text" inputmode="decimal" placeholder="例如 100 或 100.5" />
          </label>

          <div class="tm-twqr-actions">
            <button id="tm-twqr-generate" class="tm-twqr-btn tm-twqr-btn-primary" type="button">產生 QR</button>
            <button id="tm-twqr-copy" class="tm-twqr-btn tm-twqr-btn-secondary" type="button">複製 TWQRP</button>
          </div>

          <div class="tm-twqr-output">
            <div class="tm-twqr-qrcode-wrap">
              <img id="tm-twqr-img" class="tm-twqr-qrcode-img" alt="TWQR QR Code" />
              <div id="tm-twqr-placeholder" class="tm-twqr-qrcode-placeholder">尚未產生 QR Code</div>
            </div>

            <div id="tm-twqr-url" class="tm-twqr-url">尚未產生</div>
            <div id="tm-twqr-status" class="tm-twqr-status"></div>

            <div class="tm-twqr-note">
              注意：部分銀行 App 對金額欄位（D1）的支援可能不一致；若掃描失敗，可先嘗試不填金額再產生。
            </div>

            <div class="tm-twqr-footer">
              <span>快捷鍵：Alt + Q</span>
              <button id="tm-twqr-clear" class="tm-twqr-mini-btn" type="button">清空</button>
            </div>
          </div>
        </div>
      </section>
    `;

    return root;
  };

  const setStatus = (el, message, type = '') => {
    el.textContent = message || '';
    el.className = `tm-twqr-status ${type}`.trim();
  };

  const showQrImage = (imgEl, placeholderEl, content) => {
    return new Promise((resolve, reject) => {
      const url = buildQrImageUrl(content);

      imgEl.onload = () => {
        imgEl.style.display = 'block';
        placeholderEl.style.display = 'none';
        resolve();
      };

      imgEl.onerror = () => {
        imgEl.style.display = 'none';
        placeholderEl.style.display = 'block';
        placeholderEl.textContent = 'QR 載入失敗';
        reject(new Error('QR 圖片載入失敗'));
      };

      imgEl.src = url;
    });
  };

  const clearQrImage = (imgEl, placeholderEl) => {
    imgEl.removeAttribute('src');
    imgEl.style.display = 'none';
    placeholderEl.style.display = 'block';
    placeholderEl.textContent = '尚未產生 QR Code';
  };

  const init = async () => {
    try {
      await waitForBody();

      if (document.querySelector('#tm-twqr-root')) return;

      injectStyles();

      const root = createUI();
      document.body.appendChild(root);

      const fab = root.querySelector('#tm-twqr-fab');
      const panel = root.querySelector('#tm-twqr-panel');
      const closeBtn = root.querySelector('.tm-twqr-close');
      const generateBtn = root.querySelector('#tm-twqr-generate');
      const copyBtn = root.querySelector('#tm-twqr-copy');
      const clearBtn = root.querySelector('#tm-twqr-clear');

      const bankCodeInput = root.querySelector('#tm-twqr-bankCode');
      const accountInput = root.querySelector('#tm-twqr-accountId');
      const amountInput = root.querySelector('#tm-twqr-amount');

      const imgEl = root.querySelector('#tm-twqr-img');
      const placeholderEl = root.querySelector('#tm-twqr-placeholder');
      const urlEl = root.querySelector('#tm-twqr-url');
      const statusEl = root.querySelector('#tm-twqr-status');

      const loadState = () => {
        bankCodeInput.value = safeGet(STORAGE_KEYS.bankCode, DEFAULTS.bankCode);
        accountInput.value = safeGet(STORAGE_KEYS.accountId, DEFAULTS.accountId);
        amountInput.value = safeGet(STORAGE_KEYS.amount, DEFAULTS.amount);

        const collapsed = safeGet(STORAGE_KEYS.collapsed, DEFAULTS.collapsed);
        panel.classList.toggle('tm-twqr-hidden', Boolean(collapsed));
      };

      const saveState = () => {
        safeSet(STORAGE_KEYS.bankCode, normalizeBankCode(bankCodeInput.value));
        safeSet(STORAGE_KEYS.accountId, normalizeAccountId(accountInput.value));
        safeSet(STORAGE_KEYS.amount, amountInput.value.trim());
      };

      const togglePanel = (forceOpen = null) => {
        const shouldOpen = forceOpen ?? panel.classList.contains('tm-twqr-hidden');
        panel.classList.toggle('tm-twqr-hidden', !shouldOpen);
        safeSet(STORAGE_KEYS.collapsed, !shouldOpen);

        if (shouldOpen) {
          setTimeout(() => bankCodeInput.focus(), 0);
        }
      };

      const handleGenerate = async () => {
        try {
          saveState();

          const bankCode = normalizeBankCode(bankCodeInput.value);
          const accountId = normalizeAccountId(accountInput.value);
          const amount = normalizeAmount(amountInput.value.trim());

          bankCodeInput.value = bankCode;
          accountInput.value = accountId;
          amountInput.value = amount;

          const twqr = generateTWQRPUrl({
            bankCode,
            accountId,
            amount,
          });

          urlEl.textContent = twqr;
          await showQrImage(imgEl, placeholderEl, twqr);
          setStatus(statusEl, 'QR Code 已產生', 'ok');
        } catch (error) {
          console.error('[TWQR] generate failed:', error);
          urlEl.textContent = '產生失敗';
          clearQrImage(imgEl, placeholderEl);
          setStatus(statusEl, error instanceof Error ? error.message : '未知錯誤', 'error');
        }
      };

      const handleCopy = () => {
        try {
          const content = urlEl.textContent?.trim();
          if (!content || content === '尚未產生' || content === '產生失敗') {
            throw new Error('目前沒有可複製的 TWQRP 內容');
          }

          GM_setClipboard(content, 'text');
          setStatus(statusEl, '已複製到剪貼簿', 'ok');
        } catch (error) {
          console.error('[TWQR] copy failed:', error);
          setStatus(statusEl, error instanceof Error ? error.message : '複製失敗', 'error');
        }
      };

      const handleClear = () => {
        bankCodeInput.value = '';
        accountInput.value = '';
        amountInput.value = '';
        urlEl.textContent = '尚未產生';

        safeSet(STORAGE_KEYS.bankCode, '');
        safeSet(STORAGE_KEYS.accountId, '');
        safeSet(STORAGE_KEYS.amount, '');

        clearQrImage(imgEl, placeholderEl);
        setStatus(statusEl, '已清空欄位', 'ok');
      };

      const onInput = (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement)) return;

        if (target === bankCodeInput) {
          target.value = normalizeBankCode(target.value);
        } else if (target === accountInput) {
          target.value = normalizeAccountId(target.value);
        } else if (target === amountInput) {
          target.value = normalizeAmount(target.value);
        }

        saveState();
      };

      fab.addEventListener('click', () => togglePanel());
      closeBtn.addEventListener('click', () => togglePanel(false));
      generateBtn.addEventListener('click', () => { void handleGenerate(); });
      copyBtn.addEventListener('click', handleCopy);
      clearBtn.addEventListener('click', handleClear);

      bankCodeInput.addEventListener('input', onInput);
      accountInput.addEventListener('input', onInput);
      amountInput.addEventListener('input', onInput);

      [bankCodeInput, accountInput, amountInput].forEach((input) => {
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            void handleGenerate();
          }
        });
      });

      document.addEventListener('keydown', (event) => {
        if (event.altKey && event.key.toLowerCase() === 'q') {
          event.preventDefault();
          togglePanel();
        }

        if (event.key === 'Escape' && !panel.classList.contains('tm-twqr-hidden')) {
          togglePanel(false);
        }
      });

      loadState();

      if (bankCodeInput.value && accountInput.value) {
        void handleGenerate();
      }

      console.log('[TWQR] initialized');
    } catch (error) {
      console.error('[TWQR] init failed:', error);
    }
  };

  void init();
})();

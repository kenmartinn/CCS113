// ══════════════════════════════════════════════════════════════
//  CCS Bank ATM Simulation — script.js  (Complete Version)
// ══════════════════════════════════════════════════════════════

const API_URL     = 'api.php';
const PIN_LENGTH  = 6;
const TOTAL_STEPS = 9;

// ── API Helper ────────────────────────────────────────────────
async function api(action, data = {}) {
    try {
        const res = await fetch(`${API_URL}?action=${action}`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(data),
        });
        return await res.json();
    } catch (e) {
        console.error('API error:', e);
        return { success: false, message: 'Server unreachable.' };
    }
}

// ── App State ─────────────────────────────────────────────────
let draggingCard  = null;
let dragOffsetX   = 0, dragOffsetY = 0;
let pin           = '';
let attempts      = 0;
let activeCard    = null;
let sessionActive = false;
let selectedLang  = 'English';
let selectedAcct  = 'Savings';
let withdrawAmt   = 0;
let collected     = { cash: false, card: false, receipt: false };
const ghostEl     = document.getElementById('ghostCard');

// ══════════════════════════════════════════════════════════════
//  BOOT
// ══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
    if (!window.cardCache) window.cardCache = [];
    initDragListeners();
});

function initDragListeners() {
    document.querySelectorAll('.tray-card').forEach((el, idx) => {
        el.addEventListener('mousedown',  (e) => startDrag(e, idx, el));
        el.addEventListener('touchstart', (e) => startDragTouch(e, idx, el), { passive: false });
    });
}

// ══════════════════════════════════════════════════════════════
//  UI HELPERS
// ══════════════════════════════════════════════════════════════
function showPanel(id) {
    document.querySelectorAll('.screen-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function buildSteps(containerId, current) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    for (let i = 1; i <= TOTAL_STEPS; i++) {
        const d = document.createElement('div');
        d.className = 'step-dot' + (i < current ? ' done' : i === current ? ' active' : '');
        el.appendChild(d);
    }
}

function fmt(n) {
    return '₱' + parseFloat(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
}

// ══════════════════════════════════════════════════════════════
//  DRAG & DROP
// ══════════════════════════════════════════════════════════════
function startDrag(e, idx, el) {
    if (sessionActive) return;
    e.preventDefault();
    draggingCard = idx;
    const r = el.getBoundingClientRect();
    dragOffsetX = e.clientX - r.left;
    dragOffsetY = e.clientY - r.top;
    showGhost(idx, e.clientX, e.clientY);
    el.classList.add('dragging');
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup',   onDragEnd);
}
function onDragMove(e) { moveGhost(e.clientX, e.clientY); checkNearSlot(e.clientX, e.clientY); }
function onDragEnd(e)  {
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup',   onDragEnd);
    tryDrop(e.clientX, e.clientY);
}

function startDragTouch(e, idx, el) {
    if (sessionActive) return;
    e.preventDefault();
    const t = e.touches[0];
    draggingCard = idx;
    const r = el.getBoundingClientRect();
    dragOffsetX = t.clientX - r.left;
    dragOffsetY = t.clientY - r.top;
    showGhost(idx, t.clientX, t.clientY);
    el.classList.add('dragging');
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend',  onTouchEnd);
}
function onTouchMove(e) { e.preventDefault(); const t = e.touches[0]; moveGhost(t.clientX, t.clientY); checkNearSlot(t.clientX, t.clientY); }
function onTouchEnd(e)  {
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend',  onTouchEnd);
    const t = e.changedTouches[0];
    tryDrop(t.clientX, t.clientY);
}

function showGhost(idx, cx, cy) {
    const c = window.cardCache[idx];
    ghostEl.className = c.cssClass;
    ghostEl.id = 'ghostCard';
    ghostEl.innerHTML = `
        <div class="tc-top"><div class="tc-chip"></div>${c.brandHTML}</div>
        <div class="tc-num">${c.number}</div>
        <div class="tc-name">${c.holder.split(' ')[0]}</div>`;
    ghostEl.style.display = 'block';
    moveGhost(cx, cy);
}
function moveGhost(cx, cy) {
    ghostEl.style.left = (cx - dragOffsetX) + 'px';
    ghostEl.style.top  = (cy - dragOffsetY) + 'px';
}
function hideGhost() { ghostEl.style.display = 'none'; }

function checkNearSlot(cx, cy) {
    const slot = document.getElementById('cardSlot');
    const r    = slot.getBoundingClientRect();
    const near = cx > r.left-60 && cx < r.right+60 && cy > r.top-60 && cy < r.bottom+60;
    slot.classList.toggle('drop-ready', near);
    ghostEl.classList.toggle('near-slot', near);
}

function tryDrop(cx, cy) {
    const slot = document.getElementById('cardSlot');
    const r    = slot.getBoundingClientRect();
    const hit  = cx > r.left-50 && cx < r.right+50 && cy > r.top-50 && cy < r.bottom+50;
    slot.classList.remove('drop-ready');
    ghostEl.classList.remove('near-slot');
    hideGhost();
    const trayEl = document.getElementById('trayCard-' + draggingCard);
    if (trayEl) trayEl.classList.remove('dragging');
    if (hit && draggingCard !== null) insertCard(draggingCard);
    draggingCard = null;
}

// ══════════════════════════════════════════════════════════════
//  STEP 1 — INSERT CARD
// ══════════════════════════════════════════════════════════════
function insertCard(idx) {
    activeCard    = window.cardCache[idx];
    sessionActive = true;

    const trayEl = document.getElementById('trayCard-' + idx);
    if (trayEl) trayEl.classList.add('used');
    document.getElementById('slotHint').style.display = 'none';

    const slot = document.getElementById('cardSlot');
    slot.style.borderColor = 'rgba(0,229,255,0.7)';
    slot.style.boxShadow   = 'inset 0 3px 6px rgba(0,0,0,0.9),0 0 22px rgba(0,229,255,0.5)';

    setTimeout(() => {
        slot.style.borderColor = '';
        slot.style.boxShadow   = '';
        buildSteps('steps_lang', 2);
        showPanel('s_language');
    }, 380);
}

// ══════════════════════════════════════════════════════════════
//  STEP 2 — LANGUAGE
// ══════════════════════════════════════════════════════════════
function selectLanguage(lang) {
    selectedLang = lang;
    pin = ''; attempts = 0;
    [0,1,2].forEach(i => document.getElementById('dot'+i).classList.remove('used'));
    document.getElementById('attemptMsg').textContent = '';
    document.getElementById('pinScreenTitle').textContent = 'ENTER 6-DIGIT PIN';
    document.querySelectorAll('.key-btn, .key-action-btn').forEach(b => b.disabled = false);
    updatePinDisplay();
    generateKeypad();
    buildSteps('steps_pin', 3);
    showPanel('s_pin');
}

// ══════════════════════════════════════════════════════════════
//  STEP 3 — PIN (Randomized Keypad)
// ══════════════════════════════════════════════════════════════
function generateKeypad() {
    const kp = document.getElementById('keypad');
    kp.innerHTML = '';
    [1,2,3,4,5,6,7,8,9,0]
        .sort(() => Math.random() - 0.5)
        .forEach(n => {
            const btn = document.createElement('button');
            btn.className   = 'key-btn';
            btn.textContent = n;
            btn.onclick     = () => pressNumber(n);
            kp.appendChild(btn);
        });
}

function updatePinDisplay() {
    document.getElementById('pinDisplay').textContent =
        '●'.repeat(pin.length) + '○'.repeat(PIN_LENGTH - pin.length);
}

function pressNumber(num) {
    if (pin.length < PIN_LENGTH) {
        pin += num;
        updatePinDisplay();
        if (pin.length === PIN_LENGTH) setTimeout(submitPIN, 180);
    }
}

function erasePIN() { pin = pin.slice(0, -1); updatePinDisplay(); }
function clearPIN() { pin = ''; updatePinDisplay(); }

async function submitPIN() {
    if (pin.length < PIN_LENGTH) {
        document.getElementById('attemptMsg').textContent = 'Enter 6 digits.';
        return;
    }

    const result = await api('check_pin', { id: activeCard.id, pin });

    if (result.success) {
        activeCard = result.card;
        document.getElementById('menuTitle').textContent =
            activeCard.type + ' · ' + activeCard.holder.split(' ')[0];
        buildSteps('steps_menu', 4);
        showPanel('s_menu');
    } else {
        attempts++;
        if (attempts <= 3) document.getElementById('dot' + (attempts - 1)).classList.add('used');

        const left = 3 - attempts;

        if (left > 0) {
            document.getElementById('attemptMsg').textContent =
                `Wrong PIN — ${left} attempt${left !== 1 ? 's' : ''} left`;
            pin = '';
            updatePinDisplay();
            generateKeypad(); // Reshuffle after each failed attempt
        } else {
            // 3rd failed attempt — lock card
            document.getElementById('attemptMsg').textContent = 'CARD LOCKED!';
            pin = '';
            updatePinDisplay();
            document.querySelectorAll('.key-btn, .key-action-btn').forEach(b => b.disabled = true);
            setTimeout(() => showPanel('s_locked'), 800);
        }
    }
}

// ══════════════════════════════════════════════════════════════
//  STEP 4 — MENU
// ══════════════════════════════════════════════════════════════
function goWithdraw()   { buildSteps('steps_account', 5); showPanel('s_account'); }

function checkBalance() {
    showPanel('s_balance');
    document.getElementById('balanceText').textContent = fmt(activeCard.balance);
}

function exitATM() {
    showPanel('s_processing');
    document.getElementById('processingText').textContent = 'ENDING SESSION...';
    setTimeout(ejectCard, 1200);
}

// ══════════════════════════════════════════════════════════════
//  STEP 5 — ACCOUNT TYPE
// ══════════════════════════════════════════════════════════════
function selectAccount(type) {
    selectedAcct = type;
    document.getElementById('withdrawAmount').value   = '';
    document.getElementById('withdrawMsg').textContent = '';
    buildSteps('steps_amount', 6);
    showPanel('s_amount');
}

// ══════════════════════════════════════════════════════════════
//  STEP 6 — AMOUNT
// ══════════════════════════════════════════════════════════════
function goConfirm() {
    const amount = parseInt(document.getElementById('withdrawAmount').value);
    const msg    = document.getElementById('withdrawMsg');

    if (isNaN(amount) || amount <= 0)                { msg.textContent = 'Enter a valid amount.'; return; }
    if (amount < 100)                                { msg.textContent = 'Minimum withdrawal is ₱100.'; return; }
    if (amount % 100 !== 0)                          { msg.textContent = 'Amount must be a multiple of ₱100.'; return; }
    if (amount > parseFloat(activeCard.balance))     { msg.textContent = 'Insufficient balance. Overdraft not allowed.'; return; }

    withdrawAmt = amount;
    const fee   = parseFloat(activeCard.fee) || 0;
    const total = amount + fee;

    document.getElementById('cf_card').textContent   = activeCard.type;
    document.getElementById('cf_acct').textContent   = selectedAcct;
    document.getElementById('cf_amount').textContent = fmt(amount);
    document.getElementById('cf_fee').textContent    = fee > 0 ? fmt(fee) : 'FREE';
    document.getElementById('cf_total').textContent  = fmt(total);
    buildSteps('steps_confirm', 7);
    showPanel('s_confirm');
}

// ══════════════════════════════════════════════════════════════
//  STEP 7 — PROCESS WITHDRAWAL
// ══════════════════════════════════════════════════════════════
async function processWithdraw() {
    const fee = parseFloat(activeCard.fee) || 0;

    showPanel('s_processing');
    document.getElementById('processingText').textContent = 'PROCESSING...';

    const result = await api('withdraw', { id: activeCard.id, amount: withdrawAmt, fee });

    if (!result.success) {
        showPanel('s_menu');
        alert('Transaction failed: ' + (result.message || 'Unknown error'));
        return;
    }

    activeCard.balance = result.new_balance;

    const now = new Date();
    document.getElementById('r_date').textContent    = now.toLocaleDateString('en-PH', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
    document.getElementById('r_card').textContent    = activeCard.type + ' ' + activeCard.number.slice(-5);
    document.getElementById('r_acct').textContent    = selectedAcct;
    document.getElementById('r_lang').textContent    = selectedLang;
    document.getElementById('r_amount').textContent  = fmt(withdrawAmt);
    document.getElementById('r_fee').textContent     = fee > 0 ? fmt(fee) : 'FREE';
    document.getElementById('r_balance').textContent = fmt(result.new_balance);

    showDispenser(withdrawAmt);

    setTimeout(() => {
        collected = { cash: false, card: false, receipt: false };
        ['ci_cash','ci_card','ci_receipt'].forEach(id => {
            document.getElementById(id).classList.remove('taken');
        });
        document.getElementById('collectMsg').textContent = '';
        buildSteps('steps_collect', 8);
        showPanel('s_collect');
    }, 1800);
}

// ── Cash Dispenser ────────────────────────────────────────────
function showDispenser(amount) {
    const area  = document.getElementById('dispenserArea');
    const bills = document.getElementById('cashBills');
    area.style.display = 'flex';
    bills.innerHTML    = '';
    bills.classList.remove('ejected');

    const count = Math.min(Math.ceil(amount / 500), 5);
    for (let i = 0; i < count; i++) {
        const b = document.createElement('div');
        b.className   = 'cash-bill';
        b.textContent = '₱500';
        bills.appendChild(b);
    }
    setTimeout(() => bills.classList.add('ejected'), 100);
}

function hideDispenser() {
    const area  = document.getElementById('dispenserArea');
    const bills = document.getElementById('cashBills');
    bills.classList.remove('ejected');
    bills.innerHTML = '';
    setTimeout(() => { area.style.display = 'none'; }, 300);
}

// ══════════════════════════════════════════════════════════════
//  STEP 8 — COLLECT ITEMS
// ══════════════════════════════════════════════════════════════
function collectItem(type) {
    collected[type] = true;
    const idMap = { cash: 'ci_cash', card: 'ci_card', receipt: 'ci_receipt' };
    document.getElementById(idMap[type]).classList.add('taken');

    if (type === 'cash')    hideDispenser();
    if (type === 'receipt') showPanel('s_receipt');

    const allDone = collected.cash && collected.card && collected.receipt;
    if (allDone) {
        document.getElementById('collectMsg').textContent = '✓ ALL ITEMS COLLECTED';
        setTimeout(() => { buildSteps('steps_finish', 9); showPanel('s_finish'); }, 900);
    } else {
        const remaining = Object.entries(collected)
            .filter(([, v]) => !v)
            .map(([k]) => k.toUpperCase());
        document.getElementById('collectMsg').textContent = 'Still need: ' + remaining.join(', ');
    }
}

// ══════════════════════════════════════════════════════════════
//  EJECT CARD
// ══════════════════════════════════════════════════════════════
function ejectCard() {
    const slot = document.getElementById('cardSlot');
    slot.style.borderColor = 'rgba(0,255,144,0.7)';
    slot.style.boxShadow   = 'inset 0 3px 6px rgba(0,0,0,0.9),0 0 22px rgba(0,255,144,0.4)';
    setTimeout(() => {
        slot.style.borderColor = '';
        slot.style.boxShadow   = '';
        buildSteps('steps_finish', 9);
        showPanel('s_finish');
    }, 600);
}

// ══════════════════════════════════════════════════════════════
//  NEW TRANSACTION — Full reset + reshuffle keypad
// ══════════════════════════════════════════════════════════════
function newTransaction() {
    pin           = '';
    attempts      = 0;
    activeCard    = null;
    sessionActive = false;
    selectedLang  = 'English';
    selectedAcct  = 'Savings';
    withdrawAmt   = 0;
    collected     = { cash: false, card: false, receipt: false };

    document.querySelectorAll('.key-btn, .key-action-btn').forEach(b => b.disabled = false);
    [0,1,2].forEach(i => document.getElementById('dot'+i).classList.remove('used'));
    document.getElementById('attemptMsg').textContent = '';
    document.querySelectorAll('.tray-card').forEach(el => el.classList.remove('used'));

    const slot = document.getElementById('cardSlot');
    slot.style.borderColor = '';
    slot.style.boxShadow   = '';
    document.getElementById('slotHint').style.display = '';

    hideDispenser();
    generateKeypad(); // Reshuffle keypad for next session

    showPanel('s_welcome');
}

// ══════════════════════════════════════════════════════════════
//  RESET DATABASE
// ══════════════════════════════════════════════════════════════
async function resetDatabase() {
    if (!confirm('Reset all card balances to default?')) return;
    const result = await api('reset_db', {});
    if (result.success) {
        alert('Database reset successfully.');
        location.reload();
    } else {
        alert('Reset failed: ' + (result.message || 'Unknown error'));
    }
}
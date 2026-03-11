<?php
require_once 'config.php';

// Fetch cards for initial display
 $stmt = $pdo->query("SELECT * FROM cards");
 $cards = $stmt->fetchAll();

// Security: Remove PINs before sending to HTML/JS
 $safe_cards = array_map(function($card) {
    unset($card['pin']);
    return $card;
}, $cards);
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Secure ATM Simulation</title>
<link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Exo+2:wght@300;400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="atmStyle.css">
</head>
<body>

<div class="scene">
  <div class="card-tray" id="cardTray">
    <div class="tray-label">Your Cards</div>
    
    <?php foreach($cards as $i => $card): ?>
      <div class="tray-card <?= htmlspecialchars($card['cssClass']) ?>" 
           id="trayCard-<?= $i ?>" 
           data-idx="<?= $i ?>">
        <div class="tc-top">
          <div class="tc-chip"></div>
          <?= $card['brandHTML'] ?>
        </div>
        <div class="tc-num"><?= htmlspecialchars($card['number']) ?></div>
        <div class="tc-name"><?= htmlspecialchars(explode(' ', $card['holder'])[0]) ?></div>
      </div>
    <?php endforeach; ?>
    
  </div>

  <div class="atm-machine">
    <div class="atm-header">
      <div class="status-led"></div>
      <div class="atm-logo">CCS<span>/</span>BANK</div>
      <div class="status-led"></div>
    </div>

    <div class="slot-area">
      <div class="card-slot" id="cardSlot"></div>
      <div class="slot-hint" id="slotHint">← DRAG CARD HERE</div>
    </div>

    <div class="screen">
        <!-- Welcome -->
        <div class="screen-panel active" id="s_welcome">
          <div class="screen-title">CCS Bank ATM</div>
          <h2>Welcome</h2>
          <p class="blink">← DRAG YOUR CARD INTO THE SLOT</p>
        </div>

        <!-- Language -->
        <div class="screen-panel" id="s_language">
          <div class="step-indicator" id="steps_lang"></div>
          <div class="screen-title">Step 2 of 9</div>
          <h3>SELECT LANGUAGE</h3>
          <div class="select-grid">
            <div class="sel-btn" onclick="selectLanguage('English')"><span class="sel-icon">🇺🇸</span>English</div>
            <div class="sel-btn" onclick="selectLanguage('Filipino')"><span class="sel-icon">🇵🇭</span>Filipino</div>
            <div class="sel-btn" onclick="selectLanguage('Spanish')"><span class="sel-icon">🇪🇸</span>Español</div>
            <div class="sel-btn" onclick="selectLanguage('日本語')"><span class="sel-icon">🇯🇵</span>日本語</div>
          </div>
        </div>

        <!-- PIN -->
        <div class="screen-panel" id="s_pin">
          <div class="step-indicator" id="steps_pin"></div>
          <div class="screen-title">Step 3 of 9</div>
          <h3 id="pinScreenTitle">ENTER PIN</h3>
          <div class="pin-display" id="pinDisplay"></div>
          <div class="keypad-grid" id="keypad"></div>
          <div class="key-actions">
            <button class="key-action-btn" onclick="submitPIN()">✓ ENTER</button>
            <button class="key-action-btn" onclick="erasePIN()">⌫ ERASE</button>
            <button class="key-action-btn" onclick="clearPIN()">✕ CLEAR</button>
          </div>
          <div class="attempt-dots">
            <div class="attempt-dot" id="dot0"></div>
            <div class="attempt-dot" id="dot1"></div>
            <div class="attempt-dot" id="dot2"></div>
          </div>
          <div class="msg msg-error" id="attemptMsg"></div>
        </div>

        <!-- Menu -->
        <div class="screen-panel" id="s_menu">
          <div class="step-indicator" id="steps_menu"></div>
          <div class="screen-title" id="menuTitle">Step 4 of 9</div>
          <h3>SELECT TRANSACTION</h3>
          <div class="btn-group">
            <button class="btn btn-primary" onclick="goWithdraw()">💵 CASH WITHDRAWAL</button>
            <button class="btn btn-primary" onclick="checkBalance()">💳 CHECK BALANCE</button>
            <button class="btn btn-secondary" onclick="exitATM()">⏏ EXIT</button>
          </div>
        </div>

        <!-- Account Type -->
        <div class="screen-panel" id="s_account">
          <div class="step-indicator" id="steps_account"></div>
          <div class="screen-title">Step 5 of 9</div>
          <h3>CHOOSE ACCOUNT TYPE</h3>
          <div class="select-grid">
            <div class="sel-btn" onclick="selectAccount('Savings')"><span class="sel-icon">🏦</span>Savings</div>
            <div class="sel-btn" onclick="selectAccount('Checking')"><span class="sel-icon">✔️</span>Checking</div>
          </div>
          <button class="btn btn-secondary" onclick="showPanel('s_menu')">← BACK</button>
        </div>

        <!-- Amount -->
        <div class="screen-panel" id="s_amount">
          <div class="step-indicator" id="steps_amount"></div>
          <div class="screen-title">Step 6 of 9</div>
          <h3>ENTER AMOUNT</h3>
          <input class="amount-input" type="number" id="withdrawAmount" placeholder="₱ 0">
          <div class="btn-row">
            <button class="btn btn-primary" onclick="goConfirm()">NEXT →</button>
            <button class="btn btn-secondary" onclick="showPanel('s_account')">← BACK</button>
          </div>
          <div class="msg msg-error" id="withdrawMsg"></div>
        </div>

        <!-- Confirm -->
        <div class="screen-panel" id="s_confirm">
          <div class="step-indicator" id="steps_confirm"></div>
          <div class="screen-title">Step 7 of 9</div>
          <h3>CONFIRM TRANSACTION</h3>
          <div class="confirm-box">
            <div class="confirm-row"><span class="c-label">CARD</span><span class="c-val" id="cf_card"></span></div>
            <div class="confirm-row"><span class="c-label">ACCOUNT</span><span class="c-val" id="cf_acct"></span></div>
            <div class="confirm-row"><span class="c-label">AMOUNT</span><span class="c-val" id="cf_amount"></span></div>
            <div class="confirm-row"><span class="c-label">FEE</span><span class="c-val fee" id="cf_fee"></span></div>
            <div class="confirm-row"><span class="c-label">TOTAL</span><span class="c-val total" id="cf_total"></span></div>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary" onclick="processWithdraw()">✓ CONFIRM</button>
            <button class="btn btn-secondary" onclick="showPanel('s_amount')">← CANCEL</button>
          </div>
        </div>

        <!-- Processing -->
        <div class="screen-panel" id="s_processing">
          <div class="processing-wrap">
            <div class="spinner"></div>
            <div class="processing-text" id="processingText">PROCESSING...</div>
          </div>
        </div>

        <!-- Collect -->
        <div class="screen-panel" id="s_collect">
          <div class="step-indicator" id="steps_collect"></div>
          <div class="screen-title">Step 8 of 9</div>
          <h3>COLLECT YOUR ITEMS</h3>
          <p style="font-family:'Share Tech Mono',monospace;font-size:9px;color:rgba(255,255,255,0.4);letter-spacing:1px;">Click each item to collect</p>
          <div class="collect-items">
            <div class="collect-item collect-glow" id="ci_cash" onclick="collectItem('cash')">
              <div class="collect-icon">💵</div><div class="collect-label">CASH</div>
            </div>
            <div class="collect-item collect-glow" id="ci_card" onclick="collectItem('card')">
              <div class="collect-icon">💳</div><div class="collect-label">CARD</div>
            </div>
            <div class="collect-item collect-glow" id="ci_receipt" onclick="collectItem('receipt')">
              <div class="collect-icon">🧾</div><div class="collect-label">RECEIPT</div>
            </div>
          </div>
          <div class="msg" id="collectMsg" style="color:rgba(0,255,144,0.7);"></div>
        </div>

        <!-- Receipt -->
        <div class="screen-panel" id="s_receipt">
          <div class="screen-title">Your Receipt</div>
          <div class="receipt">
            <div class="receipt-row"><span class="receipt-label">DATE</span><span class="receipt-value" id="r_date"></span></div>
            <div class="receipt-row"><span class="receipt-label">CARD</span><span class="receipt-value" id="r_card"></span></div>
            <div class="receipt-row"><span class="receipt-label">ACCOUNT</span><span class="receipt-value" id="r_acct"></span></div>
            <div class="receipt-row"><span class="receipt-label">LANGUAGE</span><span class="receipt-value" id="r_lang"></span></div>
            <div class="receipt-row"><span class="receipt-label">WITHDRAWN</span><span class="receipt-value hl" id="r_amount"></span></div>
            <div class="receipt-row"><span class="receipt-label">FEE</span><span class="receipt-value" id="r_fee"></span></div>
            <div class="receipt-row"><span class="receipt-label">BALANCE</span><span class="receipt-value" id="r_balance"></span></div>
          </div>
          <button class="btn btn-secondary" onclick="showPanel('s_collect')">← BACK</button>
        </div>

        <!-- Balance -->
        <div class="screen-panel" id="s_balance">
          <div class="screen-title">Account Balance</div>
          <h3>AVAILABLE BALANCE</h3>
          <div class="balance-amount" id="balanceText"></div>
          <button class="btn btn-secondary" onclick="showPanel('s_menu')">← BACK</button>
        </div>

        <!-- Finish -->
        <div class="screen-panel" id="s_finish">
          <div class="step-indicator" id="steps_finish"></div>
          <div class="screen-title">Step 9 of 9</div>
          <div style="font-size:38px;">✅</div>
          <h2>Thank You!</h2>
          <p style="font-family:'Share Tech Mono',monospace;font-size:9px;color:rgba(255,255,255,0.4);letter-spacing:1px;">Screen returning to welcome...</p>
          <button class="btn btn-primary" onclick="newTransaction()">NEW TRANSACTION</button>
        </div>
    </div>

    <div class="dispenser-area" id="dispenserArea" style="display:none;">
      <div class="cash-slot" id="cashSlot"><div class="cash-bills" id="cashBills"></div></div>
      <div class="cash-hint">CASH DISPENSER</div>
    </div>

    <div class="atm-footer">
      <small>CCS BANK © 2025</small>
      <small onclick="resetDatabase()" style="cursor:pointer; color:var(--cyan);">RESET DB</small>
      <small>24/7 SERVICE</small>
    </div>
  </div>
</div>

<div id="ghostCard"></div>

<script>window.cardCache = <?= json_encode($safe_cards) ?>;</script>
<script src="script.js"></script>
</body>
</html>
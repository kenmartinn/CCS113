<?php
require_once 'config.php';
header('Content-Type: application/json');

 $action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'get_cards':
        // Fetch all cards (Exclude PIN for security in real apps, but needed here for simulation)
        $stmt = $pdo->query("SELECT * FROM cards");
        echo json_encode($stmt->fetchAll());
        break;

    case 'check_pin':
        // Verify PIN
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? '';
        $pin = $input['pin'] ?? '';

        $stmt = $pdo->prepare("SELECT * FROM cards WHERE id = ?");
        $stmt->execute([$id]);
        $card = $stmt->fetch();

        if ($card && $card['pin'] === $pin) {
            unset($card['pin']); // Don't send pin back to client after success
            echo json_encode(['success' => true, 'card' => $card]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Invalid PIN']);
        }
        break;

    case 'withdraw':
        // Process Withdrawal
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $input['id'] ?? '';
        $amount = floatval($input['amount'] ?? 0);
        $fee = floatval($input['fee'] ?? 0);
        $total = $amount + $fee;

        // Start Transaction
        try {
            $pdo->beginTransaction();

            // Get current balance
            $stmt = $pdo->prepare("SELECT balance FROM cards WHERE id = ? FOR UPDATE");
            $stmt->execute([$id]);
            $card = $stmt->fetch();

            if (!$card) {
                throw new Exception("Card not found");
            }

            if ($card['balance'] < $total) {
                throw new Exception("Insufficient funds");
            }

            // Update balance
            $newBalance = $card['balance'] - $total;
            $update = $pdo->prepare("UPDATE cards SET balance = ? WHERE id = ?");
            $update->execute([$newBalance, $id]);

            $pdo->commit();
            echo json_encode(['success' => true, 'new_balance' => $newBalance]);

        } catch (Exception $e) {
            $pdo->rollBack();
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
        break;
        
    case 'reset_db':
        // Reset balances to default
        $defaults = [
            ['id'=>'visa', 'bal'=>15000],
            ['id'=>'mastercard', 'bal'=>8500],
            ['id'=>'amex', 'bal'=>25000],
            ['id'=>'unionpay', 'bal'=>32000],
            ['id'=>'jcb', 'bal'=>12750]
        ];
        $stmt = $pdo->prepare("UPDATE cards SET balance = ? WHERE id = ?");
        foreach($defaults as $d) {
            $stmt->execute([$d['bal'], $d['id']]);
        }
        echo json_encode(['success' => true, 'message' => 'Database Reset']);
        break;

    default:
        echo json_encode(['error' => 'Invalid action']);
        break;
}
?>
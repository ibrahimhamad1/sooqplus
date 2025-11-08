<?php
require_once __DIR__ . '/jwt.php';

function handleAuth($method, $segments, $input) {
    switch ($method) {
        case 'POST':
            if ($segments[1] === 'register') {
                registerUser($input);
            } elseif ($segments[1] === 'login') {
                loginUser($input);
            } elseif ($segments[1] === 'forgot-password') {
                forgotPassword($input);
            } elseif ($segments[1] === 'reset-password') {
                resetPassword($input);
            }
            break;
        case 'GET':
            if ($segments[1] === 'me') {
                getCurrentUser();
            }
            break;
    }
}

function registerUser($data) {
    $db = getDB();
    
    // Validate
    if (empty($data['username']) || empty($data['email']) || empty($data['password'])) {
        http_response_code(400);
        echo json_encode(['error' => 'جميع الحقول مطلوبة']);
        return;
    }

    // Check if user exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ? OR username = ?");
    $stmt->execute([$data['email'], $data['username']]);
    if ($stmt->fetch()) {
        http_response_code(400);
        echo json_encode(['error' => 'المستخدم موجود بالفعل']);
        return;
    }

    // Create user
    $password = password_hash($data['password'], PASSWORD_BCRYPT);
    $stmt = $db->prepare("INSERT INTO users (username, email, password, full_name, phone) VALUES (?, ?, ?, ?, ?)");
    $stmt->execute([
        $data['username'],
        $data['email'],
        $password,
        $data['fullName'] ?? '',
        $data['phone'] ?? ''
    ]);

    $userId = $db->lastInsertId();
    $token = generateJWT($userId);

    echo json_encode([
        'message' => 'تم التسجيل بنجاح',
        'token' => $token,
        'user' => [
            'id' => $userId,
            'username' => $data['username'],
            'email' => $data['email']
        ]
    ]);
}

function loginUser($data) {
    $db = getDB();
    
    $stmt = $db->prepare("SELECT * FROM users WHERE email = ? AND status = 'active'");
    $stmt->execute([$data['email']]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($data['password'], $user['password'])) {
        http_response_code(401);
        echo json_encode(['error' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة']);
        return;
    }

    $token = generateJWT($user['id']);

    echo json_encode([
        'message' => 'تم تسجيل الدخول بنجاح',
        'token' => $token,
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);
}

function getCurrentUser() {
    $user = authenticate();
    if (!$user) return;

    echo json_encode(['user' => $user]);
}

function forgotPassword($data) {
    $db = getDB();
    
    $stmt = $db->prepare("SELECT id, username FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    $user = $stmt->fetch();

    if (!$user) {
        // Don't reveal if user exists
        echo json_encode(['message' => 'إذا كان البريد موجوداً، سيتم إرسال رابط إعادة التعيين']);
        return;
    }

    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', time() + 3600);

    $stmt = $db->prepare("INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)");
    $stmt->execute([$data['email'], $token, $expiresAt]);

    // Send email (implement email sending)
    $resetUrl = APP_URL . "/reset-password?token=" . $token;
    
    echo json_encode(['message' => 'إذا كان البريد موجوداً، سيتم إرسال رابط إعادة التعيين']);
}

function resetPassword($data) {
    $db = getDB();
    
    $stmt = $db->prepare("SELECT email FROM password_resets WHERE token = ? AND used = 0 AND expires_at > NOW()");
    $stmt->execute([$data['token']]);
    $reset = $stmt->fetch();

    if (!$reset) {
        http_response_code(400);
        echo json_encode(['error' => 'الرمز غير صحيح أو منتهي الصلاحية']);
        return;
    }

    $password = password_hash($data['password'], PASSWORD_BCRYPT);
    $stmt = $db->prepare("UPDATE users SET password = ? WHERE email = ?");
    $stmt->execute([$password, $reset['email']]);

    $stmt = $db->prepare("UPDATE password_resets SET used = 1 WHERE token = ?");
    $stmt->execute([$data['token']]);

    echo json_encode(['message' => 'تم إعادة تعيين كلمة المرور بنجاح']);
}

function authenticate() {
    $headers = getallheaders();
    $token = null;

    if (isset($headers['Authorization'])) {
        $token = str_replace('Bearer ', '', $headers['Authorization']);
    }

    if (!$token) {
        http_response_code(401);
        echo json_encode(['error' => 'غير مصرح']);
        return null;
    }

    try {
        $payload = verifyJWT($token);
        $db = getDB();
        $stmt = $db->prepare("SELECT id, username, email, role, avatar FROM users WHERE id = ?");
        $stmt->execute([$payload['userId']]);
        return $stmt->fetch();
    } catch (Exception $e) {
        http_response_code(401);
        echo json_encode(['error' => 'رمز غير صالح']);
        return null;
    }
}


<?php
require_once __DIR__ . '/auth.php';

function handleUsers($method, $segments, $input) {
    switch ($method) {
        case 'GET':
            if (!empty($segments[1])) {
                getUser($segments[1]);
            }
            break;
        case 'PUT':
            if ($segments[1] === 'profile') {
                updateProfile($input);
            break;
    }
}

function getUser($id) {
    $db = getDB();
    $stmt = $db->prepare("SELECT id, username, email, full_name, avatar, role FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $user = $stmt->fetch();

    if (!$user) {
        http_response_code(404);
        echo json_encode(['error' => 'المستخدم غير موجود']);
        return;
    }

    echo json_encode(['user' => $user]);
}

function updateProfile($data) {
    $user = authenticate();
    if (!$user) return;

    $db = getDB();
    $stmt = $db->prepare("UPDATE users SET full_name = ?, phone = ? WHERE id = ?");
    $stmt->execute([$data['fullName'] ?? '', $data['phone'] ?? '', $user['id']]);

    echo json_encode(['message' => 'تم تحديث الملف الشخصي بنجاح']);
}


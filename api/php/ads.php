<?php
require_once __DIR__ . '/auth.php';

function handleAds($method, $segments, $input) {
    switch ($method) {
        case 'GET':
            if (empty($segments[1])) {
                getAds($_GET);
            } else {
                getAd($segments[1]);
            }
            break;
        case 'POST':
            createAd($input);
            break;
        case 'PUT':
            if (!empty($segments[1])) {
                updateAd($segments[1], $input);
            }
            break;
        case 'DELETE':
            if (!empty($segments[1])) {
                deleteAd($segments[1]);
            }
            break;
    }
}

function getAds($params) {
    $db = getDB();
    $query = "SELECT a.*, u.username, u.email, c.name_ar as category_name 
              FROM ads a 
              LEFT JOIN users u ON a.user_id = u.id 
              LEFT JOIN categories c ON a.category_id = c.id 
              WHERE a.status = ?";
    $params_array = ['active'];

    if (!empty($params['category'])) {
        $query .= " AND a.category_id = ?";
        $params_array[] = $params['category'];
    }

    if (!empty($params['search'])) {
        $query .= " AND (a.title LIKE ? OR a.description LIKE ?)";
        $search = '%' . $params['search'] . '%';
        $params_array[] = $search;
        $params_array[] = $search;
    }

    $query .= " ORDER BY a.created_at DESC LIMIT 50";

    $stmt = $db->prepare($query);
    $stmt->execute($params_array);
    $ads = $stmt->fetchAll();

    echo json_encode(['ads' => $ads]);
}

function getAd($id) {
    $db = getDB();
    $stmt = $db->prepare("SELECT a.*, u.username, u.email, c.name_ar as category_name 
                          FROM ads a 
                          LEFT JOIN users u ON a.user_id = u.id 
                          LEFT JOIN categories c ON a.category_id = c.id 
                          WHERE a.id = ?");
    $stmt->execute([$id]);
    $ad = $stmt->fetch();

    if (!$ad) {
        http_response_code(404);
        echo json_encode(['error' => 'الإعلان غير موجود']);
        return;
    }

    // Increment views
    $stmt = $db->prepare("UPDATE ads SET views = views + 1 WHERE id = ?");
    $stmt->execute([$id]);

    echo json_encode(['ad' => $ad]);
}

function createAd($data) {
    $user = authenticate();
    if (!$user) return;

    $db = getDB();
    
    $stmt = $db->prepare("INSERT INTO ads (title, description, price, category_id, location, user_id, status) 
                          VALUES (?, ?, ?, ?, ?, ?, 'pending')");
    $stmt->execute([
        $data['title'],
        $data['description'],
        $data['price'],
        $data['category'],
        $data['location'],
        $user['id']
    ]);

    $adId = $db->lastInsertId();
    echo json_encode(['message' => 'تم إضافة الإعلان بنجاح', 'ad' => ['id' => $adId]]);
}

function updateAd($id, $data) {
    $user = authenticate();
    if (!$user) return;

    $db = getDB();
    
    // Check ownership
    $stmt = $db->prepare("SELECT user_id FROM ads WHERE id = ?");
    $stmt->execute([$id]);
    $ad = $stmt->fetch();

    if (!$ad || ($ad['user_id'] != $user['id'] && $user['role'] !== 'admin')) {
        http_response_code(403);
        echo json_encode(['error' => 'غير مصرح']);
        return;
    }

    $stmt = $db->prepare("UPDATE ads SET title = ?, description = ?, price = ? WHERE id = ?");
    $stmt->execute([$data['title'], $data['description'], $data['price'], $id]);

    echo json_encode(['message' => 'تم تحديث الإعلان بنجاح']);
}

function deleteAd($id) {
    $user = authenticate();
    if (!$user) return;

    $db = getDB();
    
    // Check ownership
    $stmt = $db->prepare("SELECT user_id FROM ads WHERE id = ?");
    $stmt->execute([$id]);
    $ad = $stmt->fetch();

    if (!$ad || ($ad['user_id'] != $user['id'] && $user['role'] !== 'admin')) {
        http_response_code(403);
        echo json_encode(['error' => 'غير مصرح']);
        return;
    }

    $stmt = $db->prepare("DELETE FROM ads WHERE id = ?");
    $stmt->execute([$id]);

    echo json_encode(['message' => 'تم حذف الإعلان بنجاح']);
}


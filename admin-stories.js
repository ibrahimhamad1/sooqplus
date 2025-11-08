// Stories Management Functions for Admin

let allStories = [];

// Load admin stories
async function loadAdminStories() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Get all stories (we'll filter by status in the API)
        const response = await fetch('/api/stories', {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });
        
        const data = await response.json();
        allStories = data.stories || [];
        
        // Also get pending stories
        const pendingResponse = await fetch('/api/admin/stories?status=all', {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });
        
        if (pendingResponse.ok) {
            const pendingData = await pendingResponse.json();
            allStories = pendingData.stories || allStories;
        }
        
        displayAdminStories(allStories);
    } catch (error) {
        console.error('Error loading stories:', error);
    }
}

// Display admin stories
function displayAdminStories(stories) {
    const list = document.getElementById('adminStoriesList');
    if (!list) return;

    if (stories.length === 0) {
        list.innerHTML = '<div class="no-ads-message"><p>لا توجد ستوري</p></div>';
        return;
    }

    list.innerHTML = stories.map(story => {
        const user = story.user || {};
        const ad = story.ad || {};
        const statusBadge = getStatusBadge(story.status);
        const typeIcon = story.type === 'image' ? '🖼️' : '🎥';
        const viewsCount = story.views ? story.views.length : 0;
        const expiresAt = new Date(story.expiresAt);
        const isExpired = expiresAt < new Date();
        
        return `
            <div class="admin-item">
                <div class="admin-item-image">
                    ${story.type === 'image' 
                        ? `<img src="${story.media}" alt="Story" class="admin-ad-thumb" onerror="this.parentElement.innerHTML='<div class=\\'admin-ad-thumb-placeholder\\'>${typeIcon}</div>'">`
                        : `<video src="${story.media}" class="admin-ad-thumb" style="object-fit: cover;" onerror="this.parentElement.innerHTML='<div class=\\'admin-ad-thumb-placeholder\\'>${typeIcon}</div>'"></video>`
                    }
                </div>
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${typeIcon} ستوري ${story.type === 'image' ? 'صورة' : 'فيديو'}
                        ${statusBadge}
                        ${isExpired ? '<span class="status-badge status-rejected">منتهي</span>' : ''}
                    </div>
                    <div class="admin-item-meta">
                        <strong>المستخدم:</strong> ${user.username || user.fullName || 'غير معروف'}<br>
                        ${ad.title ? `<strong>الإعلان:</strong> ${ad.title}<br>` : ''}
                        <strong>المشاهدات:</strong> ${viewsCount}<br>
                        <strong>تاريخ الإضافة:</strong> ${new Date(story.createdAt).toLocaleDateString('ar')}<br>
                        <strong>ينتهي في:</strong> ${expiresAt.toLocaleDateString('ar')} ${expiresAt.toLocaleTimeString('ar')}
                        ${story.caption ? `<br><strong>النص:</strong> ${story.caption.substring(0, 50)}${story.caption.length > 50 ? '...' : ''}` : ''}
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${story.status === 'pending' ? `
                        <button class="btn-small btn-approve" onclick="approveStory('${story._id}')">قبول</button>
                        <button class="btn-small btn-reject" onclick="rejectStory('${story._id}')">رفض</button>
                    ` : story.status === 'active' ? `
                        <button class="btn-small btn-reject" onclick="rejectStory('${story._id}')">إلغاء التفعيل</button>
                    ` : ''}
                    <button class="btn-small btn-view" onclick="viewStory('${story._id}')">عرض</button>
                    <button class="btn-small btn-delete" onclick="deleteStory('${story._id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

// Get status badge
function getStatusBadge(status) {
    const badges = {
        'active': '<span class="status-badge status-active">نشط</span>',
        'pending': '<span class="status-badge status-pending">قيد المراجعة</span>',
        'rejected': '<span class="status-badge status-rejected">مرفوض</span>',
        'expired': '<span class="status-badge status-rejected">منتهي</span>'
    };
    return badges[status] || '';
}

// Approve story
async function approveStory(storyId) {
    if (!confirm('هل تريد قبول هذا الستوري؟')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/stories/${storyId}/approve`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('تم قبول الستوري بنجاح', 'success');
            loadAdminStories();
        } else {
            showNotification(data.error || 'خطأ في قبول الستوري', 'error');
        }
    } catch (error) {
        showNotification('حدث خطأ في الاتصال', 'error');
    }
}

// Reject story
async function rejectStory(storyId) {
    if (!confirm('هل تريد رفض/إلغاء تفعيل هذا الستوري؟')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/stories/${storyId}/reject`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('تم رفض الستوري بنجاح', 'success');
            loadAdminStories();
        } else {
            showNotification(data.error || 'خطأ في رفض الستوري', 'error');
        }
    } catch (error) {
        showNotification('حدث خطأ في الاتصال', 'error');
    }
}

// View story
function viewStory(storyId) {
    const story = allStories.find(s => s._id === storyId);
    if (!story) return;
    
    window.open(`stories.html?view=${storyId}`, '_blank');
}

// Delete story
async function deleteStory(storyId) {
    if (!confirm('هل أنت متأكد من حذف هذا الستوري؟')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/stories/${storyId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('تم حذف الستوري بنجاح', 'success');
            loadAdminStories();
        } else {
            showNotification(data.error || 'خطأ في حذف الستوري', 'error');
        }
    } catch (error) {
        showNotification('حدث خطأ في الاتصال', 'error');
    }
}

// Search stories
function searchStoriesAdmin() {
    const search = document.getElementById('searchStoriesAdmin').value.toLowerCase();
    const filtered = allStories.filter(story => {
        const user = story.user || {};
        const ad = story.ad || {};
        return (
            (user.username || '').toLowerCase().includes(search) ||
            (user.fullName || '').toLowerCase().includes(search) ||
            (ad.title || '').toLowerCase().includes(search) ||
            (story.caption || '').toLowerCase().includes(search)
        );
    });
    displayAdminStories(filtered);
}

// Filter stories
function filterStoriesAdmin() {
    const status = document.getElementById('filterStoriesStatus').value;
    const type = document.getElementById('filterStoriesType').value;
    
    let filtered = allStories;
    
    if (status !== 'all') {
        filtered = filtered.filter(s => s.status === status);
    }
    
    if (type !== 'all') {
        filtered = filtered.filter(s => s.type === type);
    }
    
    displayAdminStories(filtered);
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type === 'error' ? 'notification-error' : 'notification-success'}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}


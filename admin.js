// Admin Dashboard Functions

function loadAdminDashboard() {
    // Setup permissions-based UI first
    setupEmployeePermissions();
    
    loadAdminStats();
    loadAnalytics();
    loadAdminAds();
    loadAdminUsers();
    loadAdminCategories();
    loadAdminCountries();
    loadAdminPaymentMethods();
    loadAdminVerifications();
    loadAdminWallets();
    loadSettings();
    loadIcons();
    loadAdminEmployees();
    loadAdminStories();
}

// Setup employee permissions UI
function setupEmployeePermissions() {
    const user = getCurrentUser();
    if (!user) return;
    
    // If admin, show all tabs (tabs are visible by default in HTML)
    if (user.role === 'admin') {
        // Hide employee permissions info for admin
        const empInfo = document.getElementById('employeePermissionsInfo');
        if (empInfo) empInfo.style.display = 'none';
        // Ensure all tabs are visible for admin
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.style.display = '';
        });
        return;
    }
    
    // If employee, check permissions and show/hide tabs
    if (user.role === 'employee' && user.permissions) {
        const perms = user.permissions;
        
        // First, hide all tabs for employees
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.style.display = 'none';
        });
        document.querySelectorAll('.admin-tab-content').forEach(tab => {
            tab.style.display = 'none';
            tab.classList.remove('active');
        });
        
        // Show employee permissions info
        const empInfo = document.getElementById('employeePermissionsInfo');
        if (empInfo) {
            empInfo.style.display = 'block';
            loadEmployeePermissionsDisplay();
        }
        
        // Show/hide tabs based on permissions
        if (perms.viewAnalytics) {
            const analyticsBtn = document.getElementById('analyticsTabBtn');
            const reportsBtn = document.getElementById('reportsTabBtn');
            if (analyticsBtn) analyticsBtn.style.display = 'inline-block';
            if (reportsBtn) reportsBtn.style.display = 'inline-block';
        }
        if (perms.manageAds) {
            const adsBtn = document.getElementById('adsTabBtn');
            const promotionsBtn = document.getElementById('promotionsTabBtn');
            if (adsBtn) adsBtn.style.display = 'inline-block';
            if (promotionsBtn) promotionsBtn.style.display = 'inline-block';
        }
        if (perms.manageUsers) {
            const usersBtn = document.getElementById('usersTabBtn');
            const walletsBtn = document.getElementById('walletsTabBtn');
            const verificationsBtn = document.getElementById('verificationsTabBtn');
            if (usersBtn) usersBtn.style.display = 'inline-block';
            if (walletsBtn) walletsBtn.style.display = 'inline-block';
            if (verificationsBtn) verificationsBtn.style.display = 'inline-block';
        }
        if (perms.manageCategories) {
            const categoriesBtn = document.getElementById('categoriesTabBtn');
            if (categoriesBtn) categoriesBtn.style.display = 'inline-block';
        }
        if (perms.manageCountries) {
            const countriesBtn = document.getElementById('countriesTabBtn');
            if (countriesBtn) countriesBtn.style.display = 'inline-block';
        }
        if (perms.managePayments) {
            const paymentsBtn = document.getElementById('paymentsTabBtn');
            if (paymentsBtn) paymentsBtn.style.display = 'inline-block';
        }
        if (perms.manageSettings) {
            const settingsBtn = document.getElementById('settingsTabBtn');
            const iconsBtn = document.getElementById('iconsTabBtn');
            if (settingsBtn) settingsBtn.style.display = 'inline-block';
            if (iconsBtn) iconsBtn.style.display = 'inline-block';
        }
        if (perms.manageEmployees) {
            const employeesBtn = document.getElementById('employeesTabBtn');
            if (employeesBtn) employeesBtn.style.display = 'inline-block';
        }
        
        // Set first available tab as active
        setTimeout(() => {
            const visibleBtns = Array.from(document.querySelectorAll('.admin-tab-btn')).filter(btn => {
                const style = window.getComputedStyle(btn);
                return style.display !== 'none' && style.display !== '';
            });
            
            if (visibleBtns.length > 0) {
                const firstBtn = visibleBtns[0];
                // Extract tab name from button ID (e.g., 'analyticsTabBtn' -> 'analytics')
                let tabName = firstBtn.id;
                if (tabName.includes('TabBtn')) {
                    tabName = tabName.replace('TabBtn', '');
                } else if (tabName.endsWith('Btn')) {
                    tabName = tabName.replace('Btn', '');
                }
                // Remove 'Tab' suffix if present
                if (tabName.endsWith('Tab')) {
                    tabName = tabName.replace('Tab', '');
                }
                
                if (tabName) {
                    showAdminTab(tabName, firstBtn);
                }
            }
        }, 150);
    }
}

// Load employee permissions display
function loadEmployeePermissionsDisplay() {
    const user = getCurrentUser();
    if (!user || user.role !== 'employee' || !user.permissions) return;
    
    const perms = user.permissions;
    const permissionsList = document.getElementById('employeePermissionsList');
    if (!permissionsList) return;
    
    const permissionNames = {
        'viewAnalytics': 'عرض التحليلات',
        'manageAds': 'إدارة الإعلانات',
        'manageUsers': 'إدارة المستخدمين',
        'manageCategories': 'إدارة الفئات',
        'manageCountries': 'إدارة الدول',
        'managePayments': 'إدارة طرق الدفع',
        'manageSettings': 'إدارة الإعدادات',
        'manageEmployees': 'إدارة الموظفين'
    };
    
    const activePermissions = Object.entries(perms)
        .filter(([key, value]) => value === true)
        .map(([key]) => permissionNames[key] || key)
        .filter(Boolean);
    
    if (activePermissions.length === 0) {
        permissionsList.innerHTML = '<p>لا توجد صلاحيات ممنوحة لك</p>';
        return;
    }
    
    permissionsList.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-top: 10px;">
            ${activePermissions.map(perm => `
                <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 12px;">
                    <span style="color: #0369a1; font-weight: 600;">✓ ${perm}</span>
                </div>
            `).join('')}
        </div>
    `;
}

function loadAdminStats() {
    const ads = getAds();
    const users = getUsers();
    
    const totalAds = ads.length;
    const totalUsers = users.filter(u => u.role !== 'admin').length;
    const pendingAds = ads.filter(a => a.status === 'pending').length;
    const activeAds = ads.filter(a => a.status === 'active').length;
    
    document.getElementById('totalAds').textContent = totalAds;
    document.getElementById('totalUsers').textContent = totalUsers;
    document.getElementById('pendingAds').textContent = pendingAds;
    document.getElementById('activeAds').textContent = activeAds;
}

function showAdminTab(tabName, clickedElement) {
    const user = getCurrentUser();
    
    // Check permissions for employees
    if (user && user.role === 'employee') {
        const perms = user.permissions || {};
        const permissionMap = {
            'analytics': 'viewAnalytics',
            'reports': 'viewAnalytics',
            'ads': 'manageAds',
            'promotions': 'manageAds',
            'users': 'manageUsers',
            'wallets': 'manageUsers',
            'verifications': 'manageUsers',
            'categories': 'manageCategories',
            'countries': 'manageCountries',
            'payments': 'managePayments',
            'settings': 'manageSettings',
            'icons': 'manageSettings',
            'employees': 'manageEmployees',
            'stories': 'manageAds'
        };
        
        const requiredPermission = permissionMap[tabName];
        if (requiredPermission && !perms[requiredPermission]) {
            showNotification('ليس لديك صلاحية للوصول إلى هذا القسم', 'error');
            return;
        }
    }
    
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.classList.remove('active');
        tab.style.display = 'none';
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    const selectedTab = document.getElementById(tabName + 'Tab');
    if (selectedTab) {
        selectedTab.classList.add('active');
        selectedTab.style.display = 'block';
    }
    
    // Add active class to clicked button
    if (clickedElement) {
        clickedElement.classList.add('active');
    } else if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load data for the tab
    if (tabName === 'analytics') {
        if (hasPermission('viewAnalytics')) {
            loadAnalytics();
        }
    } else if (tabName === 'ads') {
        if (hasPermission('manageAds')) {
            loadAdminAds();
        }
    } else if (tabName === 'users') {
        if (hasPermission('manageUsers')) {
            loadAdminUsers();
        }
    } else if (tabName === 'categories') {
        if (hasPermission('manageCategories')) {
            loadAdminCategories();
        }
    } else if (tabName === 'countries') {
        if (hasPermission('manageCountries')) {
            loadAdminCountries();
        }
    } else if (tabName === 'payments') {
        if (hasPermission('managePayments')) {
            loadAdminPaymentMethods();
        }
    } else if (tabName === 'verifications') {
        if (hasPermission('manageUsers')) {
            loadAdminVerifications();
        }
    } else if (tabName === 'wallets') {
        if (hasPermission('manageUsers')) {
            loadAdminWallets();
        }
    } else if (tabName === 'promotions') {
        if (hasPermission('manageAds')) {
            loadAdminPromotions();
        }
    } else if (tabName === 'verificationPlans') {
        if (hasPermission('manageSettings')) {
            loadAdminVerificationPlans();
        }
    } else if (tabName === 'promotionPlans') {
        if (hasPermission('manageSettings')) {
            loadAdminPromotionPlans();
        }
    } else if (tabName === 'icons') {
        if (hasPermission('manageSettings')) {
            loadIcons();
        }
    } else if (tabName === 'employees') {
        if (hasPermission('manageEmployees')) {
            loadAdminEmployees();
        }
    } else if (tabName === 'reports') {
        if (hasPermission('viewAnalytics')) {
            // Reports functionality can be added here
        }
    } else if (tabName === 'settings') {
        if (hasPermission('manageSettings')) {
            loadSettings();
        }
    }
}

// =========================
// Wallets Management
// =========================
function loadAdminWallets(){
    const listEl = document.getElementById('adminWalletsList');
    if (!listEl) return;
    let users = getUsers().filter(u=>u.role !== 'admin');
    const q = (document.getElementById('searchWalletUsers')||{}).value || '';
    if (q){
        const term = q.toLowerCase();
        users = users.filter(u =>
            (u.name||'').toLowerCase().includes(term) ||
            (u.email||'').toLowerCase().includes(term) ||
            (u.phone||'').toLowerCase().includes(term)
        );
    }
    if (users.length===0){
        listEl.innerHTML = '<div class="admin-item"><p>لا يوجد مستخدمون</p></div>';
        return;
    }
    listEl.innerHTML = users.map(u=>{
        const bal = (typeof getWalletBalance==='function') ? getWalletBalance(u.id) : (u.walletBalance||0);
        return `
        <div class="admin-item">
            <div class="admin-item-info" style="flex:1;">
                <div class="admin-item-title">${u.name} ${u.verified ? '<span class="status-badge status-active">موثّق</span>' : ''}</div>
                <div class="admin-item-meta">الهاتف: ${u.phone||'—'} | البريد: ${u.email} | الرصيد: <strong>${Number(bal).toLocaleString()}</strong> د.أ</div>
            </div>
            <div class="admin-item-actions">
                <input type="number" id="creditAmt_${u.id}" placeholder="المبلغ" style="width:120px;">
                <button class="btn-small btn-approve" onclick="adminCreditWallet('${u.id}')">شحن</button>
            </div>
        </div>`;
    }).join('');
}
function adminCreditWallet(userId){
    const inp = document.getElementById('creditAmt_'+userId);
    const def = document.getElementById('defaultCreditAmount');
    const val = inp && inp.value ? parseFloat(inp.value) : (def && def.value ? parseFloat(def.value) : 0);
    if (!val || val<=0){ showNotification('أدخل مبلغاً صالحاً', 'error'); return; }
    const ok = creditWallet(userId, val, 'Admin credit');
    if (ok){
        showNotification('تم شحن المحفظة', 'success');
        loadAdminWallets();
    } else {
        showNotification('فشل الشحن', 'error');
    }
}

// =========================
// Verifications Management
// =========================
function loadAdminVerifications(){
    const listEl = document.getElementById('adminVerificationsList');
    if (!listEl) return;
    const statusFilter = (document.getElementById('filterVerificationsStatus')||{}).value || 'all';
    let items = getVerificationRequests();
    if (statusFilter !== 'all') items = items.filter(x=>x.status===statusFilter);
    if (items.length === 0){
        listEl.innerHTML = '<div class="admin-item"><p>لا توجد طلبات</p></div>';
        return;
    }
    listEl.innerHTML = items.map(req=>{
        const user = (getUsers().find(u=>u.id===req.userId) || {name:req.userName||'—'});
        const statusBadge = `<span class="status-badge status-${req.status}">${req.status==='pending'?'قيد المراجعة': req.status==='approved'?'مقبول':'مرفوض'}</span>`;
        return `
        <div class="admin-item">
            <div class="admin-item-info" style="flex:1;">
                <div class="admin-item-title">${user.name} • ${req.planTitle} ${statusBadge}</div>
                <div class="admin-item-meta">المبلغ: ${req.amount} د.أ | الهاتف: ${req.userPhone || '—'} | المرجع: ${req.paymentRef || '—'} | التاريخ: ${new Date(req.createdAt).toLocaleString('ar')}</div>
            </div>
            <div class="admin-item-actions">
                ${req.status==='pending' ? `
                    <button class="btn-small btn-approve" onclick="approveVerification('${req.id}')">موافقة</button>
                    <button class="btn-small btn-reject" onclick="rejectVerification('${req.id}')">رفض</button>
                `: ''}
            </div>
        </div>`;
    }).join('');
}
function approveVerification(reqId){
    if (!confirm('تأكيد الموافقة على توثيق هذا المستخدم؟')) return;
    const list = getVerificationRequests();
    const idx = list.findIndex(r=>r.id===reqId);
    if (idx===-1) return;
    list[idx].status = 'approved';
    list[idx].approvedAt = new Date().toISOString();
    // set user verified and expiry by plan
    const users = getUsers();
    const uidx = users.findIndex(u=>u.id===list[idx].userId);
    if (uidx!==-1){
        users[uidx].verified = true;
        users[uidx].verificationPending = false;
        const days = list[idx].planKey==='basic' ? 30 : list[idx].planKey==='plus' ? 90 : 365;
        users[uidx].verificationExpiresAt = new Date(Date.now()+days*24*60*60*1000).toISOString();
        saveUsers(users);
        // notify user
        try { pushNotification(users[uidx].id, 'تمت الموافقة على توثيق حسابك ✔️'); } catch(e){}
    }
    saveVerificationRequests(list);
    loadAdminVerifications();
    showNotification('تمت الموافقة على التوثيق', 'success');
}
function rejectVerification(reqId){
    if (!confirm('تأكيد رفض هذا الطلب؟')) return;
    const list = getVerificationRequests();
    const idx = list.findIndex(r=>r.id===reqId);
    if (idx===-1) return;
    list[idx].status = 'rejected';
    list[idx].rejectedAt = new Date().toISOString();
    // mark user pending=false
    const users = getUsers();
    const uidx = users.findIndex(u=>u.id===list[idx].userId);
    if (uidx!==-1){
        users[uidx].verificationPending = false;
        saveUsers(users);
        try { pushNotification(users[uidx].id, 'نأسف، تم رفض طلب توثيق حسابك'); } catch(e){}
    }
    saveVerificationRequests(list);
    loadAdminVerifications();
    showNotification('تم رفض طلب التوثيق', 'success');
}

function loadAdminAds(filterStatus = 'all', filterCategory = 'all', searchTerm = '') {
    const ads = getAds();
    let filteredAds = [...ads];
    
    if (filterStatus !== 'all') {
        filteredAds = filteredAds.filter(ad => ad.status === filterStatus);
    }
    
    if (filterCategory !== 'all') {
        filteredAds = filteredAds.filter(ad => ad.category === filterCategory);
    }
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredAds = filteredAds.filter(ad => 
            ad.title.toLowerCase().includes(term) ||
            ad.description.toLowerCase().includes(term) ||
            ad.userName.toLowerCase().includes(term)
        );
    }
    
    // Sort by newest first
    filteredAds.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const adsList = document.getElementById('adminAdsList');
    if (!adsList) return;
    
    if (filteredAds.length === 0) {
        adsList.innerHTML = '<div class="admin-item"><p>لا توجد إعلانات</p></div>';
        return;
    }
    
    adsList.innerHTML = filteredAds.map(ad => {
        const statusBadge = `
            <span class="status-badge status-${ad.status}">
                ${ad.status === 'active' ? 'نشط' : ad.status === 'pending' ? 'قيد المراجعة' : 'مرفوض'}
            </span>
        `;
        
        // Check if it's a job ad with CV instead of images
        const isJobAd = ad.mainCategory === 'jobs' || (ad.category && ad.category.startsWith('jobs-'));
        let imageThumb = '';
        if (isJobAd && ad.cvFile) {
            const cvIcon = ad.cvFile.type === 'application/pdf' ? '📄' : '📝';
            imageThumb = `<div class="admin-ad-thumb-placeholder" style="font-size:48px; display:flex; align-items:center; justify-content:center;">${cvIcon}</div>`;
        } else if (ad.images && ad.images.length > 0) {
            imageThumb = `<img src="${ad.images[0]}" alt="${ad.title}" class="admin-ad-thumb">`;
        } else {
            imageThumb = '<div class="admin-ad-thumb-placeholder">📦</div>';
        }
        
        return `
            <div class="admin-item">
                <div class="admin-item-image">
                    ${imageThumb}
                </div>
                <div class="admin-item-info">
                    <div class="admin-item-title">${ad.title}</div>
                    <div class="admin-item-meta">
                        الفئة: ${getCategoryName(ad.category)}${ad.price !== null && ad.price !== undefined ? ` | السعر: ${ad.price.toLocaleString()} دينار` : ''} | 
                        الموقع: ${ad.location} | المستخدم: ${ad.userName} | 
                        التاريخ: ${new Date(ad.createdAt).toLocaleDateString('ar')}
                        ${statusBadge}
                    </div>
                    ${ad.description ? `<div class="admin-item-description">${ad.description.substring(0, 100)}${ad.description.length > 100 ? '...' : ''}</div>` : ''}
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-view" onclick="viewAdFromAdmin('${ad.id}')">عرض</button>
                    <button class="btn-small btn-edit" onclick="editAd('${ad.id}')">تعديل</button>
                    ${ad.status === 'pending' ? `
                        <button class="btn-small btn-approve" onclick="approveAd('${ad.id}')">موافقة</button>
                        <button class="btn-small btn-reject" onclick="rejectAd('${ad.id}')">رفض</button>
                    ` : ''}
                    ${ad.status === 'active' ? `
                        <button class="btn-small btn-reject" onclick="rejectAd('${ad.id}')">رفض</button>
                    ` : ''}
                    ${ad.status === 'rejected' ? `
                        <button class="btn-small btn-approve" onclick="approveAd('${ad.id}')">موافقة</button>
                    ` : ''}
                    <button class="btn-small btn-delete" onclick="deleteAd('${ad.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function viewAdFromAdmin(adId) {
    window.open(`ad-details.html?id=${adId}`, '_blank');
}

function showNotification(message, type = 'success') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function searchAdsAdmin() {
    const searchTerm = document.getElementById('searchAdsAdmin').value;
    const filterStatus = document.getElementById('filterAdsStatus').value;
    const filterCategory = document.getElementById('filterAdsCategory').value;
    loadAdminAds(filterStatus, filterCategory, searchTerm);
}

function filterAdsAdmin() {
    searchAdsAdmin();
}

// Function to notify all open pages about updates
function notifySiteUpdate(updateType = 'ads') {
    // Store update timestamp in localStorage to trigger storage event
    const updateData = {
        type: updateType,
        timestamp: Date.now(),
        action: 'update'
    };
    localStorage.setItem('site_update_notification', JSON.stringify(updateData));
    
    // Store last update time for periodic checks
    localStorage.setItem('last_ads_update', Date.now().toString());
    
    // Remove it after a short delay so it can trigger again
    setTimeout(() => {
        localStorage.removeItem('site_update_notification');
    }, 100);
    
    // Also use custom event for same-window communication
    window.dispatchEvent(new CustomEvent('siteUpdated', { detail: updateType }));
    
    // Also notify all open windows (if using BroadcastChannel)
    if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('site_updates');
        channel.postMessage(updateData);
    }
}

function approveAd(adId) {
    if (!confirm('هل أنت متأكد من الموافقة على هذا الإعلان؟')) return;
    
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    if (adIndex !== -1) {
        ads[adIndex].status = 'active';
        saveAds(ads);
        try { pushNotification(ads[adIndex].userId, 'تمت الموافقة على إعلانك ونشره.', { type: 'ad', targetId: ads[adIndex].id }); } catch(e){}
        loadAdminAds();
        loadAdminStats();
        showNotification('تمت الموافقة على الإعلان بنجاح', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function rejectAd(adId) {
    if (!confirm('هل أنت متأكد من رفض هذا الإعلان؟')) return;
    
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    if (adIndex !== -1) {
        ads[adIndex].status = 'rejected';
        saveAds(ads);
        try { pushNotification(ads[adIndex].userId, 'نأسف، تم رفض إعلانك. يمكنك تعديله وإعادة الإرسال.', { type: 'ad', targetId: ads[adIndex].id }); } catch(e){}
        loadAdminAds();
        loadAdminStats();
        showNotification('تم رفض الإعلان', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function deleteAd(adId) {
    if (!confirm('هل أنت متأكد من حذف هذا الإعلان؟ لا يمكن التراجع عن هذه العملية.')) return;
    
    const ads = getAds();
    const ad = ads.find(a => a.id === adId);
    const filteredAds = ads.filter(a => a.id !== adId);
    saveAds(filteredAds);
    loadAdminAds();
    loadAdminStats();
    showNotification('تم حذف الإعلان بنجاح', 'success');
    notifySiteUpdate('ads'); // Notify site to update
    if (ad) { try { pushNotification(ad.userId, 'تم حذف إعلانك من قبل الإدارة.', { type: 'ad', targetId: ad.id }); } catch(e){} }
}

function editAd(adId) {
    const ads = getAds();
    const ad = ads.find(a => a.id === adId);
    if (!ad) return;
    
    document.getElementById('editAdId').value = ad.id;
    document.getElementById('editAdTitle').value = ad.title;
    document.getElementById('editAdPrice').value = ad.price;
    document.getElementById('editAdLocation').value = ad.location;
    document.getElementById('editAdDescription').value = ad.description;
    document.getElementById('editAdStatus').value = ad.status;
    
    // Load categories
    const categories = getCategories();
    const categorySelect = document.getElementById('editAdCategory');
    categorySelect.innerHTML = categories.map(cat => 
        `<option value="${cat.id}" ${cat.id === ad.category ? 'selected' : ''}>${cat.nameAr}</option>`
    ).join('');
    
    document.getElementById('editAdModal').style.display = 'block';
}

function handleEditAd(event) {
    event.preventDefault();
    const adId = document.getElementById('editAdId').value;
    const ads = getAds();
    const adIndex = ads.findIndex(a => a.id === adId);
    
    if (adIndex !== -1) {
        ads[adIndex].title = document.getElementById('editAdTitle').value;
        ads[adIndex].category = document.getElementById('editAdCategory').value;
        ads[adIndex].price = parseFloat(document.getElementById('editAdPrice').value);
        ads[adIndex].location = document.getElementById('editAdLocation').value;
        ads[adIndex].description = document.getElementById('editAdDescription').value;
        ads[adIndex].status = document.getElementById('editAdStatus').value;
        ads[adIndex].updatedAt = new Date().toISOString();
        
        saveAds(ads);
        closeModal('editAdModal');
        loadAdminAds();
        loadAdminStats();
        showNotification('تم تحديث الإعلان بنجاح', 'success');
        notifySiteUpdate('ads'); // Notify site to update
    }
}

function loadAdminUsers(searchTerm = '', filterStatus = 'all') {
    const users = getUsers();
    let filteredUsers = users.filter(u => u.role !== 'admin');
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredUsers = filteredUsers.filter(u => 
            u.name.toLowerCase().includes(term) ||
            u.email.toLowerCase().includes(term) ||
            u.phone.includes(term)
        );
    }
    
    if (filterStatus !== 'all') {
        filteredUsers = filteredUsers.filter(u => {
            if (filterStatus === 'active') {
                return !u.suspended;
            } else if (filterStatus === 'suspended') {
                return u.suspended === true;
            }
            return true;
        });
    }
    
    // Sort by newest first
    filteredUsers.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const usersList = document.getElementById('adminUsersList');
    if (!usersList) return;
    
    if (filteredUsers.length === 0) {
        usersList.innerHTML = '<div class="admin-item"><p>لا يوجد مستخدمون</p></div>';
        return;
    }
    
    usersList.innerHTML = filteredUsers.map(user => {
        const statusBadge = user.suspended 
            ? '<span class="status-badge status-rejected">معطل</span>'
            : '<span class="status-badge status-active">نشط</span>';
        
        // Count user ads
        const ads = getAds();
        const userAdsCount = ads.filter(a => a.userId === user.id).length;
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${user.name} ${statusBadge}</div>
                    <div class="admin-item-meta">
                        البريد: ${user.email} | الهاتف: ${user.phone} | 
                        عدد الإعلانات: ${userAdsCount} | 
                        تاريخ التسجيل: ${new Date(user.createdAt).toLocaleDateString('ar')}
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${user.suspended 
                        ? `<button class="btn-small btn-approve" onclick="activateUser('${user.id}')">تفعيل</button>`
                        : `<button class="btn-small btn-reject" onclick="suspendUser('${user.id}')">تعطيل</button>`
                    }
                    <button class="btn-small btn-primary" onclick="showChangeUserPasswordModal('${user.id}', '${user.name}')">تغيير كلمة المرور</button>
                    <button class="btn-small btn-delete" onclick="deleteUser('${user.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

// Promotions Management
function getPromotions(){
    // Prefer the unified implementation from script.js if available
    if (typeof window.getPromotions === 'function' && window.getPromotions !== getPromotions) {
        return window.getPromotions();
    }
    const promotions = localStorage.getItem(STORAGE_KEYS.PROMOTIONS);
    const parsed = promotions ? JSON.parse(promotions) : [];
    if (typeof getStoredData === 'function' && window.dbInstance) {
        getStoredData(STORAGE_KEYS.PROMOTIONS).then(data => {
            if (data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(data));
            }
        }).catch(()=>{});
    }
    return parsed;
}

function savePromotions(promotions){
    // Prefer the unified implementation from script.js if available
    if (typeof window.savePromotions === 'function' && window.savePromotions !== savePromotions) {
        window.savePromotions(promotions);
        return;
    }
    localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(promotions));
    if (typeof setStoredData === 'function') {
        setStoredData(STORAGE_KEYS.PROMOTIONS, promotions).catch(()=>{});
    }
}

function loadAdminPromotions(){
    const list = document.getElementById('adminPromotionsList');
    if(!list) return;
    const promotions = getPromotions();
    if(promotions.length === 0){
        list.innerHTML = '<div class="admin-item"><p>لا توجد طلبات</p></div>';
        return;
    }
    // newest first
    promotions.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = promotions.map(req => {
        const ad = getAds().find(a=>a.id===req.adId);
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">إعلان: ${ad ? ad.title : req.adId} <span class="status-badge status-${req.status==='pending'?'pending':req.status}">${req.status==='pending'?'قيد المراجعة': req.status==='approved'?'مؤكد':'مرفوض'}</span></div>
                    <div class="admin-item-meta">
                        الخطة: ${req.plan} | المدة: ${req.days} يوم | السعر: ${req.price} د.ع | المعلن: ${req.name} | الهاتف: ${req.phone} | التاريخ: ${new Date(req.createdAt).toLocaleDateString('ar')}
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${req.status==='pending' ? `
                        <button class="btn-small btn-approve" onclick="approvePromotion('${req.id}')">تأكيد</button>
                        <button class="btn-small btn-reject" onclick="rejectPromotion('${req.id}')">رفض</button>
                    `: ''}
                </div>
            </div>
        `;
    }).join('');
}

function approvePromotion(promoId){
    const promotions = getPromotions();
    const idx = promotions.findIndex(p=>p.id===promoId);
    if(idx===-1) return;
    promotions[idx].status = 'approved';
    savePromotions(promotions);

    // Boost ad
    const ads = getAds();
    const adIdx = ads.findIndex(a=>a.id===promotions[idx].adId);
    if(adIdx!==-1){
        const days = parseInt(promotions[idx].days) || 3;
        const until = new Date();
        until.setDate(until.getDate()+days);
        ads[adIdx].promotedPlan = promotions[idx].plan;
        ads[adIdx].promotedUntil = until.toISOString();
        saveAds(ads);
        try { pushNotification(ads[adIdx].userId, 'تم تأكيد ترويج إعلانك.', { type: 'ad', targetId: ads[adIdx].id }); } catch(e){}
    }

    loadAdminPromotions();
    showNotification('تم تأكيد الترويج', 'success');
    notifySiteUpdate('ads');
}

function rejectPromotion(promoId){
    const promotions = getPromotions();
    const idx = promotions.findIndex(p=>p.id===promoId);
    if(idx===-1) return;
    promotions[idx].status = 'rejected';
    savePromotions(promotions);
    loadAdminPromotions();
    showNotification('تم رفض طلب الترويج', 'success');
    const ad = getAds().find(a=>a.id===promotions[idx].adId);
    if (ad){ try { pushNotification(ad.userId, 'تم رفض طلب ترويج إعلانك.', { type: 'ad', targetId: ad.id }); } catch(e){} }
}

function filterUsersAdmin() {
    const searchTerm = document.getElementById('searchUsersAdmin').value;
    const filterStatus = document.getElementById('filterUsersStatus').value;
    loadAdminUsers(searchTerm, filterStatus);
}

function suspendUser(userId) {
    if (!confirm('هل أنت متأكد من تعطيل هذا المستخدم؟')) return;
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
        users[userIndex].suspended = true;
        users[userIndex].suspendedAt = new Date().toISOString();
        saveUsers(users);
        loadAdminUsers();
        showNotification('تم تعطيل المستخدم بنجاح', 'success');
        notifySiteUpdate('users');
        try { pushNotification(userId, 'تم تعطيل حسابك. يرجى التواصل مع الدعم للمساعدة.'); } catch(e){}
    }
}

function activateUser(userId) {
    if (!confirm('هل أنت متأكد من تفعيل هذا المستخدم؟')) return;
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
        users[userIndex].suspended = false;
        delete users[userIndex].suspendedAt;
        saveUsers(users);
        loadAdminUsers();
        showNotification('تم تفعيل المستخدم بنجاح', 'success');
        notifySiteUpdate('users');
        try { pushNotification(userId, 'تم تفعيل حسابك ويمكنك المتابعة.'); } catch(e){}
    }
}

function searchUsersAdmin() {
    const searchTerm = document.getElementById('searchUsersAdmin').value;
    const filterStatus = document.getElementById('filterUsersStatus').value;
    loadAdminUsers(searchTerm, filterStatus);
}

function deleteUser(userId) {
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟ سيتم حذف جميع إعلاناته أيضاً.')) return;
    
    const users = getUsers();
    const filteredUsers = users.filter(u => u.id !== userId);
    saveUsers(filteredUsers);
    
    // Delete user's ads
    const ads = getAds();
    const filteredAds = ads.filter(a => a.userId !== userId);
    saveAds(filteredAds);
    
    loadAdminUsers();
    loadAdminStats();
    showNotification('تم حذف المستخدم وإعلاناته بنجاح', 'success');
    notifySiteUpdate('ads'); // Notify site to update
}

function loadAdminCategories() {
    const categories = getCategories();
    const categoriesList = document.getElementById('adminCategoriesList');
    if (!categoriesList) return;
    
    if (categories.length === 0) {
        categoriesList.innerHTML = '<div class="admin-item"><p>لا توجد فئات</p></div>';
        return;
    }
    
    let html = '';
    const mainCategories = categories.filter(c => c.isMain === true);
    
    mainCategories.forEach(cat => {
        const isImage = cat.icon && (cat.icon.startsWith('data:image') || cat.icon.startsWith('http'));
        const iconHtml = isImage ? `<img class=\"category-icon-large-img\" src=\"${cat.icon}\" alt=\"${cat.nameAr}\">` : `<span class=\"category-icon-large\">${cat.icon || '📦'}</span>`;
        html += `
            <div class="admin-item category-main-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${iconHtml}
                        ${cat.nameAr}
                        ${cat.subcategories && cat.subcategories.length > 0 ? `<span class="subcategory-count">(${cat.subcategories.length} أقسام فرعية)</span>` : ''}
                    </div>
                    <div class="admin-item-meta">الكود: ${cat.nameEn} | المعرف: ${cat.id}</div>
                    ${cat.subcategories && cat.subcategories.length > 0 ? `
                        <div class="subcategories-list">
                            ${cat.subcategories.map(subCat => `
                                <div class="subcategory-item">
                                    <span>└─ ${subCat.nameAr}</span>
                                    <span class="subcategory-code">${subCat.nameEn}</span>
                                    <button class="btn-small btn-delete" onclick="deleteSubcategory('${cat.id}', '${subCat.id}')">حذف</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditCategoryModal('${cat.id}')">تعديل</button>
                    <button class="btn-small btn-approve" onclick="showAddSubcategoryModal('${cat.id}')">إضافة قسم فرعي</button>
                    <button class="btn-small btn-delete" onclick="deleteCategory('${cat.id}')">حذف</button>
                </div>
            </div>
        `;
    });
    
    categoriesList.innerHTML = html;
}

function deleteSubcategory(mainCategoryId, subcategoryId) {
    if (!confirm('هل أنت متأكد من حذف هذا القسم الفرعي؟')) return;
    
    const categories = getCategories();
    const mainCategory = categories.find(c => c.id === mainCategoryId);
    
    if (mainCategory && mainCategory.subcategories) {
        mainCategory.subcategories = mainCategory.subcategories.filter(sc => sc.id !== subcategoryId);
        
        // Update ads that use this subcategory
        const ads = getAds();
        ads.forEach(ad => {
            if (ad.category === subcategoryId) {
                ad.category = mainCategoryId; // Fallback to main category
            }
        });
        saveAds(ads);
        
        saveCategories(categories);
        loadAdminCategories();
        showNotification('تم حذف القسم الفرعي بنجاح', 'success');
        notifySiteUpdate('categories');
    }
}

function showAddCategoryModal() {
    document.getElementById('addCategoryModal').style.display = 'block';
    const fileInp = document.getElementById('categoryIconFile');
    const preview = document.getElementById('categoryIconPreview');
    if (fileInp) fileInp.value = '';
    if (preview) { preview.src = ''; preview.style.display = 'none'; }
}

function showEditCategoryModal(categoryId) {
    const categories = getCategories();
    const category = categories.find(c => c.id === categoryId);
    
    if (!category) return;
    
    document.getElementById('categoryNameAr').value = category.nameAr;
    document.getElementById('categoryNameEn').value = category.nameEn;
    // If icon is an image (data URL or http), don't prefill emoji field
    const isImageIcon = category.icon && (category.icon.startsWith('data:image') || category.icon.startsWith('http'));
    document.getElementById('categoryIcon').value = isImageIcon ? '' : (category.icon || '');
    const fileInp = document.getElementById('categoryIconFile');
    if (fileInp) fileInp.value = '';
    const preview = document.getElementById('categoryIconPreview');
    if (preview){
        if (isImageIcon){
            preview.src = category.icon;
            preview.style.display = 'inline-block';
        } else {
            preview.src = '';
            preview.style.display = 'none';
        }
    }
    document.getElementById('editCategoryId').value = categoryId;
    
    // Change form action
    const form = document.getElementById('addCategoryForm');
    form.onsubmit = handleEditCategory;
    
    // Change modal title
    const modal = document.getElementById('addCategoryModal');
    modal.querySelector('h3').textContent = 'تعديل الفئة';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    
    document.getElementById('addCategoryModal').style.display = 'block';
}

function handleEditCategory(event) {
    event.preventDefault();
    const categoryId = document.getElementById('editCategoryId').value;
    const nameAr = document.getElementById('categoryNameAr').value;
    const nameEn = document.getElementById('categoryNameEn').value;
    const emojiIcon = document.getElementById('categoryIcon').value;
    const fileInput = document.getElementById('categoryIconFile');
    
    const categories = getCategories();
    const categoryIndex = categories.findIndex(c => c.id === categoryId);
    
    if (categoryIndex === -1) {
        showNotification('الفئة غير موجودة', 'error');
        return;
    }
    
    const applyAndSave = (iconValue) => {
        categories[categoryIndex].nameAr = nameAr;
        categories[categoryIndex].nameEn = nameEn;
        if (iconValue) {
            categories[categoryIndex].icon = iconValue;
        } else if (emojiIcon) {
            categories[categoryIndex].icon = emojiIcon;
        }
        saveCategories(categories);
        closeModal('addCategoryModal');
        loadAdminCategories();
        // Reset form to Add mode
        const form = document.getElementById('addCategoryForm');
        form.onsubmit = handleAddCategory;
        const modal = document.getElementById('addCategoryModal');
        modal.querySelector('h3').textContent = 'إضافة فئة جديدة';
        modal.querySelector('button[type="submit"]').textContent = 'إضافة الفئة';
        form.reset();
        const preview = document.getElementById('categoryIconPreview');
        if (preview){ preview.src=''; preview.style.display='none'; }
        showNotification('تم تحديث الفئة بنجاح', 'success');
        updateCategoryFilters();
        notifySiteUpdate('categories');
    };

    // If a file is selected, read it as Data URL, else use emoji
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (file && file.type && file.type.startsWith('image/')){
        const reader = new FileReader();
        reader.onload = (e) => applyAndSave(e.target.result);
        reader.readAsDataURL(file);
        return;
    }
    applyAndSave(emojiIcon || '📦');
}

function handleAddCategory(event) {
    event.preventDefault();
    const nameAr = document.getElementById('categoryNameAr').value;
    const nameEn = document.getElementById('categoryNameEn').value;
    const emojiIcon = document.getElementById('categoryIcon').value;
    const fileInput = document.getElementById('categoryIconFile');
    
    const categories = getCategories();
    const categoryExists = categories.find(c => c.id === nameEn || c.nameEn === nameEn);
    
    if (categoryExists) {
        showNotification('هذه الفئة موجودة بالفعل', 'error');
        return;
    }
    
    const finalize = (iconValue) => {
        const newCategory = {
            id: nameEn,
            nameAr: nameAr,
            nameEn: nameEn,
            icon: iconValue || '📦',
            isMain: true,
            subcategories: []
        };
        categories.push(newCategory);
        saveCategories(categories);
        closeModal('addCategoryModal');
        loadAdminCategories();
        document.getElementById('addCategoryForm').reset();
        const preview = document.getElementById('categoryIconPreview');
        if (preview){ preview.src=''; preview.style.display='none'; }
        showNotification('تم إضافة الفئة بنجاح', 'success');
        updateCategoryFilters();
        notifySiteUpdate('categories');
    };

    const file = fileInput && fileInput.files && fileInput.files[0];
    if (file && file.type && file.type.startsWith('image/')){
        const reader = new FileReader();
        reader.onload = (e) => finalize(e.target.result);
        reader.readAsDataURL(file);
        return;
    }
    finalize(emojiIcon);
}

function showAddSubcategoryModal(mainCategoryId) {
    document.getElementById('subcategoryMainCategoryId').value = mainCategoryId;
    document.getElementById('addSubcategoryModal').style.display = 'block';
}

function handleAddSubcategory(event) {
    event.preventDefault();
    const mainCategoryId = document.getElementById('subcategoryMainCategoryId').value;
    const nameAr = document.getElementById('subcategoryNameAr').value;
    const nameEn = document.getElementById('subcategoryNameEn').value;
    
    const categories = getCategories();
    const mainCategory = categories.find(c => c.id === mainCategoryId);
    
    if (!mainCategory) {
        showNotification('القسم الرئيسي غير موجود', 'error');
        return;
    }
    
    // Check if subcategory already exists
    if (mainCategory.subcategories) {
        const exists = mainCategory.subcategories.find(sc => sc.id === `${mainCategoryId}-${nameEn}` || sc.nameEn === nameEn);
        if (exists) {
            showNotification('هذا القسم الفرعي موجود بالفعل', 'error');
            return;
        }
    } else {
        mainCategory.subcategories = [];
    }
    
    const newSubcategory = {
        id: `${mainCategoryId}-${nameEn}`,
        nameAr: nameAr,
        nameEn: nameEn
    };
    
    mainCategory.subcategories.push(newSubcategory);
    saveCategories(categories);
    
    closeModal('addSubcategoryModal');
    loadAdminCategories();
    document.getElementById('addSubcategoryForm').reset();
    showNotification('تم إضافة القسم الفرعي بنجاح', 'success');
    
    // Update category filters
    updateCategoryFilters();
    notifySiteUpdate('categories');
}

function deleteCategory(categoryId) {
    if (!confirm('هل أنت متأكد من حذف هذه الفئة؟ سيتم حذف جميع الإعلانات المرتبطة بها أيضاً.')) return;
    
    const categories = getCategories();
    const filteredCategories = categories.filter(c => c.id !== categoryId);
    saveCategories(filteredCategories);
    
    // Also update ads that use this category
    const ads = getAds();
    ads.forEach(ad => {
        if (ad.category === categoryId) {
            ad.category = 'other'; // Set to default category
        }
    });
    saveAds(ads);
    
    loadAdminCategories();
    showNotification('تم حذف الفئة بنجاح', 'success');
    updateCategoryFilters();
    notifySiteUpdate('categories'); // Notify site to update
}

function updateCategoryFilters() {
    // This function updates category dropdowns across the site
    // It will be called after category changes
    const categories = getCategories();
    const mainCategories = categories.filter(c => c.isMain === true);
    
    // Update admin filter
    const adminFilter = document.getElementById('filterAdsCategory');
    if (adminFilter) {
        const currentValue = adminFilter.value;
        let optionsHtml = '<option value="all">جميع الفئات</option>';
        
        mainCategories.forEach(cat => {
            optionsHtml += `<option value="${cat.id}">${cat.icon || ''} ${cat.nameAr}</option>`;
            if (cat.subcategories) {
                cat.subcategories.forEach(subCat => {
                    optionsHtml += `<option value="${subCat.id}">  └─ ${subCat.nameAr}</option>`;
                });
            }
        });
        
        adminFilter.innerHTML = optionsHtml;
        adminFilter.value = currentValue;
    }
    
    // Note: In a real application, you'd update all category dropdowns across all pages
}

function generateReport() {
    const dateFrom = document.getElementById('reportDateFrom').value;
    const dateTo = document.getElementById('reportDateTo').value;
    const ads = getAds();
    const users = getUsers();
    
    let filteredAds = [...ads];
    
    if (dateFrom) {
        filteredAds = filteredAds.filter(ad => new Date(ad.createdAt) >= new Date(dateFrom));
    }
    
    if (dateTo) {
        filteredAds = filteredAds.filter(ad => new Date(ad.createdAt) <= new Date(dateTo + 'T23:59:59'));
    }
    
    const totalAds = filteredAds.length;
    const activeAds = filteredAds.filter(a => a.status === 'active').length;
    const pendingAds = filteredAds.filter(a => a.status === 'pending').length;
    const rejectedAds = filteredAds.filter(a => a.status === 'rejected').length;
    
    // Category breakdown
    const categoryBreakdown = {};
    filteredAds.forEach(ad => {
        categoryBreakdown[ad.category] = (categoryBreakdown[ad.category] || 0) + 1;
    });
    
    const reportResults = document.getElementById('reportResults');
    reportResults.innerHTML = `
        <h3>نتائج التقرير</h3>
        <div class="admin-stats" style="margin-top: 1rem;">
            <div class="stat-card">
                <h3>${totalAds}</h3>
                <p>إجمالي الإعلانات</p>
            </div>
            <div class="stat-card">
                <h3>${activeAds}</h3>
                <p>إعلانات نشطة</p>
            </div>
            <div class="stat-card">
                <h3>${pendingAds}</h3>
                <p>قيد المراجعة</p>
            </div>
            <div class="stat-card">
                <h3>${rejectedAds}</h3>
                <p>مرفوضة</p>
            </div>
        </div>
        <h4 style="margin-top: 2rem;">التوزيع حسب الفئات:</h4>
        <div style="margin-top: 1rem;">
            ${Object.entries(categoryBreakdown).map(([cat, count]) => `
                <p><strong>${getCategoryName(cat)}:</strong> ${count} إعلان</p>
            `).join('')}
        </div>
    `;
}

function loadSettings() {
    const settings = getSettings();
    const siteNameInput = document.getElementById('siteName');
    const supportEmailInput = document.getElementById('supportEmail');
    const supportPhoneInput = document.getElementById('supportPhone');
    const requireApprovalInput = document.getElementById('requireApproval');
    const allowRegistrationInput = document.getElementById('allowRegistration');
    
    if (siteNameInput) siteNameInput.value = settings.siteName || 'السوق المفتوح';
    if (supportEmailInput) supportEmailInput.value = settings.supportEmail || 'support@example.com';
    if (supportPhoneInput) supportPhoneInput.value = settings.supportPhone || '1234567890';
    if (requireApprovalInput) requireApprovalInput.checked = settings.requireApproval !== false;
    if (allowRegistrationInput) allowRegistrationInput.checked = settings.allowRegistration !== false;
    
    // Load additional settings if they exist
    const siteColorInput = document.getElementById('siteColor');
    const siteTextColorInput = document.getElementById('siteTextColor');
    const siteLogoInput = document.getElementById('siteLogo');
    const badgeUrlInput = document.getElementById('badgeUrl');
    const bannerUrlInput = document.getElementById('bannerUrl');
    const siteDescriptionInput = document.getElementById('siteDescription');
    const siteBgVideoUrlInput = document.getElementById('siteBgVideoUrl');
    const adsPerPageInput = document.getElementById('adsPerPage');
    const enableMessagesInput = document.getElementById('enableMessages');
    const enableNotificationsInput = document.getElementById('enableNotifications');
    const enableSavedAdsInput = document.getElementById('enableSavedAds');
    const enableFavoritesInput = document.getElementById('enableFavorites');
    
    if (siteColorInput) siteColorInput.value = settings.siteColor || '#ff6b35';
    if (siteTextColorInput) siteTextColorInput.value = settings.siteTextColor || '#222222';
    if (siteLogoInput) siteLogoInput.value = settings.siteLogo || '';
    if (badgeUrlInput) badgeUrlInput.value = settings.badgeUrl || '';
    if (bannerUrlInput) bannerUrlInput.value = settings.bannerUrl || '';
    if (siteDescriptionInput) siteDescriptionInput.value = settings.siteDescription || '';
    if (siteBgVideoUrlInput) siteBgVideoUrlInput.value = settings.siteBackgroundVideo || '';
    if (adsPerPageInput) adsPerPageInput.value = settings.adsPerPage || 12;
    if (enableMessagesInput) enableMessagesInput.checked = settings.enableMessages !== false;
    if (enableNotificationsInput) enableNotificationsInput.checked = settings.enableNotifications !== false;
    if (enableSavedAdsInput) enableSavedAdsInput.checked = settings.enableSavedAds !== false;
    if (enableFavoritesInput) enableFavoritesInput.checked = settings.enableFavorites !== false;

    // Banner slider admin controls
    const sliderList = document.getElementById('sliderList');
    const sliderFiles = document.getElementById('sliderFiles');
    if (sliderList) {
        renderAdminSliderList(settings.bannerSlider || []);
    }
    if (sliderFiles) {
        sliderFiles.onchange = handleSliderFilesChange;
    }
    
    // Load welcome bar settings
    const enableWelcomeBarInput = document.getElementById('enableWelcomeBar');
    const welcomeBarTextInput = document.getElementById('welcomeBarTextInput');
    const welcomeBarColorInput = document.getElementById('welcomeBarColor');
    const welcomeBarTextColorInput = document.getElementById('welcomeBarTextColor');
    const welcomeBarUseImageInput = document.getElementById('welcomeBarUseImage');
    const welcomeBarImageUrlInput = document.getElementById('welcomeBarImageUrl');
    const welcomeBarStyleInput = document.getElementById('welcomeBarStyle');
    const welcomeBarPositionInput = document.getElementById('welcomeBarPosition');
    
    if (enableWelcomeBarInput) enableWelcomeBarInput.checked = settings.enableWelcomeBar !== false;
    if (welcomeBarTextInput) welcomeBarTextInput.value = settings.welcomeBarText || 'أهلاً وسهلاً في السوق بلس';
    if (welcomeBarColorInput) welcomeBarColorInput.value = settings.welcomeBarColor || '#667eea';
    if (welcomeBarTextColorInput) welcomeBarTextColorInput.value = settings.welcomeBarTextColor || '#ffffff';
    if (welcomeBarUseImageInput) {
        welcomeBarUseImageInput.checked = settings.welcomeBarUseImage === true;
        // Toggle image group visibility
        const imageGroup = document.getElementById('welcomeBarImageGroup');
        if (imageGroup) {
            imageGroup.style.display = welcomeBarUseImageInput.checked ? 'block' : 'none';
        }
    }
    if (welcomeBarImageUrlInput) welcomeBarImageUrlInput.value = settings.welcomeBarImage || '';
    if (welcomeBarStyleInput) welcomeBarStyleInput.value = settings.welcomeBarStyle || 'gradient';
    if (welcomeBarPositionInput) welcomeBarPositionInput.value = settings.welcomeBarPosition || 'below-nav';
    
    // Load welcome bar image preview
    if (settings.welcomeBarImage) {
        const preview = document.getElementById('welcomeBarImagePreview');
        if (preview) {
            preview.innerHTML = `<img src="${settings.welcomeBarImage}" alt="Welcome bar preview" style="max-width: 100%; max-height: 150px; border-radius: 8px; margin-top: 0.5rem;">`;
        }
    }
    
    // Handle welcome bar image checkbox change
    if (welcomeBarUseImageInput) {
        welcomeBarUseImageInput.addEventListener('change', function() {
            const imageGroup = document.getElementById('welcomeBarImageGroup');
            if (imageGroup) {
                imageGroup.style.display = this.checked ? 'block' : 'none';
            }
        });
    }
    
    // Handle welcome bar image file upload
    const welcomeBarImageFileInput = document.getElementById('welcomeBarImageFile');
    if (welcomeBarImageFileInput) {
        welcomeBarImageFileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    if (welcomeBarImageUrlInput) {
                        welcomeBarImageUrlInput.value = e.target.result;
                    }
                    const preview = document.getElementById('welcomeBarImagePreview');
                    if (preview) {
                        preview.innerHTML = `<img src="${e.target.result}" alt="Welcome bar preview" style="max-width: 100%; max-height: 150px; border-radius: 8px; margin-top: 0.5rem;">`;
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

// ===== Banner Slider (Admin UI helpers) =====
function renderAdminSliderList(items) {
    const list = document.getElementById('sliderList');
    if (!list) return;
    if (!Array.isArray(items)) items = [];
    if (items.length === 0) {
        list.innerHTML = '<div class="admin-item"><p>لا توجد صور في السلايدر</p></div>';
        list.dataset.items = JSON.stringify([]);
        return;
    }
    list.innerHTML = items.map((it, idx) => {
        const type = it.type || (typeof it.src === 'string' && /^data:video\//i.test(it.src) ? 'video' : 'image');
        const thumb = type === 'video'
            ? `<video class=\"admin-ad-thumb\" src=\"${it.src}\" muted playsinline></video>`
            : `<img class=\"admin-ad-thumb\" src=\"${it.src}\" alt=\"slide ${idx+1}\">`;
        const title = type === 'video' ? `فيديو #${idx+1}` : `صورة #${idx+1}`;
        return `
        <div class="admin-item">
            <div class="admin-item-image">${thumb}</div>
            <div class="admin-item-info">
                <div class="admin-item-title">${title}</div>
                <div class="admin-item-meta">${(it.src||'').slice(0,80)}</div>
            </div>
            <div class="admin-item-actions">
                <button class="btn-small" onclick="moveSliderItem(${idx}, -1)">↑</button>
                <button class="btn-small" onclick="moveSliderItem(${idx}, 1)">↓</button>
                <button class="btn-small btn-delete" onclick="removeSliderItem(${idx})">حذف</button>
            </div>
        </div>`;
    }).join('');
    list.dataset.items = JSON.stringify(items);
}

function currentAdminSliderItems() {
    const list = document.getElementById('sliderList');
    if (!list) return [];
    try { return JSON.parse(list.dataset.items || '[]') || []; } catch(e){ return []; }
}

function setAdminSliderItems(items) { renderAdminSliderList(items); }

function handleSliderFilesChange(e){
    const files = Array.from((e.target && e.target.files) || []);
    if (files.length === 0) return;
    Promise.all(files.map(file => new Promise(res => {
        const r = new FileReader();
        r.onload = ev => res({ src: ev.target.result, type: file.type && file.type.startsWith('video/') ? 'video' : 'image' });
        r.onerror = () => res(null);
        r.readAsDataURL(file);
    }))).then(results => {
        const items = currentAdminSliderItems();
        results.filter(Boolean).forEach(r => items.push({ src: r.src, type: r.type }));
        setAdminSliderItems(items);
        e.target.value = '';
    });
}

function addSliderUrl(){
    const inp = document.getElementById('sliderUrlInput');
    if (!inp || !inp.value) return;
    const url = inp.value.trim();
    const isImage = /^https?:.*\.(png|jpe?g|gif|webp)$/i.test(url) || /^data:image\//i.test(url);
    const isVideo = /^https?:.*\.(mp4|webm|ogg)$/i.test(url) || /^data:video\//i.test(url);
    if (!isImage && !isVideo) { alert('الرجاء إدخال رابط صورة/فيديو صالح'); return; }
    const items = currentAdminSliderItems();
    items.push({ src: url, type: isVideo ? 'video' : 'image' });
    setAdminSliderItems(items);
    inp.value = '';
}

function removeSliderItem(index){
    const items = currentAdminSliderItems();
    items.splice(index, 1);
    setAdminSliderItems(items);
}

function moveSliderItem(index, delta){
    const items = currentAdminSliderItems();
    const newIndex = index + delta;
    if (newIndex < 0 || newIndex >= items.length) return;
    const [it] = items.splice(index, 1);
    items.splice(newIndex, 0, it);
    setAdminSliderItems(items);
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        
        // Reset add category form if closing that modal
        if (modalId === 'addCategoryModal') {
            const form = document.getElementById('addCategoryForm');
            if (form) {
                form.onsubmit = handleAddCategory;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة فئة جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة الفئة';
                document.getElementById('editCategoryId').value = '';
            }
        }
        
        // Reset add country form if closing that modal
        if (modalId === 'addCountryModal') {
            const form = document.getElementById('addCountryForm');
            if (form) {
                form.onsubmit = handleAddCountry;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة دولة جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة الدولة';
                document.getElementById('editCountryId').value = '';
            }
        }
        
        // Reset add payment method form if closing that modal
        if (modalId === 'addPaymentMethodModal') {
            const form = document.getElementById('addPaymentMethodForm');
            if (form) {
                form.onsubmit = handleAddPaymentMethod;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة طريقة دفع جديدة';
                if (submitBtn) submitBtn.textContent = 'إضافة طريقة الدفع';
                document.getElementById('editPaymentMethodId').value = '';
            }
        }
        
        // Reset add employee form if closing that modal
        if (modalId === 'addEmployeeModal') {
            const form = document.getElementById('addEmployeeForm');
            if (form) {
                form.onsubmit = handleAddEmployee;
                form.reset();
                const modalTitle = modal.querySelector('h3');
                const submitBtn = modal.querySelector('button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'إضافة موظف جديد';
                if (submitBtn) submitBtn.textContent = 'إضافة الموظف';
                document.getElementById('editEmployeeId').value = '';
                // Show password field again
                const passwordField = document.getElementById('employeePassword').closest('.form-group');
                if (passwordField) passwordField.style.display = 'block';
            }
        }
    }
}

// =========================
// Countries Management
// =========================
function loadAdminCountries() {
    const countries = getCountries();
    const countriesList = document.getElementById('adminCountriesList');
    if (!countriesList) return;
    
    if (countries.length === 0) {
        countriesList.innerHTML = '<div class="admin-item"><p>لا توجد دول</p></div>';
        return;
    }
    
    countriesList.innerHTML = countries.map(country => {
        const statusBadge = country.enabled !== false
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${country.nameAr} (${country.nameEn}) ${statusBadge}</div>
                    <div class="admin-item-meta">
                        رمز الدولة: ${country.id} | العملة: ${country.currency} (${country.currencyCode})
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditCountryModal('${country.id}')">تعديل</button>
                    <button class="btn-small ${country.enabled !== false ? 'btn-reject' : 'btn-approve'}" 
                        onclick="toggleCountryStatus('${country.id}')">
                        ${country.enabled !== false ? 'تعطيل' : 'تفعيل'}
                    </button>
                    <button class="btn-small btn-delete" onclick="deleteCountry('${country.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddCountryModal() {
    document.getElementById('addCountryModal').style.display = 'block';
    document.getElementById('addCountryForm').reset();
    document.getElementById('editCountryId').value = '';
    const modal = document.getElementById('addCountryModal');
    modal.querySelector('h3').textContent = 'إضافة دولة جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة الدولة';
    const form = document.getElementById('addCountryForm');
    form.onsubmit = handleAddCountry;
}

function showEditCountryModal(countryId) {
    const countries = getCountries();
    const country = countries.find(c => c.id === countryId);
    
    if (!country) return;
    
    document.getElementById('editCountryId').value = country.id;
    document.getElementById('countryNameAr').value = country.nameAr;
    document.getElementById('countryNameEn').value = country.nameEn;
    document.getElementById('countryCode').value = country.id;
    document.getElementById('countryCurrency').value = country.currency;
    document.getElementById('countryCurrencyCode').value = country.currencyCode;
    document.getElementById('countryEnabled').checked = country.enabled !== false;
    
    const modal = document.getElementById('addCountryModal');
    modal.querySelector('h3').textContent = 'تعديل الدولة';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    const form = document.getElementById('addCountryForm');
    form.onsubmit = handleEditCountry;
    
    document.getElementById('addCountryModal').style.display = 'block';
}

function handleAddCountry(event) {
    event.preventDefault();
    const nameAr = document.getElementById('countryNameAr').value;
    const nameEn = document.getElementById('countryNameEn').value;
    const code = document.getElementById('countryCode').value.toLowerCase().trim();
    const currency = document.getElementById('countryCurrency').value;
    const currencyCode = document.getElementById('countryCurrencyCode').value.toUpperCase().trim();
    const enabled = document.getElementById('countryEnabled').checked;
    
    const countries = getCountries();
    const countryExists = countries.find(c => c.id === code);
    
    if (countryExists) {
        showNotification('هذه الدولة موجودة بالفعل', 'error');
        return;
    }
    
    const newCountry = {
        id: code,
        nameAr: nameAr,
        nameEn: nameEn,
        currency: currency,
        currencyCode: currencyCode,
        enabled: enabled
    };
    
    countries.push(newCountry);
    saveCountries(countries);
    closeModal('addCountryModal');
    loadAdminCountries();
    showNotification('تم إضافة الدولة بنجاح', 'success');
}

function handleEditCountry(event) {
    event.preventDefault();
    const countryId = document.getElementById('editCountryId').value;
    const nameAr = document.getElementById('countryNameAr').value;
    const nameEn = document.getElementById('countryNameEn').value;
    const code = document.getElementById('countryCode').value.toLowerCase().trim();
    const currency = document.getElementById('countryCurrency').value;
    const currencyCode = document.getElementById('countryCurrencyCode').value.toUpperCase().trim();
    const enabled = document.getElementById('countryEnabled').checked;
    
    const countries = getCountries();
    const countryIndex = countries.findIndex(c => c.id === countryId);
    
    if (countryIndex === -1) {
        showNotification('الدولة غير موجودة', 'error');
        return;
    }
    
    // Check if code changed and new code already exists
    if (code !== countryId) {
        const codeExists = countries.find(c => c.id === code && c.id !== countryId);
        if (codeExists) {
            showNotification('رمز الدولة هذا مستخدم بالفعل', 'error');
            return;
        }
    }
    
    countries[countryIndex].id = code;
    countries[countryIndex].nameAr = nameAr;
    countries[countryIndex].nameEn = nameEn;
    countries[countryIndex].currency = currency;
    countries[countryIndex].currencyCode = currencyCode;
    countries[countryIndex].enabled = enabled;
    
    saveCountries(countries);
    closeModal('addCountryModal');
    loadAdminCountries();
    showNotification('تم تحديث الدولة بنجاح', 'success');
}

function toggleCountryStatus(countryId) {
    const countries = getCountries();
    const countryIndex = countries.findIndex(c => c.id === countryId);
    
    if (countryIndex === -1) return;
    
    countries[countryIndex].enabled = !(countries[countryIndex].enabled !== false);
    saveCountries(countries);
    loadAdminCountries();
    showNotification(`تم ${countries[countryIndex].enabled ? 'تفعيل' : 'تعطيل'} الدولة بنجاح`, 'success');
}

function deleteCountry(countryId) {
    if (!confirm('هل أنت متأكد من حذف هذه الدولة؟')) return;
    
    const countries = getCountries();
    const filteredCountries = countries.filter(c => c.id !== countryId);
    saveCountries(filteredCountries);
    
    loadAdminCountries();
    showNotification('تم حذف الدولة بنجاح', 'success');
}

// =========================
// Payment Methods Management
// =========================
function loadAdminPaymentMethods() {
    const methods = getPaymentMethods();
    const methodsList = document.getElementById('adminPaymentMethodsList');
    if (!methodsList) return;
    
    if (methods.length === 0) {
        methodsList.innerHTML = '<div class="admin-item"><p>لا توجد طرق دفع</p></div>';
        return;
    }
    
    methodsList.innerHTML = methods.map(method => {
        const statusBadge = method.enabled
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        const typeBadge = method.type === 'card'
            ? '<span class="status-badge" style="background:#4CAF50;">بطاقة</span>'
            : '<span class="status-badge" style="background:#2196F3;">بوابة دفع</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${(() => {
                            if (typeof renderPaymentIconHTML === 'function') {
                                return renderPaymentIconHTML(method, '20px');
                            }
                            return method.icon || '💳';
                        })()} ${method.nameAr} (${method.nameEn}) ${statusBadge} ${typeBadge}
                    </div>
                    <div class="admin-item-meta">
                        رمز: ${method.id} | ${method.account ? `الحساب: ${method.account}` : 'لا يوجد حساب'}
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditPaymentMethodModal('${method.id}')">تعديل</button>
                    <button class="btn-small ${method.enabled ? 'btn-reject' : 'btn-approve'}" 
                        onclick="togglePaymentMethodStatus('${method.id}')">
                        ${method.enabled ? 'تعطيل' : 'تفعيل'}
                    </button>
                    <button class="btn-small btn-delete" onclick="deletePaymentMethod('${method.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddPaymentMethodModal() {
    document.getElementById('addPaymentMethodModal').style.display = 'block';
    document.getElementById('addPaymentMethodForm').reset();
    document.getElementById('editPaymentMethodId').value = '';
    const modal = document.getElementById('addPaymentMethodModal');
    modal.querySelector('h3').textContent = 'إضافة طريقة دفع جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة طريقة الدفع';
    const form = document.getElementById('addPaymentMethodForm');
    form.onsubmit = handleAddPaymentMethod;
    
    // Show/hide API keys section based on type
    const typeSelect = document.getElementById('paymentMethodType');
    const apiKeysSection = document.getElementById('apiKeysSection');
    if (typeSelect && apiKeysSection) {
        typeSelect.onchange = function() {
            apiKeysSection.style.display = this.value === 'gateway' ? 'block' : 'none';
        };
        // Initial state
        apiKeysSection.style.display = typeSelect.value === 'gateway' ? 'block' : 'none';
    }
}

function showEditPaymentMethodModal(methodId) {
    const methods = getPaymentMethods();
    const method = methods.find(m => m.id === methodId);
    
    if (!method) return;
    
    document.getElementById('editPaymentMethodId').value = method.id;
    document.getElementById('paymentMethodNameAr').value = method.nameAr;
    document.getElementById('paymentMethodNameEn').value = method.nameEn;
    document.getElementById('paymentMethodCode').value = method.id;
    document.getElementById('paymentMethodType').value = method.type;
    document.getElementById('paymentMethodIconUrl').value = method.iconUrl || '';
    document.getElementById('paymentMethodAccount').value = method.account || '';
    
    // Update icon preview
    if (typeof updatePaymentIconPreview === 'function') {
        updatePaymentIconPreview();
    }
    document.getElementById('paymentMethodEnabled').checked = method.enabled !== false;
    document.getElementById('paymentMethodShowInPromotion').checked = method.showInPromotion !== false;
    document.getElementById('paymentMethodShowInVerification').checked = method.showInVerification !== false;
    
    // Load API keys if they exist
    const apiKeysSection = document.getElementById('apiKeysSection');
    if (apiKeysSection) {
        apiKeysSection.style.display = method.type === 'gateway' ? 'block' : 'none';
        document.getElementById('paymentMethodPublicKey').value = method.publicKey || '';
        document.getElementById('paymentMethodSecretKey').value = method.secretKey || '';
        document.getElementById('paymentMethodWebhookSecret').value = method.webhookSecret || '';
        document.getElementById('paymentMethodTestMode').checked = method.testMode === true;
    }
    
    // Show/hide API keys section based on type
    const typeSelect = document.getElementById('paymentMethodType');
    if (typeSelect && apiKeysSection) {
        typeSelect.onchange = function() {
            apiKeysSection.style.display = this.value === 'gateway' ? 'block' : 'none';
        };
    }
    
    const modal = document.getElementById('addPaymentMethodModal');
    modal.querySelector('h3').textContent = 'تعديل طريقة الدفع';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    const form = document.getElementById('addPaymentMethodForm');
    form.onsubmit = handleEditPaymentMethod;
    
    // Update icon preview
    if (typeof updatePaymentIconPreview === 'function') {
        setTimeout(() => updatePaymentIconPreview(), 100);
    }
    
    document.getElementById('addPaymentMethodModal').style.display = 'block';
}

// Update payment icon preview
function updatePaymentIconPreview() {
    const iconUrlInput = document.getElementById('paymentMethodIconUrl');
    const preview = document.getElementById('paymentMethodIconPreview');
    const codeInput = document.getElementById('paymentMethodCode');
    
    if (!iconUrlInput || !preview) return;
    
    const iconUrl = iconUrlInput.value.trim();
    const code = codeInput ? codeInput.value.toLowerCase().trim() : '';
    
    if (iconUrl && iconUrl !== '') {
        preview.innerHTML = `<img src="${iconUrl}" alt="Preview" style="max-width:100px; max-height:40px; object-fit:contain;" onerror="this.parentElement.innerHTML='<span style=\\'color:red;\\'>خطأ في تحميل الصورة</span>'" />`;
    } else if (code && typeof getPaymentIcon === 'function') {
        const defaultIcon = getPaymentIcon(code);
        if (defaultIcon) {
            preview.innerHTML = `<img src="${defaultIcon}" alt="Preview" style="max-width:100px; max-height:40px; object-fit:contain;" />`;
        } else {
            preview.innerHTML = '<span style="color:#999;">سيتم استخدام الأيقونة الافتراضية</span>';
        }
    } else {
        preview.innerHTML = '<span style="color:#999;">سيتم استخدام الأيقونة الافتراضية</span>';
    }
}

function handleAddPaymentMethod(event) {
    event.preventDefault();
    const nameAr = document.getElementById('paymentMethodNameAr').value;
    const nameEn = document.getElementById('paymentMethodNameEn').value;
    const code = document.getElementById('paymentMethodCode').value.toLowerCase().trim();
    const type = document.getElementById('paymentMethodType').value;
    const iconUrl = document.getElementById('paymentMethodIconUrl').value.trim();
    const account = document.getElementById('paymentMethodAccount').value.trim();
    const enabled = document.getElementById('paymentMethodEnabled').checked;
    const showInPromotion = document.getElementById('paymentMethodShowInPromotion').checked;
    const showInVerification = document.getElementById('paymentMethodShowInVerification').checked;
    
    // Get API keys if gateway type
    const publicKey = type === 'gateway' ? document.getElementById('paymentMethodPublicKey').value.trim() : '';
    const secretKey = type === 'gateway' ? document.getElementById('paymentMethodSecretKey').value.trim() : '';
    const webhookSecret = type === 'gateway' ? document.getElementById('paymentMethodWebhookSecret').value.trim() : '';
    const testMode = type === 'gateway' ? document.getElementById('paymentMethodTestMode').checked : false;
    
    const methods = getPaymentMethods();
    const methodExists = methods.find(m => m.id === code);
    
    if (methodExists) {
        showNotification('طريقة الدفع هذه موجودة بالفعل', 'error');
        return;
    }
    
    const newMethod = {
        id: code,
        nameAr: nameAr,
        nameEn: nameEn,
        type: type,
        icon: '',
        iconUrl: iconUrl || '',
        account: account,
        enabled: enabled,
        showInPromotion: showInPromotion,
        showInVerification: showInVerification
    };
    
    // Add API keys if gateway
    if (type === 'gateway') {
        newMethod.publicKey = publicKey;
        newMethod.secretKey = secretKey;
        if (webhookSecret) newMethod.webhookSecret = webhookSecret;
        newMethod.testMode = testMode;
    }
    
    methods.push(newMethod);
    savePaymentMethods(methods);
    closeModal('addPaymentMethodModal');
    loadAdminPaymentMethods();
    showNotification('تم إضافة طريقة الدفع بنجاح', 'success');
}

function handleEditPaymentMethod(event) {
    event.preventDefault();
    const methodId = document.getElementById('editPaymentMethodId').value;
    const nameAr = document.getElementById('paymentMethodNameAr').value;
    const nameEn = document.getElementById('paymentMethodNameEn').value;
    const code = document.getElementById('paymentMethodCode').value.toLowerCase().trim();
    const type = document.getElementById('paymentMethodType').value;
    const iconUrl = document.getElementById('paymentMethodIconUrl').value.trim();
    const account = document.getElementById('paymentMethodAccount').value.trim();
    const enabled = document.getElementById('paymentMethodEnabled').checked;
    const showInPromotion = document.getElementById('paymentMethodShowInPromotion').checked;
    const showInVerification = document.getElementById('paymentMethodShowInVerification').checked;
    
    // Get API keys if gateway type
    const publicKey = type === 'gateway' ? document.getElementById('paymentMethodPublicKey').value.trim() : '';
    const secretKey = type === 'gateway' ? document.getElementById('paymentMethodSecretKey').value.trim() : '';
    const webhookSecret = type === 'gateway' ? document.getElementById('paymentMethodWebhookSecret').value.trim() : '';
    const testMode = type === 'gateway' ? document.getElementById('paymentMethodTestMode').checked : false;
    
    const methods = getPaymentMethods();
    const methodIndex = methods.findIndex(m => m.id === methodId);
    
    if (methodIndex === -1) {
        showNotification('طريقة الدفع غير موجودة', 'error');
        return;
    }
    
    // Check if code changed and new code already exists
    if (code !== methodId) {
        const codeExists = methods.find(m => m.id === code && m.id !== methodId);
        if (codeExists) {
            showNotification('رمز طريقة الدفع هذا مستخدم بالفعل', 'error');
            return;
        }
    }
    
    methods[methodIndex].id = code;
    methods[methodIndex].nameAr = nameAr;
    methods[methodIndex].nameEn = nameEn;
    methods[methodIndex].type = type;
    methods[methodIndex].icon = '';
    methods[methodIndex].iconUrl = iconUrl || '';
    methods[methodIndex].account = account;
    methods[methodIndex].enabled = enabled;
    methods[methodIndex].showInPromotion = showInPromotion;
    methods[methodIndex].showInVerification = showInVerification;
    
    // Update API keys if gateway
    if (type === 'gateway') {
        methods[methodIndex].publicKey = publicKey;
        // Only update secret key if a new value was provided
        if (secretKey) methods[methodIndex].secretKey = secretKey;
        if (webhookSecret) {
            methods[methodIndex].webhookSecret = webhookSecret;
        } else if (methods[methodIndex].webhookSecret) {
            // Keep existing webhook secret if not provided
        }
        methods[methodIndex].testMode = testMode;
    } else {
        // Remove API keys if type changed from gateway
        delete methods[methodIndex].publicKey;
        delete methods[methodIndex].secretKey;
        delete methods[methodIndex].webhookSecret;
        delete methods[methodIndex].testMode;
    }
    
    savePaymentMethods(methods);
    closeModal('addPaymentMethodModal');
    loadAdminPaymentMethods();
    showNotification('تم تحديث طريقة الدفع بنجاح', 'success');
}

function togglePaymentMethodStatus(methodId) {
    const methods = getPaymentMethods();
    const methodIndex = methods.findIndex(m => m.id === methodId);
    
    if (methodIndex === -1) return;
    
    methods[methodIndex].enabled = !methods[methodIndex].enabled;
    savePaymentMethods(methods);
    loadAdminPaymentMethods();
    showNotification(`تم ${methods[methodIndex].enabled ? 'تفعيل' : 'تعطيل'} طريقة الدفع بنجاح`, 'success');
}

function deletePaymentMethod(methodId) {
    if (!confirm('هل أنت متأكد من حذف طريقة الدفع هذه؟')) return;
    
    const methods = getPaymentMethods();
    const filteredMethods = methods.filter(m => m.id !== methodId);
    savePaymentMethods(filteredMethods);
    
    loadAdminPaymentMethods();
    showNotification('تم حذف طريقة الدفع بنجاح', 'success');
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// =========================
// Icons Management
// =========================
function getIcons() {
    const icons = localStorage.getItem('site_icons');
    return icons ? JSON.parse(icons) : {};
}

function saveIconsToStorage(icons) {
    localStorage.setItem('site_icons', JSON.stringify(icons));
    if (typeof setStoredData === 'function') {
        setStoredData('site_icons', icons).catch(() => {});
    }
}

function loadIcons() {
    const icons = getIcons();
    
    // Load icon URLs
    const iconFields = [
        { key: 'camera', fileId: 'iconCameraFile', urlId: 'iconCameraUrl', previewId: 'iconCameraPreview', default: '📷' },
        { key: 'messages', fileId: 'iconMessagesFile', urlId: 'iconMessagesUrl', previewId: 'iconMessagesPreview', default: '💬' },
        { key: 'notifications', fileId: 'iconNotificationsFile', urlId: 'iconNotificationsUrl', previewId: 'iconNotificationsPreview', default: '🔔' },
        { key: 'saved', fileId: 'iconSavedFile', urlId: 'iconSavedUrl', previewId: 'iconSavedPreview', default: '💾' },
        { key: 'favorites', fileId: 'iconFavoritesFile', urlId: 'iconFavoritesUrl', previewId: 'iconFavoritesPreview', default: '⭐' },
        { key: 'file', fileId: 'iconFileFile', urlId: 'iconFileUrl', previewId: 'iconFilePreview', default: '📄' },
        { key: 'document', fileId: 'iconDocumentFile', urlId: 'iconDocumentUrl', previewId: 'iconDocumentPreview', default: '📝' }
    ];
    
    iconFields.forEach(field => {
        const urlInput = document.getElementById(field.urlId);
        const fileInput = document.getElementById(field.fileId);
        const preview = document.getElementById(field.previewId);
        
        if (urlInput && icons[field.key]) {
            urlInput.value = icons[field.key];
        }
        
        if (preview && icons[field.key]) {
            const isImage = icons[field.key].startsWith('data:image') || icons[field.key].startsWith('http');
            if (isImage) {
                preview.innerHTML = `<img src="${icons[field.key]}" alt="${field.key}" style="width:48px; height:48px; object-fit:contain; border-radius:8px; background:#f5f5f5; padding:4px;">`;
            }
        }
        
        // Handle file input change
        if (fileInput) {
            fileInput.onchange = function(e) {
                const file = e.target.files && e.target.files[0];
                if (file && file.type && file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = function(ev) {
                        if (preview) {
                            preview.innerHTML = `<img src="${ev.target.result}" alt="${field.key}" style="width:48px; height:48px; object-fit:contain; border-radius:8px; background:#f5f5f5; padding:4px;">`;
                        }
                    };
                    reader.readAsDataURL(file);
                }
            };
        }
    });
}

function saveIcons() {
    const icons = {};
    const iconFields = [
        { key: 'camera', fileId: 'iconCameraFile', urlId: 'iconCameraUrl' },
        { key: 'messages', fileId: 'iconMessagesFile', urlId: 'iconMessagesUrl' },
        { key: 'notifications', fileId: 'iconNotificationsFile', urlId: 'iconNotificationsUrl' },
        { key: 'saved', fileId: 'iconSavedFile', urlId: 'iconSavedUrl' },
        { key: 'favorites', fileId: 'iconFavoritesFile', urlId: 'iconFavoritesUrl' },
        { key: 'file', fileId: 'iconFileFile', urlId: 'iconFileUrl' },
        { key: 'document', fileId: 'iconDocumentFile', urlId: 'iconDocumentUrl' }
    ];
    
    const promises = iconFields.map(field => {
        return new Promise((resolve) => {
            const fileInput = document.getElementById(field.fileId);
            const urlInput = document.getElementById(field.urlId);
            
            // Check if file is selected
            const file = fileInput && fileInput.files && fileInput.files[0];
            if (file && file.type && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    icons[field.key] = e.target.result;
                    resolve();
                };
                reader.onerror = () => resolve();
                reader.readAsDataURL(file);
            } else if (urlInput && urlInput.value.trim()) {
                icons[field.key] = urlInput.value.trim();
                resolve();
            } else {
                resolve();
            }
        });
    });
    
    Promise.all(promises).then(() => {
        saveIconsToStorage(icons);
        showNotification('تم حفظ الأيقونات بنجاح', 'success');
        notifySiteUpdate('icons');
        
        // Clear file inputs
        iconFields.forEach(field => {
            const fileInput = document.getElementById(field.fileId);
            if (fileInput) fileInput.value = '';
        });
    });
}

function resetIcons() {
    if (!confirm('هل أنت متأكد من إعادة تعيين جميع الأيقونات إلى القيم الافتراضية؟')) return;
    
    saveIconsToStorage({});
    
    // Clear all inputs
    const iconFields = [
        { fileId: 'iconCameraFile', urlId: 'iconCameraUrl', previewId: 'iconCameraPreview' },
        { fileId: 'iconMessagesFile', urlId: 'iconMessagesUrl', previewId: 'iconMessagesPreview' },
        { fileId: 'iconNotificationsFile', urlId: 'iconNotificationsUrl', previewId: 'iconNotificationsPreview' },
        { fileId: 'iconSavedFile', urlId: 'iconSavedUrl', previewId: 'iconSavedPreview' },
        { fileId: 'iconFavoritesFile', urlId: 'iconFavoritesUrl', previewId: 'iconFavoritesPreview' },
        { fileId: 'iconFileFile', urlId: 'iconFileUrl', previewId: 'iconFilePreview' },
        { fileId: 'iconDocumentFile', urlId: 'iconDocumentUrl', previewId: 'iconDocumentPreview' }
    ];
    
    iconFields.forEach(field => {
        const fileInput = document.getElementById(field.fileId);
        const urlInput = document.getElementById(field.urlId);
        const preview = document.getElementById(field.previewId);
        
        if (fileInput) fileInput.value = '';
        if (urlInput) urlInput.value = '';
        if (preview) preview.innerHTML = '';
    });
    
    showNotification('تم إعادة تعيين الأيقونات بنجاح', 'success');
    notifySiteUpdate('icons');
}

// =========================
// Employees Management
// =========================
function getEmployees() {
    const users = getUsers();
    return users.filter(u => u.role === 'employee');
}

function loadAdminEmployees(searchTerm = '', filterStatus = 'all') {
    const employees = getEmployees();
    let filteredEmployees = [...employees];
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredEmployees = filteredEmployees.filter(e => 
            e.name.toLowerCase().includes(term) ||
            e.email.toLowerCase().includes(term) ||
            (e.username && e.username.toLowerCase().includes(term)) ||
            (e.phone && e.phone.includes(term))
        );
    }
    
    if (filterStatus !== 'all') {
        filteredEmployees = filteredEmployees.filter(e => {
            if (filterStatus === 'active') {
                return !e.suspended && e.enabled !== false;
            } else if (filterStatus === 'suspended') {
                return e.suspended === true || e.enabled === false;
            }
            return true;
        });
    }
    
    // Sort by newest first
    filteredEmployees.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const employeesList = document.getElementById('adminEmployeesList');
    if (!employeesList) return;
    
    if (filteredEmployees.length === 0) {
        employeesList.innerHTML = '<div class="admin-item"><p>لا يوجد موظفون</p></div>';
        return;
    }
    
    employeesList.innerHTML = filteredEmployees.map(emp => {
        const statusBadge = (emp.suspended || emp.enabled === false)
            ? '<span class="status-badge status-rejected">معطل</span>'
            : '<span class="status-badge status-active">نشط</span>';
        
        // Get device count
        const deviceCount = (emp.devices && Array.isArray(emp.devices)) ? emp.devices.length : 0;
        
        // Get last activity
        const lastActivity = emp.lastActivity ? new Date(emp.lastActivity).toLocaleString('ar') : 'لم يتم تسجيل نشاط';
        const lastLogin = emp.lastLogin ? new Date(emp.lastLogin).toLocaleString('ar') : 'لم يسجل دخول';
        const lastLogout = emp.lastLogout ? new Date(emp.lastLogout).toLocaleString('ar') : '—';
        
        // Get permissions summary
        const perms = emp.permissions || {};
        const permCount = Object.values(perms).filter(p => p === true).length;
        
        return `
            <div class="admin-item">
                <div class="admin-item-info" style="flex:1;">
                    <div class="admin-item-title">${emp.name} ${statusBadge}</div>
                    <div class="admin-item-meta">
                        البريد: ${emp.email} | اسم المستخدم: ${emp.username || '—'} | الهاتف: ${emp.phone || '—'}
                    </div>
                    <div class="admin-item-meta" style="margin-top:8px; font-size:0.9em; color:#666;">
                        الصلاحيات: ${permCount} | الأجهزة: ${deviceCount} | آخر دخول: ${lastLogin} | آخر نشاط: ${lastActivity}
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-view" onclick="viewEmployeeDevices('${emp.id}')">الأجهزة</button>
                    <button class="btn-small btn-edit" onclick="showEditEmployeeModal('${emp.id}')">تعديل</button>
                    <button class="btn-small btn-edit" onclick="editEmployeePermissions('${emp.id}')">الصلاحيات</button>
                    ${(emp.suspended || emp.enabled === false)
                        ? `<button class="btn-small btn-approve" onclick="activateEmployee('${emp.id}')">تفعيل</button>`
                        : `<button class="btn-small btn-reject" onclick="suspendEmployee('${emp.id}')">تعطيل</button>`
                    }
                    <button class="btn-small btn-delete" onclick="deleteEmployee('${emp.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddEmployeeModal() {
    document.getElementById('addEmployeeModal').style.display = 'block';
    document.getElementById('addEmployeeForm').reset();
    document.getElementById('editEmployeeId').value = '';
    const modal = document.getElementById('addEmployeeModal');
    modal.querySelector('h3').textContent = 'إضافة موظف جديد';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة الموظف';
    const form = document.getElementById('addEmployeeForm');
    form.onsubmit = handleAddEmployee;
    
    // Reset permissions to defaults
    document.getElementById('permManageAds').checked = true;
    document.getElementById('permManageUsers').checked = true;
    document.getElementById('permManageCategories').checked = false;
    document.getElementById('permManageCountries').checked = false;
    document.getElementById('permManagePayments').checked = false;
    document.getElementById('permViewAnalytics').checked = true;
    document.getElementById('permManageEmployees').checked = false;
    document.getElementById('permManageSettings').checked = false;
    document.getElementById('employeeEnabled').checked = true;
}

function showEditEmployeeModal(employeeId) {
    const users = getUsers();
    const employee = users.find(u => u.id === employeeId && u.role === 'employee');
    
    if (!employee) {
        showNotification('الموظف غير موجود', 'error');
        return;
    }
    
    document.getElementById('editEmployeeId').value = employee.id;
    document.getElementById('employeeName').value = employee.name;
    document.getElementById('employeeEmail').value = employee.email;
    document.getElementById('employeeUsername').value = employee.username || '';
    document.getElementById('employeePhone').value = employee.phone || '';
    document.getElementById('employeeEnabled').checked = employee.enabled !== false;
    
    // Load permissions
    const perms = employee.permissions || {};
    document.getElementById('permManageAds').checked = perms.manageAds === true;
    document.getElementById('permManageUsers').checked = perms.manageUsers === true;
    document.getElementById('permManageCategories').checked = perms.manageCategories === true;
    document.getElementById('permManageCountries').checked = perms.manageCountries === true;
    document.getElementById('permManagePayments').checked = perms.managePayments === true;
    document.getElementById('permViewAnalytics').checked = perms.viewAnalytics === true;
    document.getElementById('permManageEmployees').checked = perms.manageEmployees === true;
    document.getElementById('permManageSettings').checked = perms.manageSettings === true;
    
    const modal = document.getElementById('addEmployeeModal');
    modal.querySelector('h3').textContent = 'تعديل الموظف';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    const form = document.getElementById('addEmployeeForm');
    form.onsubmit = handleEditEmployee;
    
    // Hide password field for edit
    const passwordField = document.getElementById('employeePassword').closest('.form-group');
    if (passwordField) passwordField.style.display = 'none';
    
    document.getElementById('addEmployeeModal').style.display = 'block';
}

function handleAddEmployee(event) {
    event.preventDefault();
    const name = document.getElementById('employeeName').value.trim();
    const email = document.getElementById('employeeEmail').value.trim().toLowerCase();
    const username = document.getElementById('employeeUsername').value.trim();
    const password = document.getElementById('employeePassword').value;
    const phone = document.getElementById('employeePhone').value.trim();
    const enabled = document.getElementById('employeeEnabled').checked;
    
    // Get permissions
    const permissions = {
        manageAds: document.getElementById('permManageAds').checked,
        manageUsers: document.getElementById('permManageUsers').checked,
        manageCategories: document.getElementById('permManageCategories').checked,
        manageCountries: document.getElementById('permManageCountries').checked,
        managePayments: document.getElementById('permManagePayments').checked,
        viewAnalytics: document.getElementById('permViewAnalytics').checked,
        manageEmployees: document.getElementById('permManageEmployees').checked,
        manageSettings: document.getElementById('permManageSettings').checked
    };
    
    const users = getUsers();
    
    // Check if email exists
    const emailExists = users.find(u => u.email.toLowerCase() === email);
    if (emailExists) {
        showNotification('هذا البريد الإلكتروني مستخدم بالفعل', 'error');
        return;
    }
    
    // Check if username exists
    const usernameExists = users.find(u => u.username && u.username.toLowerCase() === username.toLowerCase());
    if (usernameExists) {
        showNotification('اسم المستخدم هذا مستخدم بالفعل', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error');
        return;
    }
    
    const newEmployee = {
        id: 'employee_' + Date.now(),
        name: name,
        email: email,
        username: username,
        password: password,
        phone: phone,
        role: 'employee',
        permissions: permissions,
        enabled: enabled,
        suspended: false,
        devices: [],
        createdAt: new Date().toISOString(),
        lastLogin: null,
        lastLogout: null,
        lastActivity: null
    };
    
    users.push(newEmployee);
    saveUsers(users);
    closeModal('addEmployeeModal');
    loadAdminEmployees();
    showNotification('تم إضافة الموظف بنجاح', 'success');
    notifySiteUpdate('users');
}

function handleEditEmployee(event) {
    event.preventDefault();
    const employeeId = document.getElementById('editEmployeeId').value;
    const name = document.getElementById('employeeName').value.trim();
    const email = document.getElementById('employeeEmail').value.trim().toLowerCase();
    const username = document.getElementById('employeeUsername').value.trim();
    const phone = document.getElementById('employeePhone').value.trim();
    const enabled = document.getElementById('employeeEnabled').checked;
    
    // Get permissions
    const permissions = {
        manageAds: document.getElementById('permManageAds').checked,
        manageUsers: document.getElementById('permManageUsers').checked,
        manageCategories: document.getElementById('permManageCategories').checked,
        manageCountries: document.getElementById('permManageCountries').checked,
        managePayments: document.getElementById('permManagePayments').checked,
        viewAnalytics: document.getElementById('permViewAnalytics').checked,
        manageEmployees: document.getElementById('permManageEmployees').checked,
        manageSettings: document.getElementById('permManageSettings').checked
    };
    
    const users = getUsers();
    const employeeIndex = users.findIndex(u => u.id === employeeId && u.role === 'employee');
    
    if (employeeIndex === -1) {
        showNotification('الموظف غير موجود', 'error');
        return;
    }
    
    // Check if email exists (excluding current employee)
    const emailExists = users.find(u => u.id !== employeeId && u.email.toLowerCase() === email);
    if (emailExists) {
        showNotification('هذا البريد الإلكتروني مستخدم بالفعل', 'error');
        return;
    }
    
    // Check if username exists (excluding current employee)
    const usernameExists = users.find(u => u.id !== employeeId && u.username && u.username.toLowerCase() === username.toLowerCase());
    if (usernameExists) {
        showNotification('اسم المستخدم هذا مستخدم بالفعل', 'error');
        return;
    }
    
    users[employeeIndex].name = name;
    users[employeeIndex].email = email;
    users[employeeIndex].username = username;
    users[employeeIndex].phone = phone;
    users[employeeIndex].permissions = permissions;
    users[employeeIndex].enabled = enabled;
    users[employeeIndex].updatedAt = new Date().toISOString();
    
    saveUsers(users);
    closeModal('addEmployeeModal');
    loadAdminEmployees();
    showNotification('تم تحديث الموظف بنجاح', 'success');
    notifySiteUpdate('users');
}

function editEmployeePermissions(employeeId) {
    showEditEmployeeModal(employeeId);
}

function suspendEmployee(employeeId) {
    if (!confirm('هل أنت متأكد من تعطيل هذا الموظف؟')) return;
    
    const users = getUsers();
    const employeeIndex = users.findIndex(u => u.id === employeeId && u.role === 'employee');
    
    if (employeeIndex !== -1) {
        users[employeeIndex].suspended = true;
        users[employeeIndex].suspendedAt = new Date().toISOString();
        saveUsers(users);
        loadAdminEmployees();
        showNotification('تم تعطيل الموظف بنجاح', 'success');
        notifySiteUpdate('users');
    }
}

function activateEmployee(employeeId) {
    if (!confirm('هل أنت متأكد من تفعيل هذا الموظف؟')) return;
    
    const users = getUsers();
    const employeeIndex = users.findIndex(u => u.id === employeeId && u.role === 'employee');
    
    if (employeeIndex !== -1) {
        users[employeeIndex].suspended = false;
        users[employeeIndex].enabled = true;
        delete users[employeeIndex].suspendedAt;
        saveUsers(users);
        loadAdminEmployees();
        showNotification('تم تفعيل الموظف بنجاح', 'success');
        notifySiteUpdate('users');
    }
}

function deleteEmployee(employeeId) {
    if (!confirm('هل أنت متأكد من حذف هذا الموظف؟ لا يمكن التراجع عن هذه العملية.')) return;
    
    const users = getUsers();
    const filteredUsers = users.filter(u => u.id !== employeeId);
    saveUsers(filteredUsers);
    loadAdminEmployees();
    showNotification('تم حذف الموظف بنجاح', 'success');
    notifySiteUpdate('users');
}

function viewEmployeeDevices(employeeId) {
    const users = getUsers();
    const employee = users.find(u => u.id === employeeId && u.role === 'employee');
    
    if (!employee) {
        showNotification('الموظف غير موجود', 'error');
        return;
    }
    
    const devices = employee.devices || [];
    const devicesList = document.getElementById('employeeDevicesList');
    
    if (!devicesList) return;
    
    if (devices.length === 0) {
        devicesList.innerHTML = '<div class="admin-item"><p>لا توجد أجهزة مسجلة</p></div>';
    } else {
        devicesList.innerHTML = devices.map((device, index) => {
            const statusBadge = device.disabled 
                ? '<span class="status-badge status-rejected">معطل</span>'
                : '<span class="status-badge status-active">نشط</span>';
            
            const lastLogin = device.lastLogin ? new Date(device.lastLogin).toLocaleString('ar') : '—';
            const lastLogout = device.lastLogout ? new Date(device.lastLogout).toLocaleString('ar') : '—';
            const lastActivity = device.lastActivity ? new Date(device.lastActivity).toLocaleString('ar') : '—';
            
            return `
                <div class="admin-item">
                    <div class="admin-item-info" style="flex:1;">
                        <div class="admin-item-title">${device.deviceName || 'جهاز غير معروف'} ${statusBadge}</div>
                        <div class="admin-item-meta">
                            معرف الجهاز: ${device.deviceId || '—'} | IP: ${device.ipAddress || '—'}
                        </div>
                        <div class="admin-item-meta" style="margin-top:8px; font-size:0.9em; color:#666;">
                            آخر دخول: ${lastLogin} | آخر خروج: ${lastLogout} | آخر نشاط: ${lastActivity}
                        </div>
                        <div class="admin-item-meta" style="margin-top:4px; font-size:0.9em; color:#666;">
                            تاريخ التسجيل: ${device.registeredAt ? new Date(device.registeredAt).toLocaleString('ar') : '—'}
                        </div>
                    </div>
                    <div class="admin-item-actions">
                        ${device.disabled
                            ? `<button class="btn-small btn-approve" onclick="enableEmployeeDevice('${employeeId}', ${index})">تفعيل</button>`
                            : `<button class="btn-small btn-reject" onclick="disableEmployeeDevice('${employeeId}', ${index})">تعطيل</button>`
                        }
                        <button class="btn-small btn-delete" onclick="removeEmployeeDevice('${employeeId}', ${index})">حذف</button>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    document.getElementById('viewEmployeeDevicesModal').style.display = 'block';
}

function disableEmployeeDevice(employeeId, deviceIndex) {
    if (!confirm('هل أنت متأكد من تعطيل هذا الجهاز؟')) return;
    
    const users = getUsers();
    const employee = users.find(u => u.id === employeeId && u.role === 'employee');
    
    if (employee && employee.devices && employee.devices[deviceIndex]) {
        employee.devices[deviceIndex].disabled = true;
        employee.devices[deviceIndex].disabledAt = new Date().toISOString();
        saveUsers(users);
        viewEmployeeDevices(employeeId);
        showNotification('تم تعطيل الجهاز بنجاح', 'success');
    }
}

function enableEmployeeDevice(employeeId, deviceIndex) {
    if (!confirm('هل أنت متأكد من تفعيل هذا الجهاز؟')) return;
    
    const users = getUsers();
    const employee = users.find(u => u.id === employeeId && u.role === 'employee');
    
    if (employee && employee.devices && employee.devices[deviceIndex]) {
        employee.devices[deviceIndex].disabled = false;
        delete employee.devices[deviceIndex].disabledAt;
        saveUsers(users);
        viewEmployeeDevices(employeeId);
        showNotification('تم تفعيل الجهاز بنجاح', 'success');
    }
}

function removeEmployeeDevice(employeeId, deviceIndex) {
    if (!confirm('هل أنت متأكد من حذف هذا الجهاز؟')) return;
    
    const users = getUsers();
    const employee = users.find(u => u.id === employeeId && u.role === 'employee');
    
    if (employee && employee.devices) {
        employee.devices.splice(deviceIndex, 1);
        saveUsers(users);
        viewEmployeeDevices(employeeId);
        showNotification('تم حذف الجهاز بنجاح', 'success');
    }
}

function searchEmployeesAdmin() {
    const searchTerm = document.getElementById('searchEmployeesAdmin').value;
    const filterStatus = document.getElementById('filterEmployeesStatus').value;
    loadAdminEmployees(searchTerm, filterStatus);
}

function filterEmployeesAdmin() {
    searchEmployeesAdmin();
}

// =========================
// Verification Plans Management
// =========================
function loadAdminVerificationPlans() {
    const list = document.getElementById('adminVerificationPlansList');
    if (!list) return;
    
    const plans = getVerificationPlans();
    if (plans.length === 0) {
        list.innerHTML = '<div class="admin-item"><p>لا توجد خطط</p></div>';
        return;
    }
    
    list.innerHTML = plans.map(plan => {
        const periodLabels = {
            'month': 'شهر',
            '3months': '3 أشهر',
            '6months': '6 أشهر',
            'year': 'سنة'
        };
        const statusBadge = plan.enabled !== false 
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${plan.name} ${statusBadge}</div>
                    <div class="admin-item-meta">
                        السعر: ${plan.price} د.أ | الفترة: ${periodLabels[plan.period] || plan.periodLabel} | المعرف: ${plan.id}
                    </div>
                    <div class="admin-item-description">
                        <strong>المميزات:</strong>
                        <ul style="margin:8px 0 0 20px;">
                            ${plan.features.map(f => `<li>${f}</li>`).join('')}
                        </ul>
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditVerificationPlanModal('${plan.id}')">تعديل</button>
                    <button class="btn-small btn-delete" onclick="deleteVerificationPlan('${plan.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddVerificationPlanModal() {
    document.getElementById('editVerificationPlanId').value = '';
    document.getElementById('addVerificationPlanForm').reset();
    document.getElementById('verificationPlanEnabled').checked = true;
    const modal = document.getElementById('addVerificationPlanModal');
    modal.querySelector('h3').textContent = 'إضافة خطة توثيق جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة الخطة';
    document.getElementById('addVerificationPlanModal').style.display = 'block';
}

function showEditVerificationPlanModal(planId) {
    const plans = getVerificationPlans();
    const plan = plans.find(p => p.id === planId);
    if (!plan) return;
    
    document.getElementById('editVerificationPlanId').value = planId;
    document.getElementById('verificationPlanName').value = plan.name;
    document.getElementById('verificationPlanId').value = plan.id;
    document.getElementById('verificationPlanPrice').value = plan.price;
    document.getElementById('verificationPlanPeriod').value = plan.period;
    document.getElementById('verificationPlanFeatures').value = plan.features.join('\n');
    document.getElementById('verificationPlanEnabled').checked = plan.enabled !== false;
    
    const modal = document.getElementById('addVerificationPlanModal');
    modal.querySelector('h3').textContent = 'تعديل خطة التوثيق';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    document.getElementById('addVerificationPlanModal').style.display = 'block';
}

function handleAddVerificationPlan(event) {
    event.preventDefault();
    const planId = document.getElementById('editVerificationPlanId').value;
    const name = document.getElementById('verificationPlanName').value;
    const id = document.getElementById('verificationPlanId').value.toLowerCase();
    const price = parseFloat(document.getElementById('verificationPlanPrice').value);
    const period = document.getElementById('verificationPlanPeriod').value;
    const featuresText = document.getElementById('verificationPlanFeatures').value;
    const enabled = document.getElementById('verificationPlanEnabled').checked;
    
    const periodLabels = {
        'month': 'شهر',
        '3months': '3 أشهر',
        '6months': '6 أشهر',
        'year': 'سنة'
    };
    
    const features = featuresText.split('\n').map(f => f.trim()).filter(f => f.length > 0);
    
    const plans = getVerificationPlans();
    
    if (planId) {
        // Edit existing plan
        const planIndex = plans.findIndex(p => p.id === planId);
        if (planIndex === -1) {
            showNotification('الخطة غير موجودة', 'error');
            return;
        }
        plans[planIndex].name = name;
        plans[planIndex].id = id;
        plans[planIndex].price = price;
        plans[planIndex].period = period;
        plans[planIndex].periodLabel = periodLabels[period] || period;
        plans[planIndex].features = features;
        plans[planIndex].enabled = enabled;
        showNotification('تم تحديث الخطة بنجاح', 'success');
    } else {
        // Add new plan
        if (plans.find(p => p.id === id)) {
            showNotification('معرف الخطة موجود بالفعل', 'error');
            return;
        }
        plans.push({
            id: id,
            name: name,
            price: price,
            period: period,
            periodLabel: periodLabels[period] || period,
            features: features,
            enabled: enabled
        });
        showNotification('تم إضافة الخطة بنجاح', 'success');
    }
    
    saveVerificationPlans(plans);
    closeModal('addVerificationPlanModal');
    loadAdminVerificationPlans();
}

function deleteVerificationPlan(planId) {
    if (!confirm('هل أنت متأكد من حذف هذه الخطة؟')) return;
    
    const plans = getVerificationPlans();
    const filteredPlans = plans.filter(p => p.id !== planId);
    saveVerificationPlans(filteredPlans);
    loadAdminVerificationPlans();
    showNotification('تم حذف الخطة بنجاح', 'success');
}

// =========================
// Promotion Plans Management
// =========================
function loadAdminPromotionPlans() {
    const list = document.getElementById('adminPromotionPlansList');
    if (!list) return;
    
    const plans = getPromotionPlans();
    if (plans.length === 0) {
        list.innerHTML = '<div class="admin-item"><p>لا توجد خطط</p></div>';
        return;
    }
    
    list.innerHTML = plans.map(plan => {
        const statusBadge = plan.enabled !== false 
            ? '<span class="status-badge status-active">مفعّلة</span>'
            : '<span class="status-badge status-rejected">معطّلة</span>';
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title">${plan.name} ${statusBadge}</div>
                    <div class="admin-item-meta">
                        السعر: ${plan.price} د.ع | المدة: ${plan.days} ${plan.days === 1 ? 'يوم' : 'أيام'} | المعرف: ${plan.id}
                    </div>
                    <div class="admin-item-description">
                        <strong>المميزات:</strong>
                        <ul style="margin:8px 0 0 20px;">
                            ${plan.features.map(f => `<li>${f}</li>`).join('')}
                        </ul>
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-edit" onclick="showEditPromotionPlanModal('${plan.id}')">تعديل</button>
                    <button class="btn-small btn-delete" onclick="deletePromotionPlan('${plan.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddPromotionPlanModal() {
    document.getElementById('editPromotionPlanId').value = '';
    document.getElementById('addPromotionPlanForm').reset();
    document.getElementById('promotionPlanEnabled').checked = true;
    const modal = document.getElementById('addPromotionPlanModal');
    modal.querySelector('h3').textContent = 'إضافة خطة ترويج جديدة';
    modal.querySelector('button[type="submit"]').textContent = 'إضافة الخطة';
    document.getElementById('addPromotionPlanModal').style.display = 'block';
}

function showEditPromotionPlanModal(planId) {
    const plans = getPromotionPlans();
    const plan = plans.find(p => p.id === planId);
    if (!plan) return;
    
    document.getElementById('editPromotionPlanId').value = planId;
    document.getElementById('promotionPlanName').value = plan.name;
    document.getElementById('promotionPlanId').value = plan.id;
    document.getElementById('promotionPlanDays').value = plan.days;
    document.getElementById('promotionPlanPrice').value = plan.price;
    document.getElementById('promotionPlanFeatures').value = plan.features.join('\n');
    document.getElementById('promotionPlanEnabled').checked = plan.enabled !== false;
    
    const modal = document.getElementById('addPromotionPlanModal');
    modal.querySelector('h3').textContent = 'تعديل خطة الترويج';
    modal.querySelector('button[type="submit"]').textContent = 'حفظ التغييرات';
    document.getElementById('addPromotionPlanModal').style.display = 'block';
}

function handleAddPromotionPlan(event) {
    event.preventDefault();
    const planId = document.getElementById('editPromotionPlanId').value;
    const name = document.getElementById('promotionPlanName').value;
    const id = document.getElementById('promotionPlanId').value.toLowerCase();
    const days = parseInt(document.getElementById('promotionPlanDays').value);
    const price = parseFloat(document.getElementById('promotionPlanPrice').value);
    const featuresText = document.getElementById('promotionPlanFeatures').value;
    const enabled = document.getElementById('promotionPlanEnabled').checked;
    
    const features = featuresText.split('\n').map(f => f.trim()).filter(f => f.length > 0);
    
    const plans = getPromotionPlans();
    
    if (planId) {
        // Edit existing plan
        const planIndex = plans.findIndex(p => p.id === planId);
        if (planIndex === -1) {
            showNotification('الخطة غير موجودة', 'error');
            return;
        }
        plans[planIndex].name = name;
        plans[planIndex].id = id;
        plans[planIndex].days = days;
        plans[planIndex].price = price;
        plans[planIndex].features = features;
        plans[planIndex].enabled = enabled;
        showNotification('تم تحديث الخطة بنجاح', 'success');
    } else {
        // Add new plan
        if (plans.find(p => p.id === id)) {
            showNotification('معرف الخطة موجود بالفعل', 'error');
            return;
        }
        plans.push({
            id: id,
            name: name,
            days: days,
            price: price,
            features: features,
            enabled: enabled
        });
        showNotification('تم إضافة الخطة بنجاح', 'success');
    }
    
    savePromotionPlans(plans);
    closeModal('addPromotionPlanModal');
    loadAdminPromotionPlans();
}

function deletePromotionPlan(planId) {
    if (!confirm('هل أنت متأكد من حذف هذه الخطة؟')) return;
    
    const plans = getPromotionPlans();
    const filteredPlans = plans.filter(p => p.id !== planId);
    savePromotionPlans(filteredPlans);
    loadAdminPromotionPlans();
    showNotification('تم حذف الخطة بنجاح', 'success');
}

// =========================
// Custom Code Functions
// =========================
function saveCustomCode() {
    const htmlCode = document.getElementById('customHTMLCode').value;
    const cssCode = document.getElementById('customCSSCode').value;
    const jsCode = document.getElementById('customJSCode').value;
    
    const settings = getSettings();
    settings.customHTML = htmlCode;
    settings.customCSS = cssCode;
    settings.customJS = jsCode;
    saveSettings(settings);
    
    const messageDiv = document.getElementById('customCodeMessage');
    if (messageDiv) {
        messageDiv.textContent = 'تم حفظ الأكواد بنجاح! سيتم تطبيقها على جميع الصفحات.';
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
    
    // Notify site to reload custom code
    notifySiteUpdate('settings');
    showNotification('تم حفظ الأكواد المخصصة بنجاح', 'success');
}

function clearCustomCode() {
    if (!confirm('هل أنت متأكد من مسح جميع الأكواد المخصصة؟')) return;
    
    document.getElementById('customHTMLCode').value = '';
    document.getElementById('customCSSCode').value = '';
    document.getElementById('customJSCode').value = '';
    
    const settings = getSettings();
    delete settings.customHTML;
    delete settings.customCSS;
    delete settings.customJS;
    saveSettings(settings);
    
    showNotification('تم مسح الأكواد بنجاح', 'success');
    notifySiteUpdate('settings');
}

function loadCustomCode() {
    const settings = getSettings();
    const htmlInput = document.getElementById('customHTMLCode');
    const cssInput = document.getElementById('customCSSCode');
    const jsInput = document.getElementById('customJSCode');
    
    if (htmlInput) htmlInput.value = settings.customHTML || '';
    if (cssInput) cssInput.value = settings.customCSS || '';
    if (jsInput) jsInput.value = settings.customJS || '';
}

// =========================
// Notifications Functions
// =========================
function sendNotification() {
    const text = document.getElementById('notificationText').value.trim();
    if (!text) {
        alert('يرجى إدخال نص الإشعار');
        return;
    }
    
    const type = document.getElementById('notificationType').value;
    const position = document.getElementById('notificationPosition').value;
    const hasTimer = document.getElementById('notificationHasTimer').checked;
    const expiry = hasTimer ? document.getElementById('notificationExpiry').value : null;
    const link = document.getElementById('notificationLink').value.trim() || null;
    
    const notifications = getSiteNotifications();
    const newNotification = {
        id: 'notif_' + Date.now(),
        text: text,
        type: type,
        position: position,
        link: link,
        expiry: expiry ? new Date(expiry).toISOString() : null,
        createdAt: new Date().toISOString(),
        active: true
    };
    
    notifications.push(newNotification);
    saveSiteNotifications(notifications);
    
    // Clear form
    document.getElementById('notificationText').value = '';
    document.getElementById('notificationLink').value = '';
    document.getElementById('notificationHasTimer').checked = false;
    document.getElementById('notificationTimerGroup').style.display = 'none';
    
    const messageDiv = document.getElementById('notificationMessage');
    if (messageDiv) {
        messageDiv.textContent = 'تم إرسال الإشعار بنجاح!';
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
    
    loadActiveNotifications();
    notifySiteUpdate('notifications');
    showNotification('تم إرسال الإشعار بنجاح', 'success');
}

function loadActiveNotifications() {
    const notifications = getSiteNotifications();
    const activeNotifications = notifications.filter(n => {
        if (!n.active) return false;
        if (n.expiry) {
            return new Date(n.expiry) > new Date();
        }
        return true;
    });
    
    const listEl = document.getElementById('activeNotificationsList');
    if (!listEl) return;
    
    if (activeNotifications.length === 0) {
        listEl.innerHTML = '<div class="admin-item"><p>لا توجد إشعارات نشطة</p></div>';
        return;
    }
    
    listEl.innerHTML = activeNotifications.map(notif => {
        const typeColors = {
            info: '#3498db',
            success: '#2ecc71',
            warning: '#f39c12',
            error: '#e74c3c',
            promotion: '#9b59b6'
        };
        
        return `
            <div class="admin-item">
                <div class="admin-item-info">
                    <div class="admin-item-title" style="color: ${typeColors[notif.type] || '#333'}">
                        ${notif.text}
                    </div>
                    <div class="admin-item-meta">
                        النوع: ${notif.type} | الموضع: ${notif.position}
                        ${notif.expiry ? `| ينتهي: ${new Date(notif.expiry).toLocaleString('ar')}` : ''}
                        ${notif.link ? `| رابط: ${notif.link}` : ''}
                    </div>
                </div>
                <div class="admin-item-actions">
                    <button class="btn-small btn-delete" onclick="deleteNotification('${notif.id}')">حذف</button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteNotification(notifId) {
    if (!confirm('هل أنت متأكد من حذف هذا الإشعار؟')) return;
    
    const notifications = getSiteNotifications();
    const filtered = notifications.filter(n => n.id !== notifId);
    saveSiteNotifications(filtered);
    loadActiveNotifications();
    notifySiteUpdate('notifications');
    showNotification('تم حذف الإشعار بنجاح', 'success');
}

function getSiteNotifications() {
    return JSON.parse(localStorage.getItem('site_notifications') || '[]');
}

function saveSiteNotifications(notifications) {
    localStorage.setItem('site_notifications', JSON.stringify(notifications));
}

// Toggle notification timer group
document.addEventListener('DOMContentLoaded', function() {
    const timerCheckbox = document.getElementById('notificationHasTimer');
    const timerGroup = document.getElementById('notificationTimerGroup');
    if (timerCheckbox && timerGroup) {
        timerCheckbox.addEventListener('change', function() {
            timerGroup.style.display = this.checked ? 'block' : 'none';
        });
    }
});

// =========================
// Monetization Functions
// =========================
function saveMonetizationSettings() {
    const settings = getSettings();
    settings.enableAdViews = document.getElementById('enableAdViews').checked;
    settings.enableFavoriteAds = document.getElementById('enableFavoriteAds').checked;
    settings.enableAdMonetization = document.getElementById('enableAdMonetization').checked;
    settings.premiumAdPrice = parseFloat(document.getElementById('premiumAdPrice').value) || 5.00;
    settings.profitPercentage = parseInt(document.getElementById('profitPercentage').value) || 100;
    
    saveSettings(settings);
    
    const messageDiv = document.getElementById('monetizationMessage');
    if (messageDiv) {
        messageDiv.textContent = 'تم حفظ إعدادات الربح بنجاح!';
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
    
    loadMonetizationStats();
    showNotification('تم حفظ إعدادات الربح بنجاح', 'success');
}

function loadMonetizationStats() {
    const settings = getSettings();
    
    // Load settings
    if (document.getElementById('enableAdViews')) {
        document.getElementById('enableAdViews').checked = settings.enableAdViews !== false;
    }
    if (document.getElementById('enableFavoriteAds')) {
        document.getElementById('enableFavoriteAds').checked = settings.enableFavoriteAds !== false;
    }
    if (document.getElementById('enableAdMonetization')) {
        document.getElementById('enableAdMonetization').checked = settings.enableAdMonetization !== false;
    }
    if (document.getElementById('premiumAdPrice')) {
        document.getElementById('premiumAdPrice').value = settings.premiumAdPrice || 5.00;
    }
    if (document.getElementById('profitPercentage')) {
        document.getElementById('profitPercentage').value = settings.profitPercentage || 100;
    }
    
    // Calculate stats
    const ads = getAds();
    const promotions = getPromotions();
    const activePromotions = promotions.filter(p => p.status === 'approved' && p.expiresAt && new Date(p.expiresAt) > new Date());
    
    // Calculate promotion profit
    let promotionProfit = 0;
    promotions.forEach(p => {
        if (p.status === 'approved' && p.price) {
            promotionProfit += parseFloat(p.price) || 0;
        }
    });
    
    // Calculate verification profit
    let verificationProfit = 0;
    let verificationCount = 0;
    try {
        const verificationRequests = getVerificationRequests();
        verificationRequests.forEach(v => {
            if (v.status === 'approved' && v.amount) {
                verificationProfit += parseFloat(v.amount) || 0;
                verificationCount++;
            }
        });
    } catch(e) {
        console.error('Error loading verification requests:', e);
    }
    
    // Calculate total profit
    const totalProfit = promotionProfit + verificationProfit;
    
    // Calculate total payments count
    const totalPayments = promotions.filter(p => p.status === 'approved').length + verificationCount;
    
    // Count verified users
    const users = getUsers();
    const verifiedUsers = users.filter(u => u.verified === true && (!u.verificationExpiresAt || new Date(u.verificationExpiresAt) > new Date())).length;
    
    const totalViews = getTotalAdViews();
    const totalFavorites = getTotalFavoriteAds();
    
    // Update display
    if (document.getElementById('totalProfit')) {
        document.getElementById('totalProfit').textContent = totalProfit.toFixed(2) + ' د.ع';
    }
    if (document.getElementById('promotionProfit')) {
        document.getElementById('promotionProfit').textContent = promotionProfit.toFixed(2) + ' د.ع';
    }
    if (document.getElementById('verificationProfit')) {
        document.getElementById('verificationProfit').textContent = verificationProfit.toFixed(2) + ' د.ع';
    }
    if (document.getElementById('totalPayments')) {
        document.getElementById('totalPayments').textContent = totalPayments;
    }
    if (document.getElementById('totalAdViewsCount')) {
        document.getElementById('totalAdViewsCount').textContent = totalViews;
    }
    if (document.getElementById('totalFavoriteAds')) {
        document.getElementById('totalFavoriteAds').textContent = totalFavorites;
    }
    if (document.getElementById('totalPromotedAds')) {
        document.getElementById('totalPromotedAds').textContent = activePromotions.length;
    }
    if (document.getElementById('totalVerifiedUsers')) {
        document.getElementById('totalVerifiedUsers').textContent = verifiedUsers;
    }
    
    loadPaymentsHistory();
}

// Helper function to get verification requests
function getVerificationRequests() {
    try {
        return JSON.parse(localStorage.getItem('verification_requests') || '[]');
    } catch(e) {
        return [];
    }
}

function getTotalAdViews() {
    const views = JSON.parse(localStorage.getItem('ad_views') || '{}');
    return Object.values(views).reduce((sum, count) => sum + (count || 0), 0);
}

function getTotalFavoriteAds() {
    const users = getUsers();
    let total = 0;
    users.forEach(user => {
        const favorites = JSON.parse(localStorage.getItem(`user_${user.id}_favorites`) || '[]');
        total += favorites.length;
    });
    return total;
}

function loadPaymentsHistory() {
    const promotions = getPromotions();
    const payments = [];
    
    // Add promotion payments
    promotions.filter(p => p.status === 'approved' && p.price).forEach(p => {
        payments.push({
            id: p.id,
            adId: p.adId,
            user: p.name,
            amount: p.price,
            date: p.createdAt,
            type: 'ترويج إعلان',
            category: 'promotion'
        });
    });
    
    // Add verification payments
    try {
        const verificationRequests = getVerificationRequests();
        verificationRequests.filter(v => v.status === 'approved' && v.amount).forEach(v => {
            payments.push({
                id: v.id,
                userId: v.userId,
                user: v.userName,
                amount: v.amount,
                date: v.createdAt || v.approvedAt,
                type: `توثيق - ${v.planTitle || v.planKey || 'غير محدد'}`,
                category: 'verification'
            });
        });
    } catch(e) {
        console.error('Error loading verification payments:', e);
    }
    
    // Sort by date (newest first)
    payments.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const listEl = document.getElementById('paymentsHistoryList');
    if (!listEl) return;
    
    if (payments.length === 0) {
        listEl.innerHTML = '<div class="admin-item"><p>لا توجد مدفوعات</p></div>';
        return;
    }
    
    listEl.innerHTML = payments.slice(0, 50).map(payment => {
        const categoryColor = payment.category === 'promotion' ? '#f5576c' : '#4facfe';
        return `
            <div class="admin-item" style="border-right: 4px solid ${categoryColor};">
                <div class="admin-item-info">
                    <div class="admin-item-title">
                        ${payment.user} - ${payment.type}
                        <span style="font-size: 0.85em; color: ${categoryColor}; margin-right: 8px;">
                            ${payment.category === 'promotion' ? '📢' : '✓'}
                        </span>
                    </div>
                    <div class="admin-item-meta">
                        المبلغ: <strong>${payment.amount} د.ع</strong> | التاريخ: ${new Date(payment.date).toLocaleString('ar')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// =========================
// Ad Limits Functions
// =========================
function saveAdLimitsSettings() {
    const settings = getSettings();
    settings.freeAdsLimit = parseInt(document.getElementById('freeAdsLimit').value) || 5;
    settings.requirePromotionAfterLimit = document.getElementById('requirePromotionAfterLimit').checked;
    settings.limitExceededMessage = document.getElementById('limitExceededMessage').value;
    
    saveSettings(settings);
    
    const messageDiv = document.getElementById('adLimitsMessage');
    if (messageDiv) {
        messageDiv.textContent = 'تم حفظ إعدادات حدود الإعلانات بنجاح!';
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
    
    loadUserAdsStats();
    showNotification('تم حفظ إعدادات حدود الإعلانات بنجاح', 'success');
}

function loadUserAdsStats() {
    const settings = getSettings();
    const freeLimit = settings.freeAdsLimit || 5;
    
    if (document.getElementById('freeAdsLimit')) {
        document.getElementById('freeAdsLimit').value = freeLimit;
    }
    if (document.getElementById('requirePromotionAfterLimit')) {
        document.getElementById('requirePromotionAfterLimit').checked = settings.requirePromotionAfterLimit !== false;
    }
    if (document.getElementById('limitExceededMessage')) {
        document.getElementById('limitExceededMessage').value = settings.limitExceededMessage || 'لقد وصلت إلى الحد الأقصى من الإعلانات المجانية. يرجى ترقية إعلانك للاستمرار.';
    }
    
    const users = getUsers().filter(u => u.role !== 'admin');
    const ads = getAds();
    
    const stats = users.map(user => {
        const userAds = ads.filter(a => a.userId === user.id && a.status === 'active');
        const isOverLimit = userAds.length > freeLimit;
        return {
            user: user,
            adsCount: userAds.length,
            isOverLimit: isOverLimit
        };
    }).sort((a, b) => b.adsCount - a.adsCount);
    
    const listEl = document.getElementById('userAdsStatsList');
    if (!listEl) return;
    
    if (stats.length === 0) {
        listEl.innerHTML = '<div class="admin-item"><p>لا يوجد مستخدمون</p></div>';
        return;
    }
    
    listEl.innerHTML = stats.map(stat => `
        <div class="admin-item">
            <div class="admin-item-info">
                <div class="admin-item-title">
                    ${stat.user.name} 
                    ${stat.isOverLimit ? '<span class="status-badge status-rejected">تجاوز الحد</span>' : '<span class="status-badge status-active">ضمن الحد</span>'}
                </div>
                <div class="admin-item-meta">
                    عدد الإعلانات: ${stat.adsCount} / ${freeLimit} | البريد: ${stat.user.email}
                </div>
            </div>
        </div>
    `).join('');
}

// =========================
// Password Reset Functions
// =========================
function showForgotPasswordModal() {
    const modal = document.getElementById('forgotPasswordModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function handleForgotPassword(event) {
    event.preventDefault();
    const email = document.getElementById('forgotPasswordEmail').value.trim();
    
    const users = getUsers();
    const user = users.find(u => normalizeEmailAddress(u.email) === normalizeEmailAddress(email));
    
    const messageDiv = document.getElementById('forgotPasswordMessage');
    const errorDiv = document.getElementById('forgotPasswordError');
    
    if (messageDiv) messageDiv.style.display = 'none';
    if (errorDiv) errorDiv.style.display = 'none';
    
    if (!user) {
        if (errorDiv) {
            errorDiv.textContent = 'البريد الإلكتروني غير مسجل';
            errorDiv.style.display = 'block';
        }
        return;
    }
    
    // Generate reset token
    const resetToken = 'reset_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const resetExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours
    
    // Save reset token
    if (!user.resetTokens) user.resetTokens = [];
    user.resetTokens.push({
        token: resetToken,
        expiry: resetExpiry,
        used: false
    });
    
    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex !== -1) {
        users[userIndex] = user;
        saveUsers(users);
    }
    
    // In a real application, you would send an email here
    // For now, we'll show the reset link (in production, this should be sent via email)
    const resetLink = `${window.location.origin}/reset-password.html?token=${resetToken}`;
    
    // Simulate email sending (in production, use a service like EmailJS or backend)
    const emailBody = `مرحباً ${user.name},\n\nلقد طلبت إعادة تعيين كلمة المرور.\n\nرابط إعادة التعيين: ${resetLink}\n\nهذا الرابط صالح لمدة 24 ساعة.\n\nإذا لم تطلب هذا، يرجى تجاهل هذه الرسالة.\n\nمع تحيات،\nفريق السوق بلس`;
    
    // For demo: show the link (in production, send via email to ibraheemhema30@gmail.com)
    if (messageDiv) {
        messageDiv.innerHTML = `تم إرسال رابط إعادة التعيين إلى البريد الإلكتروني.<br><small>للاختبار: <a href="${resetLink}" target="_blank">${resetLink}</a></small>`;
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
    }
    
    // In production, send email to ibraheemhema30@gmail.com with reset link
    console.log('Password reset email should be sent to:', email);
    console.log('Reset link:', resetLink);
}

// =========================
// Change User Password Functions
// =========================
function showChangeUserPasswordModal(userId, userName) {
    document.getElementById('changePasswordUserId').value = userId;
    document.getElementById('changePasswordUserName').textContent = userName;
    document.getElementById('changePasswordNewPassword').value = '';
    document.getElementById('changePasswordConfirm').value = '';
    document.getElementById('changePasswordMessage').style.display = 'none';
    document.getElementById('changePasswordError').style.display = 'none';
    
    const modal = document.getElementById('changeUserPasswordModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function handleChangeUserPassword(event) {
    event.preventDefault();
    const userId = document.getElementById('changePasswordUserId').value;
    const newPassword = document.getElementById('changePasswordNewPassword').value;
    const confirmPassword = document.getElementById('changePasswordConfirm').value;
    
    const messageDiv = document.getElementById('changePasswordMessage');
    const errorDiv = document.getElementById('changePasswordError');
    
    if (messageDiv) messageDiv.style.display = 'none';
    if (errorDiv) errorDiv.style.display = 'none';
    
    if (newPassword.length < 6) {
        if (errorDiv) {
            errorDiv.textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
            errorDiv.style.display = 'block';
        }
        return;
    }
    
    if (newPassword !== confirmPassword) {
        if (errorDiv) {
            errorDiv.textContent = 'كلمات المرور غير متطابقة';
            errorDiv.style.display = 'block';
        }
        return;
    }
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
        if (errorDiv) {
            errorDiv.textContent = 'المستخدم غير موجود';
            errorDiv.style.display = 'block';
        }
        return;
    }
    
    users[userIndex].password = newPassword;
    saveUsers(users);
    
    if (messageDiv) {
        messageDiv.textContent = 'تم تغيير كلمة المرور بنجاح';
        messageDiv.className = 'success-message';
        messageDiv.style.display = 'block';
    }
    
    setTimeout(() => {
        closeModal('changeUserPasswordModal');
        showNotification('تم تغيير كلمة مرور المستخدم بنجاح', 'success');
    }, 1500);
}

// =========================
// Payment Images Functions
// =========================
function addPaymentImageUrl() {
    const urlInput = document.getElementById('paymentImageUrlInput');
    const url = urlInput.value.trim();
    if (!url) {
        alert('يرجى إدخال رابط صورة');
        return;
    }
    
    const settings = getSettings();
    if (!settings.paymentImages) settings.paymentImages = [];
    
    settings.paymentImages.push({
        src: url,
        type: 'url'
    });
    
    saveSettings(settings);
    urlInput.value = '';
    loadPaymentImages();
    showNotification('تم إضافة صورة طريقة دفع', 'success');
}

function loadPaymentImages() {
    const settings = getSettings();
    const images = settings.paymentImages || [];
    const listEl = document.getElementById('paymentImagesList');
    
    if (!listEl) return;
    
    if (images.length === 0) {
        listEl.innerHTML = '<p style="color: #666;">لا توجد صور</p>';
        return;
    }
    
    listEl.innerHTML = images.map((img, index) => `
        <div style="position: relative; border: 1px solid #ddd; border-radius: 8px; padding: 8px; background: #f9f9f9;">
            <img src="${img.src}" alt="Payment method" style="width: 100%; height: auto; max-height: 80px; object-fit: contain;">
            <button onclick="removePaymentImage(${index})" style="position: absolute; top: 4px; left: 4px; background: #e74c3c; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">حذف</button>
        </div>
    `).join('');
}

function removePaymentImage(index) {
    if (!confirm('هل أنت متأكد من حذف هذه الصورة؟')) return;
    
    const settings = getSettings();
    if (settings.paymentImages) {
        settings.paymentImages.splice(index, 1);
        saveSettings(settings);
        loadPaymentImages();
        showNotification('تم حذف الصورة', 'success');
    }
}

// Handle payment images file upload
document.addEventListener('DOMContentLoaded', function() {
    const paymentFilesInput = document.getElementById('paymentImagesFiles');
    if (paymentFilesInput) {
        paymentFilesInput.addEventListener('change', function(e) {
            const files = Array.from(e.target.files);
            if (files.length === 0) return;
            
            const settings = getSettings();
            if (!settings.paymentImages) settings.paymentImages = [];
            
            files.forEach(file => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    settings.paymentImages.push({
                        src: e.target.result,
                        type: 'data'
                    });
                    saveSettings(settings);
                    loadPaymentImages();
                };
                reader.readAsDataURL(file);
            });
            
            showNotification('تم رفع الصور', 'success');
        });
    }
});

// =========================
// Auto-expiry Functions for Promotions/Verifications
// =========================
function checkExpiredPromotionsAndVerifications() {
    // Check promotions
    const promotions = getPromotions();
    const now = new Date();
    let updated = false;
    
    promotions.forEach(promo => {
        if (promo.status === 'approved' && promo.expiresAt) {
            if (new Date(promo.expiresAt) <= now) {
                promo.status = 'expired';
                updated = true;
            }
        }
    });
    
    if (updated) {
        savePromotions(promotions);
        // Update ads
        const ads = getAds();
        ads.forEach(ad => {
            const activePromo = promotions.find(p => p.adId === ad.id && p.status === 'approved');
            ad.isPromoted = !!activePromo;
        });
        saveAds(ads);
        notifySiteUpdate('ads');
    }
    
    // Check verifications
    const users = getUsers();
    let usersUpdated = false;
    
    users.forEach(user => {
        if (user.verified && user.verificationExpiry) {
            if (new Date(user.verificationExpiry) <= now) {
                user.verified = false;
                delete user.verificationExpiry;
                usersUpdated = true;
            }
        }
    });
    
    if (usersUpdated) {
        saveUsers(users);
        notifySiteUpdate('users');
    }
}

// Run expiry check every minute
setInterval(checkExpiredPromotionsAndVerifications, 60000);

// =========================
// Update showAdminTab to load new tabs
// =========================
// Update the existing showAdminTab function
const originalShowAdminTab = showAdminTab;
showAdminTab = function(tabName, clickedElement) {
    originalShowAdminTab(tabName, clickedElement);
    
    if (tabName === 'customCode') {
        if (hasPermission('manageSettings')) {
            loadCustomCode();
        }
    } else if (tabName === 'notifications') {
        if (hasPermission('manageSettings')) {
            loadActiveNotifications();
        }
    } else if (tabName === 'monetization') {
        if (hasPermission('viewAnalytics')) {
            loadMonetizationStats();
        }
    } else if (tabName === 'adLimits') {
        if (hasPermission('manageSettings')) {
            loadUserAdsStats();
        }
    } else if (tabName === 'stories') {
        if (hasPermission('manageAds')) {
            loadAdminStories();
        }
    }
};

// Load custom code and payment images on settings tab
const originalLoadSettings = loadSettings;
loadSettings = function() {
    originalLoadSettings();
    loadCustomCode();
    loadPaymentImages();
};


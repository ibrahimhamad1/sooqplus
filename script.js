// Data Storage
const STORAGE_KEYS = {
    USERS: 'classified_users',
    ADS: 'classified_ads',
    CURRENT_USER: 'classified_current_user',
    SETTINGS: 'classified_settings',
    CATEGORIES: 'classified_categories',
    PROMOTIONS: 'classified_promotions',
    COUNTRIES: 'classified_countries',
    PAYMENT_METHODS: 'classified_payment_methods',
    VERIFICATION_PLANS: 'classified_verification_plans',
    PROMOTION_PLANS: 'classified_promotion_plans'
};

const LANGUAGE_KEY = 'site_language';

// Advanced Storage System using IndexedDB with localStorage fallback
const DB_NAME = 'SoukPlusDB';
const DB_VERSION = 1;
let dbInstance = null;

// Helpers: input normalization
function normalizeEmailAddress(value) {
    const v = (value || '').toString();
    // remove bidi/zero-width controls and spaces around
    return v.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u00A0]/g, '').trim().toLowerCase();
}
function normalizePasswordValue(value) {
    // Keep exact characters but trim surrounding accidental spaces
    return (value || '').toString().replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u00A0]/g, '').trim();
}

// Initialize IndexedDB
function initIndexedDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            console.warn('IndexedDB not supported, using localStorage only');
            resolve(null);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.warn('IndexedDB error, using localStorage fallback');
            resolve(null);
        };

        request.onsuccess = () => {
            dbInstance = request.result;
            resolve(dbInstance);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            
            // Create object stores for all data types
            if (!db.objectStoreNames.contains('data')) {
                const objectStore = db.createObjectStore('data', { keyPath: 'key' });
                objectStore.createIndex('key', 'key', { unique: true });
            }
        };
    });
}

// Get data from IndexedDB or localStorage (async)
async function getStoredData(key) {
    try {
        // Try IndexedDB first
        if (dbInstance) {
            const transaction = dbInstance.transaction(['data'], 'readonly');
            const store = transaction.objectStore('data');
            const request = store.get(key);
            
            return new Promise((resolve) => {
                request.onsuccess = () => {
                    const result = request.result;
                    if (result && result.value !== undefined) {
                        resolve(result.value);
                    } else {
                        // Fallback to localStorage
                        const localData = localStorage.getItem(key);
                        try {
                            resolve(localData ? JSON.parse(localData) : null);
                        } catch {
                            resolve(localData || null);
                        }
                    }
                };
                request.onerror = () => {
                    // Fallback to localStorage
                    const localData = localStorage.getItem(key);
                    try {
                        resolve(localData ? JSON.parse(localData) : null);
                    } catch {
                        resolve(localData || null);
                    }
                };
            });
        } else {
            // Use localStorage
            const localData = localStorage.getItem(key);
            try {
                return localData ? JSON.parse(localData) : null;
            } catch {
                return localData || null;
            }
        }
    } catch (e) {
        // Fallback to localStorage
        const localData = localStorage.getItem(key);
        try {
            return localData ? JSON.parse(localData) : null;
        } catch {
            return localData || null;
        }
    }
}

// Save data to both IndexedDB and localStorage
async function setStoredData(key, value) {
    try {
        // Save to localStorage first (immediate)
        localStorage.setItem(key, JSON.stringify(value));
        
        // Also save to IndexedDB (persistent)
        if (dbInstance) {
            const transaction = dbInstance.transaction(['data'], 'readwrite');
            const store = transaction.objectStore('data');
            await store.put({ key: key, value: value, timestamp: Date.now() });
        }
    } catch (e) {
        console.warn('Error saving to IndexedDB, using localStorage only:', e);
        localStorage.setItem(key, JSON.stringify(value));
    }
}

// Migrate data from localStorage to IndexedDB on first load
async function migrateToIndexedDB() {
    if (!dbInstance) return;
    
    try {
        const keys = Object.values(STORAGE_KEYS);
        keys.push(LANGUAGE_KEY);
        
        for (const key of keys) {
            const localData = localStorage.getItem(key);
            if (localData) {
                try {
                    const parsed = JSON.parse(localData);
                    await setStoredData(key, parsed);
                } catch (e) {
                    // If not JSON, store as string
                    const transaction = dbInstance.transaction(['data'], 'readwrite');
                    const store = transaction.objectStore('data');
                    await store.put({ key: key, value: localData, timestamp: Date.now() });
                }
            }
        }
        
        // Also migrate other localStorage items
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && !keys.includes(key)) {
                try {
                    const value = localStorage.getItem(key);
                    const parsed = JSON.parse(value);
                    await setStoredData(key, parsed);
                } catch (e) {
                    // Skip if not valid JSON
                }
            }
        }
    } catch (e) {
        console.warn('Migration error:', e);
    }
}

// Restore data from IndexedDB to localStorage on page load
async function restoreFromIndexedDB() {
    if (!dbInstance) return;
    
    try {
        const keys = Object.values(STORAGE_KEYS);
        keys.push(LANGUAGE_KEY);
        
        for (const key of keys) {
            const data = await getStoredData(key);
            if (data !== null) {
                // Restore to localStorage for immediate access
                if (typeof data === 'object') {
                    localStorage.setItem(key, JSON.stringify(data));
                } else {
                    localStorage.setItem(key, data);
                }
            }
        }
        
        // Also restore other stored keys
        if (dbInstance) {
            const transaction = dbInstance.transaction(['data'], 'readonly');
            const store = transaction.objectStore('data');
            const request = store.getAll();
            
            request.onsuccess = () => {
                request.result.forEach(item => {
                    if (item && item.key && item.value !== undefined) {
                        try {
                            if (typeof item.value === 'object') {
                                localStorage.setItem(item.key, JSON.stringify(item.value));
                            } else {
                                localStorage.setItem(item.key, item.value);
                            }
                        } catch (e) {
                            console.warn('Error restoring key:', item.key, e);
                        }
                    }
                });
            };
        }
    } catch (e) {
        console.warn('Error restoring from IndexedDB:', e);
    }
}

// Initialize storage system on page load
(async function initStorageSystem() {
    await initIndexedDB();
    if (dbInstance) {
        await migrateToIndexedDB();
        await restoreFromIndexedDB();
    }
})();

async function getLanguage(){
    const lang = await getStoredData(LANGUAGE_KEY);
    return lang || localStorage.getItem(LANGUAGE_KEY) || 'ar';
}

async function setLanguage(lang){
    await setStoredData(LANGUAGE_KEY, lang);
    localStorage.setItem(LANGUAGE_KEY, lang);
    applyLanguage();
}

function applyLanguage(){
    const lang = localStorage.getItem(LANGUAGE_KEY) || 'ar'; // Use sync version for immediate access
    const t = (ar, en) => lang === 'ar' ? ar : en;
    // Navbar texts if elements exist
    const loginLink = document.getElementById('loginLink');
    if (loginLink) loginLink.textContent = t('تسجيل الدخول', 'Login');
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) logoutLink.textContent = t('تسجيل الخروج', 'Logout');
    const postAdLink = document.getElementById('postAdLink');
    if (postAdLink) postAdLink.textContent = t('أضف إعلان', 'Post Ad');
    const userDashboardLink = document.getElementById('userDashboardLink');
    if (userDashboardLink) userDashboardLink.textContent = t('لوحتي', 'Dashboard');
    const adminLink = document.getElementById('adminLink');
    if (adminLink) adminLink.textContent = t('لوحة التحكم', 'Admin');
    // Index page
    const heroTitle = document.querySelector('.hero h2');
    if (heroTitle) heroTitle.textContent = t('ابحث عن ما تريد أو أضف إعلانك مجاناً', 'Find what you need or post your ad');
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.placeholder = t('ابحث عن سيارة، عقار، موبايل...', 'Search cars, real estate, phones...');
    const searchBtn = document.querySelector('.search-bar button');
    if (searchBtn) searchBtn.textContent = t('بحث', 'Search');
    const sectionTitle = document.querySelector('.section-title');
    if (sectionTitle) sectionTitle.textContent = t('الإعلانات المتاحة', 'Available Ads');
    // Camera button
    const cameraBtn = document.getElementById('cameraPostBtn');
    if (cameraBtn) cameraBtn.querySelector('.label').textContent = t('أضف إعلان', 'Post Ad');
}

function ensureNavEnhancements(){
    const nav = document.querySelector('.nav-links');
    if (!nav) return;
    const settings = getSettings();
    // Ensure camera button exists
    if (!document.getElementById('cameraPostBtn')) {
        const a = document.createElement('a');
        a.id = 'cameraPostBtn';
        a.href = 'post-ad.html';
        a.className = 'btn-camera';
        a.innerHTML = `<span class="icon">${getIconHTML('camera', '📷')}</span><span class="label">أضف إعلان</span>`;
        nav.prepend(a);
    }
    // Ensure icon cluster
    let icons = document.querySelector('.nav-icons');
    if (!icons) {
        icons = document.createElement('div');
        icons.className = 'nav-icons';
        // insert before login/logout links
        nav.insertBefore(icons, nav.firstChild);
    }
    icons.innerHTML = '';
    if (settings.enableMessages) {
        const m = document.createElement('a');
        m.href = '#'; m.className = 'icon-btn'; m.title = 'الرسائل'; m.onclick = function(){ openMessages(); return false; };
        m.innerHTML = getIconHTML('messages', '💬');
        icons.appendChild(m);
    }
    if (settings.enableNotifications) {
        const n = document.createElement('a');
        n.href = '#'; n.className = 'icon-btn'; n.title = 'الإشعارات'; n.onclick = function(){ openNotifications(); return false; };
        n.innerHTML = getIconHTML('notifications', '🔔') + '<span class="icon-badge" id="notifBadge" style="display:none;">0</span>';
        icons.appendChild(n);
        updateNotificationBadge();
    }
    if (settings.enableSavedAds) {
        const s = document.createElement('a');
        s.href = '#'; s.className = 'icon-btn'; s.title = 'المحفوظة'; s.onclick = function(){ openSavedAds(); return false; };
        s.innerHTML = getIconHTML('saved', '💾');
        icons.appendChild(s);
    }
    if (settings.enableFavorites) {
        const f = document.createElement('a');
        f.href = '#'; f.className = 'icon-btn'; f.title = 'المفضلة'; f.onclick = function(){ openFavorites(); return false; };
        f.innerHTML = getIconHTML('favorites', '⭐');
        icons.appendChild(f);
    }

    // Ensure user menu (only when logged in)
    const user = getCurrentUser();
    let menu = document.querySelector('.user-menu');
    if (user && !menu) {
        menu = document.createElement('div');
        menu.className = 'user-menu';
        menu.innerHTML = `
            <div class="user-menu-toggle" onclick="toggleUserMenu()">
                <img class="user-avatar" id="userAvatarImg" alt="avatar">
                <span class="user-name" id="userMenuName"></span>
                <span class="user-caret">▾</span>
            </div>
            <div class="user-dropdown" id="userDropdown">
                <button onclick="document.getElementById('avatarInput').click()">تغيير الصورة</button>
                <input type="file" id="avatarInput" class="hidden-input" accept="image/*" onchange="handleAvatarChange(event)">
                <div class="divider"></div>
                <a href="user-dashboard.html">إعلاناتي</a>
                <a href="#" onclick="openFavorites(); return false;">الإعلانات المفضلة</a>
                <a href="#" onclick="openViewedAds(); return false;">الإعلانات المشاهدة</a>
                <a href="user-dashboard.html">حسابي</a>
                ${isAdmin() ? '<a href="admin.html">لوحة التحكم</a>' : ''}
                <div class="divider"></div>
                <div class="lang-switch">
                    <button class="lang-btn" id="langArBtn" onclick="setLanguage('ar')">AR</button>
                    <button class="lang-btn" id="langEnBtn" onclick="setLanguage('en')">EN</button>
                </div>
            </div>
        `;
        nav.appendChild(menu);
    }
    if (user && menu) {
        const nameEl = document.getElementById('userMenuName');
        if (nameEl){
            nameEl.innerHTML = (user.name || 'حسابي') + (user.verified ? ' ' + getVerificationBadgeImgHtml() : '');
        }
        const img = document.getElementById('userAvatarImg');
        if (user.avatar) {
            img.src = user.avatar;
        } else {
            // placeholder initials
            const initials = (user.name || 'U').trim()[0] || 'U';
            const svg = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='100%' height='100%' fill='%23222'/><text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle' font-size='36' fill='%23fff' font-family='Arial'>${initials}</text></svg>`;
            img.src = svg;
        }
        // update lang buttons state
        const lang = getLanguage();
        const arBtn = document.getElementById('langArBtn');
        const enBtn = document.getElementById('langEnBtn');
        if (arBtn && enBtn) {
            arBtn.classList.toggle('active', lang === 'ar');
            enBtn.classList.toggle('active', lang === 'en');
        }
    }
}

function toggleUserMenu(){
    const dd = document.getElementById('userDropdown');
    if (dd) dd.classList.toggle('show');
}

function handleAvatarChange(event){
    const file = event.target.files && event.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = function(e){
        const user = getCurrentUser();
        if (!user) return;
        const avatarData = e.target.result;
        user.avatar = avatarData;
        
        // Save to users array first
        const users = getUsers();
        const idx = users.findIndex(u=>u.id===user.id);
        if (idx!==-1) {
            users[idx].avatar = avatarData;
            saveUsers(users);
        } else {
            // If user not found in array, add avatar and save
            user.avatar = avatarData;
            saveUsers(users);
        }
        
        // Then save to current user (this will also save to IndexedDB)
        setCurrentUser(user);
        
        // Update UI immediately
        const img = document.getElementById('userAvatarImg');
        if (img) img.src = avatarData;
        
        // Also update in user dashboard if it exists
        try {
            const userInfoContent = document.getElementById('userInfoContent');
            if (userInfoContent) {
                // Trigger a reload of user info to show updated avatar
                if (typeof loadUserInfo === 'function') {
                    loadUserInfo();
                }
            }
        } catch(e) {}
    };
    reader.readAsDataURL(file);
}

// Minimal storage helpers for notifications and saved/favorites
function getUserKey(prefix){
    const user = getCurrentUser();
    const id = user ? user.id : 'guest';
    return `${prefix}_${id}`;
}

function getNotifications(){
    const all = JSON.parse(localStorage.getItem('notifications') || '[]');
    const user = getCurrentUser();
    if (!user) return [];
    return all.filter(n=> n.userId === user.id);
}

// Create a notification for a specific user
function pushNotification(userId, text, meta){
    if (!userId || !text) return;
    const all = JSON.parse(localStorage.getItem('notifications') || '[]');
    const notification = {
        id: 'notif_' + Date.now(),
        userId: userId,
        text: text,
        read: false,
        createdAt: new Date().toISOString(),
        meta: meta || null
    };
    all.push(notification);
    localStorage.setItem('notifications', JSON.stringify(all));
    updateNotificationBadge();
}

function updateNotificationBadge(){
    const badge = document.getElementById('notifBadge');
    if (!badge) return;
    const count = getNotifications().filter(n=>!n.read).length;
    badge.textContent = String(count);
    badge.style.display = count > 0 ? 'inline-block' : 'none';
}

function getSavedAds(){
    return JSON.parse(localStorage.getItem(getUserKey('saved_ads')) || '[]');
}
function getFavoriteAds(){
    return JSON.parse(localStorage.getItem(getUserKey('favorite_ads')) || '[]');
}

function getViewedAds(){
    return JSON.parse(localStorage.getItem(getUserKey('viewed_ads')) || '[]');
}

function addViewedAd(adId){
    const key = getUserKey('viewed_ads');
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    // Remove if already exists (to move to end)
    const filtered = list.filter(id => id !== adId);
    // Add to end (most recent)
    filtered.push(adId);
    // Keep only last 100 viewed ads
    const finalList = filtered.slice(-100);
    localStorage.setItem(key, JSON.stringify(finalList));
}

// Saved ads helpers
function isAdSaved(adId){
    const list = getSavedAds();
    return list.includes(adId);
}

function saveAdId(adId){
    const key = getUserKey('saved_ads');
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    if (!list.includes(adId)){
        list.push(adId);
        localStorage.setItem(key, JSON.stringify(list));
        try { pushNotification(getCurrentUser() ? getCurrentUser().id : 'guest', 'تم حفظ الإعلان في قائمتك'); } catch(e){}
    }
}

function unsaveAdId(adId){
    const key = getUserKey('saved_ads');
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const updated = list.filter(id => id !== adId);
    localStorage.setItem(key, JSON.stringify(updated));
}

function toggleSaveAd(event, adId){
    if (event) { event.stopPropagation(); event.preventDefault && event.preventDefault(); }
    if (isAdSaved(adId)){
        unsaveAdId(adId);
    } else {
        saveAdId(adId);
    }
    // Refresh current UI pieces if present
    if (typeof renderSavedStateForAd === 'function') renderSavedStateForAd(adId);
    // Update details button label if exists
    const detailsBtn = document.getElementById('saveBtnDetails');
    if (detailsBtn && detailsBtn.dataset.adId === adId){
        const saved = isAdSaved(adId);
        detailsBtn.innerHTML = saved ? `${getIconHTML('saved', '💾')} محفوظ` : `${getIconHTML('saved', '💾')} حفظ`;
        detailsBtn.classList.toggle('saved', saved);
    }
}

// Modals for icons
function openNotifications(){
    const modal = document.createElement('div');
    modal.className = 'modal';
    const list = getNotifications();
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            <h3>الإشعارات</h3>
            <div>${list.length ? list.map(n=>`<p class="notif-item" onclick="handleNotificationClick('${n.id}')" style="cursor:pointer;">${n.text}</p>`).join('') : '<p>لا توجد إشعارات</p>'}</div>
        </div>
    `;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal); modal.style.display = 'block';
    // mark all read
    const all = JSON.parse(localStorage.getItem('notifications') || '[]');
    const user = getCurrentUser();
    if (user) {
        all.forEach(n=>{ if(n.userId===user.id) n.read = true; });
        localStorage.setItem('notifications', JSON.stringify(all));
        updateNotificationBadge();
    }
}

function handleNotificationClick(notificationId){
    const all = JSON.parse(localStorage.getItem('notifications') || '[]');
    const n = all.find(x => x.id === notificationId);
    if (!n) return;
    // mark read immediately
    n.read = true;
    localStorage.setItem('notifications', JSON.stringify(all));
    updateNotificationBadge();
    const meta = n.meta || {};
    if (meta.type === 'official'){
        openMessages();
        setTimeout(()=> openConversation('official'), 50);
        return;
    }
    if (meta.type === 'conversation' && meta.targetId){
        openMessages();
        setTimeout(()=> openConversation(meta.targetId), 50);
        return;
    }
    if (meta.type === 'ad' && meta.targetId){
        viewAd(meta.targetId);
        return;
    }
}

function openSavedAds(){
    const saved = getSavedAds();
    const ads = getAds();
    const items = ads.filter(a=> saved.includes(a.id));
    const html = items.length ? items.map(a=>`<div class=\"admin-item\" onclick=\"viewAd('${a.id}')\" style=\"cursor:pointer;\"><div class=\"admin-item-info\"><div class=\"admin-item-title\">${a.title}</div><div class=\"admin-item-meta\">${a.price.toLocaleString()} دينار</div></div></div>`).join('') : '<p>لا توجد إعلانات محفوظة</p>';
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class=\"modal-content\"><span class=\"close\" onclick=\"this.closest('.modal').remove()\">&times;</span><h3>الإعلانات المحفوظة</h3>${html}</div>`;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal); modal.style.display = 'block';
}

function openFavorites(){
    const fav = getFavoriteAds();
    const ads = getAds();
    const items = ads.filter(a=> fav.includes(a.id));
    const html = items.length ? items.map(a=>`<div class=\"admin-item\" onclick=\"viewAd('${a.id}')\" style=\"cursor:pointer;\"><div class=\"admin-item-info\"><div class=\"admin-item-title\">${a.title}</div><div class=\"admin-item-meta\">${a.price ? a.price.toLocaleString() + ' دينار' : ''}</div></div></div>`).join('') : '<p>لا توجد إعلانات مفضلة</p>';
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class=\"modal-content\"><span class=\"close\" onclick=\"this.closest('.modal').remove()\">&times;</span><h3>الإعلانات المفضلة</h3>${html}</div>`;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal); modal.style.display = 'block';
}

function openViewedAds(){
    const viewed = getViewedAds();
    const ads = getAds();
    // Reverse to show most recent first
    const viewedIds = viewed.slice().reverse();
    const items = ads.filter(a=> viewedIds.includes(a.id));
    // Sort by view order (most recent first)
    const sortedItems = viewedIds.map(id => items.find(a => a.id === id)).filter(a => a);
    const html = sortedItems.length ? sortedItems.map(a=>`<div class=\"admin-item\" onclick=\"viewAd('${a.id}')\" style=\"cursor:pointer;\"><div class=\"admin-item-info\"><div class=\"admin-item-title\">${a.title}</div><div class=\"admin-item-meta\">${a.price ? a.price.toLocaleString() + ' دينار' : ''}</div></div></div>`).join('') : '<p>لا توجد إعلانات مشاهدة</p>';
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class=\"modal-content\"><span class=\"close\" onclick=\"this.closest('.modal').remove()\">&times;</span><h3>الإعلانات المشاهدة</h3>${html}</div>`;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal); modal.style.display = 'block';
}

function openMessages(){
    const current = getCurrentUser();
    if (!current){ alert('يجب تسجيل الدخول لاستخدام الرسائل'); return; }
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content messages-modal">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            <h3>الرسائل</h3>
            <div class="messages-container">
                <div class="conversations-list" id="conversationsList"></div>
                <div class="conversation-panel">
                    <div class="conversation-header" id="conversationHeader">اختر محادثة</div>
                    <div class="messages-thread" id="messagesThread"></div>
                    <form id="sendMessageForm" class="send-message-form" onsubmit="return sendMessage(event)">
                        <div class="send-tools">
                            <button type="button" title="صورة" onclick="document.getElementById('chatImageInput').click()">🖼️</button>
                            <button type="button" title="فيديو" onclick="document.getElementById('chatVideoInput').click()">🎬</button>
                            <button type="button" title="مستند" onclick="document.getElementById('chatFileInput').click()">${getIconHTML('file', '📄')}</button>
                            <button type="button" id="voiceBtn" title="تسجيل صوت" onclick="toggleVoiceRecording()">🎤</button>
                            <input type="file" id="chatImageInput" accept="image/*" class="hidden-input" onchange="handleAttachmentInput(event,'image')">
                            <input type="file" id="chatVideoInput" accept="video/*" class="hidden-input" onchange="handleAttachmentInput(event,'video')">
                            <input type="file" id="chatFileInput" class="hidden-input" onchange="handleAttachmentInput(event,'file')">
                        </div>
                        <input type="text" id="messageInput" placeholder="اكتب رسالتك..." required>
                        <button type="submit" class="btn-primary">إرسال</button>
                    </form>
                </div>
            </div>
        </div>
    `;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal); modal.style.display = 'block';
    renderConversations();
}

// Messaging storage helpers
function getConversations(){
    return JSON.parse(localStorage.getItem('conversations') || '[]');
}

// Official (broadcast) messages helpers
function getOfficialMessages(){
    return JSON.parse(localStorage.getItem('official_messages') || '[]');
}

function saveOfficialMessages(msgs){
    localStorage.setItem('official_messages', JSON.stringify(msgs));
}

function addOfficialMessage(text){
    const msgs = getOfficialMessages();
    msgs.push({ id: 'off_' + Date.now(), text, type: 'text', createdAt: new Date().toISOString() });
    saveOfficialMessages(msgs);
    try {
        // trigger lightweight update event for other tabs
        localStorage.setItem('official_update', String(Date.now()));
        setTimeout(() => localStorage.removeItem('official_update'), 100);
    } catch(e){}
}

function saveConversations(convs){
    localStorage.setItem('conversations', JSON.stringify(convs));
}

// Ensure a conversation between two users (optionally scoped to adId)
function getOrCreateConversation(userAId, userBId, adId){
    let convs = getConversations();
    let conv = convs.find(c => ((c.userAId===userAId && c.userBId===userBId) || (c.userAId===userBId && c.userBId===userAId)) && c.adId === adId);
    if (!conv){
        conv = {
            id: 'conv_' + Date.now(),
            userAId,
            userBId,
            adId: adId || null,
            createdAt: new Date().toISOString(),
            messages: []
        };
        convs.unshift(conv);
        saveConversations(convs);
    }
    return conv;
}

function renderConversations(){
    const list = document.getElementById('conversationsList');
    if (!list) return;
    const current = getCurrentUser();
    const convs = getConversations().filter(c => c.userAId===current.id || c.userBId===current.id);
    // Prepare official chat item (visible to all)
    const officialMsgs = getOfficialMessages();
    const officialLast = officialMsgs[officialMsgs.length-1];
    const officialItem = `
        <div class="conversation-item" onclick="openConversation('official')">
            <div class="conv-title">السوق بلس - الحساب الرسمي ${getVerificationBadgeImgHtml()}</div>
            <div class="conv-last">${officialLast ? (officialLast.text.length>24 ? officialLast.text.slice(0,24)+'…' : officialLast.text) : 'إعلانات وإشعارات رسمية'}</div>
        </div>
    `;
    if (convs.length===0){
        list.innerHTML = officialItem;
        return;
    }
    list.innerHTML = officialItem + convs.map(c => {
        const otherId = c.userAId===current.id ? c.userBId : c.userAId;
        const other = (getUsers().find(u=>u.id===otherId) || {name:'مستخدم'});
        const last = c.messages[c.messages.length-1];
        const lastText = last ? (last.text.length>24 ? last.text.slice(0,24)+'…' : last.text) : 'ابدأ المحادثة';
        return `<div class="conversation-item" onclick="openConversation('${c.id}')">
            <div class="conv-title">${other.name}${other.verified ? ' ' + getVerificationBadgeImgHtml() : ''}${c.adId ? ' • #' + c.adId : ''}</div>
            <div class="conv-last">${lastText}</div>
        </div>`;
    }).join('');
}

let currentConversationId = null;
function openConversation(convId){
    currentConversationId = convId;
    const current = getCurrentUser();
    const header = document.getElementById('conversationHeader');
    const thread = document.getElementById('messagesThread');
    // Official chat branch
    if (convId === 'official'){
        if (header) header.innerHTML = 'السوق بلس - الحساب الرسمي ' + getVerificationBadgeImgHtml();
    if (thread){
        const msgs = getOfficialMessages();
        thread.innerHTML = msgs.map(m => renderMessageBubble(m, null, true)).join('');
        thread.scrollTop = thread.scrollHeight;
    }
        updateSendFormStateForOfficial();
        return;
    }
    // Regular conversation
    const conv = getConversations().find(c=>c.id===convId);
    if (!conv) return;
    const otherId = conv.userAId===current.id ? conv.userBId : conv.userAId;
    const other = (getUsers().find(u=>u.id===otherId) || {name:'مستخدم'});
    if (header) header.innerHTML = `${other.name}${other.verified ? ' ' + getVerificationBadgeImgHtml() : ''}` + (conv.adId ? ` • محادثة إعلان ${conv.adId}` : '');
    if (thread){
        thread.innerHTML = conv.messages.map(m => renderMessageBubble(m, current.id)).join('');
        thread.scrollTop = thread.scrollHeight;
    }
    updateSendFormStateForOfficial();
}

function renderMessageBubble(message, currentUserId, forceThem){
    const isMe = forceThem ? false : (message.senderId && currentUserId && message.senderId === currentUserId);
    const sideClass = isMe ? 'me' : 'them';
    const timeStr = new Date(message.createdAt).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
    const ticks = isMe ? `<span class="ticks read">✓✓</span>` : '';
    // Build header with avatar + name (+ verified badge)
    let headerHtml = '';
    try {
        if (message.senderId){
            const user = (getUsers().find(u=>u.id===message.senderId) || null);
            if (user){
                let avatarSrc = user.avatar;
                if (!avatarSrc){
                    const initials = (user.name || 'U').trim()[0] || 'U';
                    avatarSrc = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><rect width='100%' height='100%' fill='%23222'/><text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle' font-size='28' fill='%23fff' font-family='Arial'>${initials}</text></svg>`;
                }
                const verifiedHtml = user.verified ? getVerificationBadgeImgHtml() : '';
                // RTL order: avatar (right), name (center), badge (left)
                headerHtml = `<div class="msg-header"><img class="msg-avatar" src="${avatarSrc}" alt="${user.name||'user'}"><span class="msg-name">${user.name||'مستخدم'}</span>${verifiedHtml}</div>`;
            }
        }
    } catch(e){}
    if (message.type === 'image'){
        return `<div class="message-row ${sideClass}"><div class="bubble">${headerHtml}<img src="${message.url}" alt="image" style="max-width:260px; border-radius:8px;"><span class="meta"><span class="time">${timeStr}</span>${ticks}</span></div></div>`;
    }
    if (message.type === 'video'){
        return `<div class="message-row ${sideClass}"><div class="bubble">${headerHtml}<video src="${message.url}" controls style="max-width:260px; border-radius:8px;"></video><span class="meta"><span class="time">${timeStr}</span>${ticks}</span></div></div>`;
    }
    if (message.type === 'file'){
        const name = message.name || 'ملف';
        return `<div class="message-row ${sideClass}"><div class="bubble">${headerHtml}<a href="${message.url}" download="${name}" target="_blank">${getIconHTML('file', '📄')} ${name}</a><span class="meta"><span class="time">${timeStr}</span>${ticks}</span></div></div>`;
    }
    if (message.type === 'audio'){
        return `<div class="message-row ${sideClass}"><div class="bubble">${headerHtml}<audio src="${message.url}" controls></audio><span class="meta"><span class="time">${timeStr}</span>${ticks}</span></div></div>`;
    }
    // default text
    const text = message.text || '';
    return `<div class="message-row ${sideClass}"><div class="bubble">${headerHtml}${text}<span class="meta"><span class="time">${timeStr}</span>${ticks}</span></div></div>`;
}

function sendMessage(event){
    event.preventDefault();
    const input = document.getElementById('messageInput');
    if (!input || !currentConversationId) return false;
    const text = input.value.trim();
    if (!text) return false;
    // Official chat sending allowed only for admin
    if (currentConversationId === 'official'){
        if (!isAdmin()) return false;
        addOfficialMessage(text);
        // Notify all users about the official message
        try {
            const users = getUsers();
            const preview = text.length > 60 ? text.slice(0, 60) + '…' : text;
            users.forEach(u => {
                if (!u || !u.id) return;
                pushNotification(u.id, 'رسالة جديدة من الحساب الرسمي: ' + preview, { type: 'official' });
            });
        } catch(e){}
        input.value = '';
        openConversation('official');
        try { playSendSound(); } catch(e){}
        return false;
    }
    const current = getCurrentUser();
    const convs = getConversations();
    const idx = convs.findIndex(c=>c.id===currentConversationId);
    if (idx===-1) return false;
    const msg = { id: 'msg_' + Date.now(), senderId: current.id, text, createdAt: new Date().toISOString() };
    convs[idx].messages.push(msg);
    saveConversations(convs);
    input.value = '';
    openConversation(currentConversationId);
    // push notification to the other user
    const otherId = convs[idx].userAId===current.id ? convs[idx].userBId : convs[idx].userAId;
    pushNotification(otherId, 'لديك رسالة جديدة', { type: 'conversation', targetId: convs[idx].id });
    // play send sound
    try { playSendSound(); } catch(e){}
    return false;
}

function updateSendFormStateForOfficial(){
    const input = document.getElementById('messageInput');
    const form = document.getElementById('sendMessageForm');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
    if (!input || !submitBtn) return;
    const isOfficial = currentConversationId === 'official';
    if (isOfficial && !isAdmin()){
        input.disabled = true;
        input.placeholder = 'القناة الرسمية لعرض رسائل الإدارة فقط';
        submitBtn.disabled = true;
    } else {
        input.disabled = false;
        input.placeholder = 'اكتب رسالتك...';
        submitBtn.disabled = false;
    }
}

// Lightweight send sound (embedded). Inspired by notification tones like the referenced video.
let __sendSound;
function getSendSound(){
    if (!__sendSound){
        // A very short click/beep WAV (base64)
        const src = 'data:audio/wav;base64,UklGRlQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABYAZGF0YQgAAAABAQH+/wA/Pz8/Pz8/Pz8/PwA=';
        __sendSound = new Audio(src);
        __sendSound.volume = 0.6;
    }
    return __sendSound;
}
function playSendSound(){
    const a = getSendSound();
    // restart from beginning for rapid sends
    try { a.currentTime = 0; } catch(e){}
    a.play && a.play().catch(()=>{});
}

// Start chat with ad owner from ad details
function startChatWithAdvertiser(adId){
    const viewer = getCurrentUser();
    if (!viewer){ alert('يجب تسجيل الدخول للبدء بالدردشة'); window.location.href = 'login.html'; return; }
    const ads = getAds();
    const ad = ads.find(a=>a.id===adId);
    if (!ad){ alert('الإعلان غير موجود'); return; }
    if (ad.userId === viewer.id){ alert('لا يمكنك مراسلة إعلانك'); return; }
    const conv = getOrCreateConversation(viewer.id, ad.userId, ad.id);
    openMessages();
    setTimeout(()=>{ openConversation(conv.id); }, 50);
}

// Attachments handling
function handleAttachmentInput(event, kind){
    const files = event.target.files;
    if (!files || files.length === 0) return;
    for (let i=0;i<files.length;i++){
        const file = files[i];
        const reader = new FileReader();
        reader.onload = function(e){
            const dataUrl = e.target.result;
            addAttachmentMessage(kind, dataUrl, file.name, file.type);
        };
        reader.readAsDataURL(file);
    }
    // reset input to allow reselecting the same file
    event.target.value = '';
}

function addAttachmentMessage(kind, dataUrl, fileName, mimeType){
    if (!currentConversationId) return;
    // Official channel: admin only
    if (currentConversationId === 'official'){
        if (!isAdmin()) return;
        const msgs = getOfficialMessages();
        msgs.push({ id: 'off_' + Date.now(), type: kind, url: dataUrl, name: fileName, mime: mimeType, createdAt: new Date().toISOString() });
        saveOfficialMessages(msgs);
        openConversation('official');
        try { playSendSound(); } catch(e){}
        return;
    }
    const current = getCurrentUser();
    const convs = getConversations();
    const idx = convs.findIndex(c=>c.id===currentConversationId);
    if (idx===-1) return;
    const msg = { id: 'msg_' + Date.now(), senderId: current.id, type: kind, url: dataUrl, name: fileName, mime: mimeType, createdAt: new Date().toISOString() };
    convs[idx].messages.push(msg);
    saveConversations(convs);
    openConversation(currentConversationId);
    const otherId = convs[idx].userAId===current.id ? convs[idx].userBId : convs[idx].userAId;
    try { pushNotification(otherId, 'لديك رسالة جديدة', { type: 'conversation', targetId: convs[idx].id }); } catch(e){}
    try { playSendSound(); } catch(e){}
}

// Voice recording (MediaRecorder)
let __recorder = null;
let __recChunks = [];
let __recording = false;
async function toggleVoiceRecording(){
    if (__recording){
        try { __recorder && __recorder.stop(); } catch(e){}
        return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
        alert('التسجيل الصوتي غير مدعوم على هذا المتصفح');
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        __recChunks = [];
        __recorder = new MediaRecorder(stream);
        __recorder.ondataavailable = (e)=>{ if (e.data && e.data.size>0) __recChunks.push(e.data); };
        __recorder.onstop = async ()=>{
            __recording = false;
            const blob = new Blob(__recChunks, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.onload = function(e){ addAttachmentMessage('audio', e.target.result, 'voice.webm', 'audio/webm'); };
            reader.readAsDataURL(blob);
            try { stream.getTracks().forEach(t=>t.stop()); } catch(e){}
            const btn = document.getElementById('voiceBtn'); if (btn) btn.textContent = '🎤';
        };
        __recorder.start();
        __recording = true;
        const btn = document.getElementById('voiceBtn'); if (btn) btn.textContent = '⏹️';
    } catch(err){
        alert('تعذّر بدء التسجيل الصوتي');
    }
}

// Initialize default admin user
function initializeAdmin() {
    const users = getUsers();
    const adminExists = users.find(u => u.email === 'vexo.ib@gmail.com');
    
    if (!adminExists) {
        const admin = {
            id: 'admin_' + Date.now(),
            name: 'المدير',
            email: 'vexo.ib@gmail.com',
            password: 'abuhamD@190',
            phone: '1234567890',
            role: 'admin',
            createdAt: new Date().toISOString()
        };
        users.push(admin);
        saveUsers(users);
    }
}

// Initialize default categories with subcategories
function initializeCategories() {
    const categories = getCategories();
    if (categories.length === 0) {
        const defaultCategories = [
            {
                id: 'cars',
                nameAr: 'سيارات',
                nameEn: 'cars',
                icon: '🚗',
                isMain: true,
                subcategories: [
                    { id: 'cars-sedan', nameAr: 'سيدان', nameEn: 'sedan' },
                    { id: 'cars-suv', nameAr: 'SUV', nameEn: 'suv' },
                    { id: 'cars-truck', nameAr: 'شاحنات', nameEn: 'truck' },
                    { id: 'cars-motorcycle', nameAr: 'دراجات نارية', nameEn: 'motorcycle' },
                    { id: 'cars-parts', nameAr: 'قطع غيار', nameEn: 'parts' }
                ]
            },
            {
                id: 'electronics',
                nameAr: 'إلكترونيات',
                nameEn: 'electronics',
                icon: '📱',
                isMain: true,
                subcategories: [
                    { id: 'electronics-mobile', nameAr: 'موبايلات', nameEn: 'mobile' },
                    { id: 'electronics-laptop', nameAr: 'لابتوب', nameEn: 'laptop' },
                    { id: 'electronics-tv', nameAr: 'تلفزيونات', nameEn: 'tv' },
                    { id: 'electronics-camera', nameAr: 'كاميرات', nameEn: 'camera' },
                    { id: 'electronics-accessories', nameAr: 'إكسسوارات', nameEn: 'accessories' }
                ]
            },
            {
                id: 'real-estate',
                nameAr: 'عقارات',
                nameEn: 'real-estate',
                icon: '🏠',
                isMain: true,
                subcategories: [
                    { id: 'real-estate-sell', nameAr: 'للبيع', nameEn: 'sell' },
                    { id: 'real-estate-rent', nameAr: 'للإيجار', nameEn: 'rent' },
                    { id: 'real-estate-commercial', nameAr: 'تجاري', nameEn: 'commercial' },
                    { id: 'real-estate-land', nameAr: 'أراضي', nameEn: 'land' }
                ]
            },
            {
                id: 'jobs',
                nameAr: 'وظائف',
                nameEn: 'jobs',
                icon: '💼',
                isMain: true,
                subcategories: [
                    { id: 'jobs-fulltime', nameAr: 'دوام كامل', nameEn: 'fulltime' },
                    { id: 'jobs-parttime', nameAr: 'دوام جزئي', nameEn: 'parttime' },
                    { id: 'jobs-remote', nameAr: 'عمل عن بُعد', nameEn: 'remote' },
                    { id: 'jobs-internship', nameAr: 'تدريب', nameEn: 'internship' }
                ]
            },
            {
                id: 'services',
                nameAr: 'خدمات',
                nameEn: 'services',
                icon: '🔧',
                isMain: true,
                subcategories: [
                    { id: 'services-maintenance', nameAr: 'صيانة', nameEn: 'maintenance' },
                    { id: 'services-cleaning', nameAr: 'تنظيف', nameEn: 'cleaning' },
                    { id: 'services-moving', nameAr: 'نقل وتركيب', nameEn: 'moving' },
                    { id: 'services-education', nameAr: 'تعليم ودروس', nameEn: 'education' }
                ]
            },
            {
                id: 'fashion',
                nameAr: 'أزياء',
                nameEn: 'fashion',
                icon: '👔',
                isMain: true,
                subcategories: [
                    { id: 'fashion-men', nameAr: 'رجالي', nameEn: 'men' },
                    { id: 'fashion-women', nameAr: 'نسائي', nameEn: 'women' },
                    { id: 'fashion-kids', nameAr: 'أطفال', nameEn: 'kids' },
                    { id: 'fashion-accessories', nameAr: 'إكسسوارات', nameEn: 'accessories' }
                ]
            },
            {
                id: 'pets',
                nameAr: 'حيوانات أليفة',
                nameEn: 'pets',
                icon: '🐕',
                isMain: true,
                subcategories: [
                    { id: 'pets-dogs', nameAr: 'كلاب', nameEn: 'dogs' },
                    { id: 'pets-cats', nameAr: 'قطط', nameEn: 'cats' },
                    { id: 'pets-birds', nameAr: 'طيور', nameEn: 'birds' },
                    { id: 'pets-accessories', nameAr: 'مستلزمات', nameEn: 'accessories' }
                ]
            },
            {
                id: 'furniture',
                nameAr: 'أثاث',
                nameEn: 'furniture',
                icon: '🛋️',
                isMain: true,
                subcategories: [
                    { id: 'furniture-sofa', nameAr: 'أرائك', nameEn: 'sofa' },
                    { id: 'furniture-bedroom', nameAr: 'غرف نوم', nameEn: 'bedroom' },
                    { id: 'furniture-kitchen', nameAr: 'مطابخ', nameEn: 'kitchen' },
                    { id: 'furniture-office', nameAr: 'مكتبية', nameEn: 'office' }
                ]
            }
        ];
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCategories));
    }
}

// Initialize default countries
function initializeCountries() {
    const countries = getCountries();
    if (!countries || countries.length === 0) {
        const defaultCountries = [
            { id: 'iq', nameAr: 'العراق', nameEn: 'Iraq', currency: 'د.ع', currencyCode: 'IQD', enabled: true },
            { id: 'sa', nameAr: 'السعودية', nameEn: 'Saudi Arabia', currency: 'ر.س', currencyCode: 'SAR', enabled: true },
            { id: 'ae', nameAr: 'الإمارات', nameEn: 'UAE', currency: 'د.إ', currencyCode: 'AED', enabled: true },
            { id: 'eg', nameAr: 'مصر', nameEn: 'Egypt', currency: 'ج.م', currencyCode: 'EGP', enabled: true },
            { id: 'jo', nameAr: 'الأردن', nameEn: 'Jordan', currency: 'د.أ', currencyCode: 'JOD', enabled: true },
            { id: 'kw', nameAr: 'الكويت', nameEn: 'Kuwait', currency: 'د.ك', currencyCode: 'KWD', enabled: true },
            { id: 'qa', nameAr: 'قطر', nameEn: 'Qatar', currency: 'ر.ق', currencyCode: 'QAR', enabled: true },
            { id: 'bh', nameAr: 'البحرين', nameEn: 'Bahrain', currency: 'د.ب', currencyCode: 'BHD', enabled: true },
            { id: 'om', nameAr: 'عمان', nameEn: 'Oman', currency: 'ر.ع', currencyCode: 'OMR', enabled: true },
            { id: 'lb', nameAr: 'لبنان', nameEn: 'Lebanon', currency: 'ل.ل', currencyCode: 'LBP', enabled: true }
        ];
        localStorage.setItem(STORAGE_KEYS.COUNTRIES, JSON.stringify(defaultCountries));
    }
}

// Initialize default payment methods
function initializePaymentMethods() {
    const methods = getPaymentMethods();
    if (!methods || methods.length === 0) {
        const defaultMethods = [
            { id: 'visa', nameAr: 'فيزا', nameEn: 'Visa', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'mastercard', nameAr: 'ماستركارد', nameEn: 'Mastercard', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'paypal', nameAr: 'باي بال', nameEn: 'PayPal', type: 'gateway', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'amex', nameAr: 'أمريكان إكسبريس', nameEn: 'American Express', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'discover', nameAr: 'ديسكفر', nameEn: 'Discover', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'mada', nameAr: 'مدى', nameEn: 'Mada', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'aman', nameAr: 'أمان', nameEn: 'Aman', type: 'card', enabled: true, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'stripe', nameAr: 'سترايب', nameEn: 'Stripe', type: 'gateway', enabled: false, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'moyasar', nameAr: 'موياسر', nameEn: 'Moyasar', type: 'gateway', enabled: false, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true },
            { id: 'tap', nameAr: 'تاب', nameEn: 'Tap Payments', type: 'gateway', enabled: false, icon: '', iconUrl: '', account: '', showInPromotion: true, showInVerification: true }
        ];
        localStorage.setItem(STORAGE_KEYS.PAYMENT_METHODS, JSON.stringify(defaultMethods));
    }
}

// Get payment icon URL (checks iconUrl first, then falls back to payment-icons.js, then default)
function getPaymentIconUrl(paymentMethod) {
    if (paymentMethod.iconUrl && paymentMethod.iconUrl.trim() !== '') {
        return paymentMethod.iconUrl;
    }
    // Use payment-icons.js if available
    if (typeof getPaymentIcon === 'function') {
        return getPaymentIcon(paymentMethod.id);
    }
    // Fallback to default icon
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCA0MCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTAgMEg0MFYyNEgwVjBaIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMCA2SDMwQzMyIDYgMzQgOCAzNCAxMFYxNEMzNCAxNiAzMiAxOCAzMCAxOEgxMEM4IDE4IDYgMTYgNiAxNFYxMEM2IDggOCA2IDEwIDZaIiBmaWxsPSIjRkZGRkZGIi8+Cjwvc3ZnPg==';
}

// Render payment icon HTML
function renderPaymentIconHTML(paymentMethod, size = '24px') {
    const iconUrl = getPaymentIconUrl(paymentMethod);
    return `<img src="${iconUrl}" alt="${paymentMethod.nameAr}" style="width:${size}; height:${size}; vertical-align:middle; object-fit:contain; display:inline-block;" />`;
}

// Countries Management
function getCountries() {
    const countries = localStorage.getItem(STORAGE_KEYS.COUNTRIES);
    const parsed = countries ? JSON.parse(countries) : [];
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.COUNTRIES).then(data => {
            if ((!parsed || parsed.length === 0) && data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.COUNTRIES, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function saveCountries(countries) {
    try {
        localStorage.setItem(STORAGE_KEYS.COUNTRIES, JSON.stringify(countries));
    } catch(e) {
        // ignore quota errors
    }
    setStoredData(STORAGE_KEYS.COUNTRIES, countries).catch(() => {});
}

// Payment Methods Management
function getPaymentMethods() {
    const methods = localStorage.getItem(STORAGE_KEYS.PAYMENT_METHODS);
    const parsed = methods ? JSON.parse(methods) : [];
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.PAYMENT_METHODS).then(data => {
            if ((!parsed || parsed.length === 0) && data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.PAYMENT_METHODS, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function savePaymentMethods(methods) {
    try {
        localStorage.setItem(STORAGE_KEYS.PAYMENT_METHODS, JSON.stringify(methods));
    } catch(e) {
        // ignore quota errors
    }
    setStoredData(STORAGE_KEYS.PAYMENT_METHODS, methods).catch(() => {});
}

// Load countries for registration dropdown
function loadCountriesForRegistration() {
    const select = document.getElementById('regCountry');
    if (!select) return;
    
    const countries = getCountries().filter(c => c.enabled !== false);
    select.innerHTML = '<option value="">اختر الدولة</option>' + 
        countries.map(c => `<option value="${c.id}">${c.nameAr} (${c.currency})</option>`).join('');
}

// Get country by ID
function getCountryById(countryId) {
    const countries = getCountries();
    return countries.find(c => c.id === countryId) || null;
}

// Initialize on page load
if (typeof window !== 'undefined') {
    initializeAdmin();
    initializeCategories();
    initializeCountries();
    initializePaymentMethods();
    // Migrate existing users' emails to normalized lowercase once
    try { normalizeExistingUsersEmails(); } catch(e) {}
    // Apply language and ensure nav UI early
    setTimeout(() => { applyLanguage(); ensureNavEnhancements(); }, 0);
}

// User Management
function getUsers() {
    const users = localStorage.getItem(STORAGE_KEYS.USERS);
    const parsed = users ? JSON.parse(users) : [];
    // Also sync from IndexedDB in background
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.USERS).then(data => {
            // Do not overwrite if we already have users in localStorage
            if ((!parsed || parsed.length === 0) && data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function saveUsers(users) {
    try {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    } catch(e) {
        // ignore quota errors and rely on IndexedDB
    }
    // Also save to IndexedDB
    setStoredData(STORAGE_KEYS.USERS, users).catch(() => {});
}

function getCurrentUser() {
    const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    const parsed = user ? JSON.parse(user) : null;
    
    // If no user in localStorage, don't restore from IndexedDB (user logged out)
    if (!parsed) {
        return null;
    }
    
    // Also sync from IndexedDB in background (only if user exists in localStorage)
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.CURRENT_USER).then(data => {
            // Only restore if localStorage still has a user (not logged out)
            const currentLocalUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
            if (!currentLocalUser) {
                return; // User was logged out, don't restore
            }
            
            if (data) {
                // Preserve avatar from localStorage if it exists (to prevent losing avatar on sync)
                if (currentLocalUser) {
                    try {
                        const localParsed = JSON.parse(currentLocalUser);
                        if (localParsed && localParsed.avatar) {
                            data.avatar = localParsed.avatar; // Preserve avatar from localStorage
                        }
                    } catch(e) {}
                }
                // Merge with users array to ensure avatar is up to date
                const users = getUsers();
                const userFromArray = users.find(u => u.id === data.id);
                if (userFromArray && userFromArray.avatar) {
                    data.avatar = userFromArray.avatar; // Use avatar from users array if available
                }
                localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(data));
                // Ensure UI reflects restored user data (e.g., avatar) after async sync
                try { if (typeof ensureNavEnhancements === 'function') { ensureNavEnhancements(); } } catch(_) {}
            }
        }).catch(() => {});
    }
    // Also check users array to ensure avatar is up to date
    if (parsed && parsed.id) {
        const users = getUsers();
        const userFromArray = users.find(u => u.id === parsed.id);
        if (userFromArray && userFromArray.avatar && userFromArray.avatar !== parsed.avatar) {
            parsed.avatar = userFromArray.avatar; // Sync avatar from users array
            setCurrentUser(parsed); // Update localStorage
        }
    }
    return parsed;
}

function setCurrentUser(user) {
    if (user) {
        try {
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        } catch(e) {
            // ignore quota errors and rely on IndexedDB
        }
        // Also save to IndexedDB
        setStoredData(STORAGE_KEYS.CURRENT_USER, user).catch(() => {});
    } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        // Remove from IndexedDB
        if (dbInstance) {
            const transaction = dbInstance.transaction(['data'], 'readwrite');
            const store = transaction.objectStore('data');
            store.delete(STORAGE_KEYS.CURRENT_USER).catch(() => {});
        }
    }
}

// One-time migration to normalize stored user emails (lowercase, trimmed, no bidi controls)
function normalizeExistingUsersEmails(){
    const users = getUsers();
    if (!Array.isArray(users) || users.length === 0) return;
    let changed = false;
    const updated = users.map(function(u){
        if (!u || typeof u !== 'object') return u;
        const normalized = normalizeEmailAddress(u.email);
        if (normalized && u.email !== normalized) { changed = true; return Object.assign({}, u, { email: normalized }); }
        return u;
    });
    if (changed) { saveUsers(updated); }
}

function isLoggedIn() {
    return getCurrentUser() !== null;
}

function isAdmin() {
    const user = getCurrentUser();
    if (!user) return false;
    // Admin role has full access
    if (user.role === 'admin') return true;
    // Employees with any permission can access admin panel
    if (user.role === 'employee' && user.permissions) {
        // Check if employee has at least one permission
        const hasAnyPermission = Object.values(user.permissions).some(perm => perm === true);
        if (hasAnyPermission) return true;
    }
    return false;
}

// Check if current user has a specific permission
function hasPermission(permission) {
    const user = getCurrentUser();
    if (!user) return false;
    // Admin has all permissions
    if (user.role === 'admin') return true;
    // Check employee permissions
    if (user.role === 'employee' && user.permissions) {
        return user.permissions[permission] === true;
    }
    return false;
}

// Check if user is employee (not admin)
function isEmployee() {
    const user = getCurrentUser();
    return user && user.role === 'employee';
}

// Small helper to render the site-configured verification badge image inline
function getVerificationBadgeImgHtml(){
    try {
        const settings = getSettings();
        const defaultBadge = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M22 12l-2.122 2.829.283 3.535-3.464.707L14 22l-2.829-2.122L7.636 20.16l-.707-3.464L4 14l2.122-2.829-.283-3.535 3.464-.707L10 2l2.829 2.122 3.535-.283.707 3.464L20 10l-2.122 2.829z' fill='%2300c853'/><path d='M10.5 13.5l-2-2 1.414-1.414L10.5 10.672l3.586-3.586L15.5 8.5 10.5 13.5z' fill='%23ffffff'/></svg>";
        const badgeSrc = settings && settings.badgeUrl && settings.badgeUrl.trim() !== '' ? settings.badgeUrl : defaultBadge;
        return `<img class="verified-badge-inline" alt="موثّق" src="${badgeSrc}">`;
    } catch(e){
        return '';
    }
}

// =========================
// Wallet (Balance & Transactions)
// =========================
function getWalletBalance(userId){
    try {
        const users = getUsers();
        const u = users.find(x=>x.id===userId);
        return u && typeof u.walletBalance === 'number' ? u.walletBalance : 0;
    } catch(e){ return 0; }
}
function setWalletBalance(userId, newBalance){
    const users = getUsers();
    const idx = users.findIndex(x=>x.id===userId);
    if (idx===-1) return;
    users[idx].walletBalance = Math.max(0, Number(newBalance)||0);
    saveUsers(users);
    if (getCurrentUser() && getCurrentUser().id === userId) setCurrentUser(users[idx]);
}
function recordWalletTx(tx){
    const key = 'wallet_transactions';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.unshift({ id: 'wtx_'+Date.now(), createdAt: new Date().toISOString(), ...tx });
    localStorage.setItem(key, JSON.stringify(list));
}
function creditWallet(userId, amount, note){
    const amt = Number(amount)||0; if (amt<=0) return false;
    const bal = getWalletBalance(userId);
    setWalletBalance(userId, bal + amt);
    recordWalletTx({ userId, type:'credit', amount: amt, note: note||'' });
    try { pushNotification(userId, `تم شحن محفظتك بمبلغ ${amt.toLocaleString()} د.أ`); } catch(e){}
    return true;
}
function debitWallet(userId, amount, note){
    const amt = Number(amount)||0; if (amt<=0) return false;
    const bal = getWalletBalance(userId);
    if (bal < amt) return false;
    setWalletBalance(userId, bal - amt);
    recordWalletTx({ userId, type:'debit', amount: amt, note: note||'' });
    try { pushNotification(userId, `تم خصم ${amt.toLocaleString()} د.أ من محفظتك`); } catch(e){}
    return true;
}

// =========================
// Verification (KYC) Plans
// =========================
function getVerificationRequests(){
    try { return JSON.parse(localStorage.getItem('verification_requests') || '[]'); } catch(e){ return []; }
}
function saveVerificationRequests(list){
    localStorage.setItem('verification_requests', JSON.stringify(list || []));
}

// Get verification plans
function getVerificationPlans() {
    const plans = localStorage.getItem(STORAGE_KEYS.VERIFICATION_PLANS);
    if (plans) {
        try {
            return JSON.parse(plans);
        } catch(e) {
            return getDefaultVerificationPlans();
        }
    }
    // Initialize with defaults if not exists
    const defaultPlans = getDefaultVerificationPlans();
    saveVerificationPlans(defaultPlans);
    return defaultPlans;
}

// Save verification plans
function saveVerificationPlans(plans) {
    localStorage.setItem(STORAGE_KEYS.VERIFICATION_PLANS, JSON.stringify(plans));
    if (typeof setStoredData === 'function') {
        setStoredData(STORAGE_KEYS.VERIFICATION_PLANS, plans).catch(() => {});
    }
}

// Get default verification plans
function getDefaultVerificationPlans() {
    return [
        {
            id: 'basic',
            name: 'موثّق أساسي',
            price: 2.99,
            period: 'month',
            periodLabel: 'شهر',
            features: ['شارة توثيق على الاسم', 'أولوية بسيطة في الظهور', 'دعم أساسي عبر البريد'],
            enabled: true
        },
        {
            id: 'plus',
            name: 'موثّق بلس',
            price: 6.99,
            period: '3months',
            periodLabel: '3 أشهر',
            features: ['شارة توثيق', 'تحسين ترتيب الظهور', 'دعم أسرع'],
            enabled: true
        },
        {
            id: 'business',
            name: 'موثّق أعمال',
            price: 19.99,
            period: 'year',
            periodLabel: 'سنة',
            features: ['شارة توثيق', 'أفضلية عالية في الظهور', 'دعم مخصص'],
            enabled: true
        }
    ];
}

// Get promotion plans
function getPromotionPlans() {
    const plans = localStorage.getItem(STORAGE_KEYS.PROMOTION_PLANS);
    if (plans) {
        try {
            return JSON.parse(plans);
        } catch(e) {
            return getDefaultPromotionPlans();
        }
    }
    // Initialize with defaults if not exists
    const defaultPlans = getDefaultPromotionPlans();
    savePromotionPlans(defaultPlans);
    return defaultPlans;
}

// Save promotion plans
function savePromotionPlans(plans) {
    localStorage.setItem(STORAGE_KEYS.PROMOTION_PLANS, JSON.stringify(plans));
    if (typeof setStoredData === 'function') {
        setStoredData(STORAGE_KEYS.PROMOTION_PLANS, plans).catch(() => {});
    }
}

// Get default promotion plans
function getDefaultPromotionPlans() {
    return [
        {
            id: 'bronze',
            name: 'برونزي',
            days: 3,
            price: 5,
            features: ['ظهور أعلى النتائج', 'شارة "مُروّج"'],
            enabled: true
        },
        {
            id: 'silver',
            name: 'فضّي',
            days: 7,
            price: 10,
            features: ['أولوية أعلى', 'شارة وحركة مميزة'],
            enabled: true
        },
        {
            id: 'gold',
            name: 'ذهبي',
            days: 15,
            price: 18,
            features: ['أعلى أولوية', 'تمييز لافت بالحركة'],
            enabled: true
        }
    ];
}
function openVerificationPlans(){
    const current = getCurrentUser();
    if (!current){ alert('يجب تسجيل الدخول أولاً'); window.location.href = 'login.html'; return; }
    // If already verified or pending
    if (current.verified){ alert('حسابك موثّق بالفعل'); return; }
    if (current.verificationPending){ alert('لديك طلب توثيق قيد المراجعة'); return; }
    
    // Get enabled payment methods for verification
    const paymentMethods = getPaymentMethods().filter(m => 
        m.enabled && m.showInVerification !== false
    );
    
    // Get verification plans from storage
    const plans = getVerificationPlans().filter(p => p.enabled !== false);
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'verificationPlansModal';
    
    // Build payment methods HTML
    let paymentMethodsHtml = '';
    if (paymentMethods.length > 0) {
        paymentMethodsHtml = `
            <div style="margin-top:12px; background:#f7f9fa; border:1px solid #eaeaea; padding:10px 12px; border-radius:10px;">
                <div><strong>طرق الدفع المتاحة:</strong></div>
                ${paymentMethods.map(m => `
                    <div style="margin-top:8px; padding:8px; background:#fff; border-radius:6px;">
                        <div><strong>${m.icon || ''} ${m.nameAr}</strong></div>
                        ${m.account ? `<div>${m.account}</div>` : ''}
                    </div>
                `).join('')}
                <small style="display:block; margin-top:8px;">اختر خطة ثم اضغط "طلب هذه الخطة" لاختيار طريقة الدفع.</small>
            </div>
        `;
    }
    
    // Build plans HTML from stored plans
    const plansHtml = plans.map(plan => `
        <div class="plan-card" style="border:1px solid #eaeaea; border-radius:12px; padding:14px; background:#fff;">
            <h4 style="margin:0 0 6px;">${plan.name}</h4>
            <div style="color:#00a79d; font-weight:700;">${plan.price} د.أ / ${plan.periodLabel}</div>
            <ul style="margin:10px 0 12px; padding-inline-start:18px; color:#475569;">
                ${plan.features.map(f => `<li>${f}</li>`).join('')}
            </ul>
            <button class="btn-primary" onclick="startVerificationPayment('${plan.id}','${plan.price}')">طلب هذه الخطة</button>
        </div>
    `).join('');
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width:800px;">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            <h3>خطط توثيق المستخدم</h3>
            <div class="plans-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:12px;">
                ${plansHtml}
            </div>
            ${paymentMethodsHtml}
        </div>
    `;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal);
    modal.style.display = 'block';
}
function startVerificationPayment(planKey, amount){
    // Get plan from storage
    const plans = getVerificationPlans();
    const plan = plans.find(p => p.id === planKey);
    const planTitle = plan ? plan.name : (planKey==='basic' ? 'موثّق أساسي' : planKey==='plus' ? 'موثّق بلس' : 'موثّق أعمال');
    
    // Get enabled payment methods for verification
    const paymentMethods = getPaymentMethods().filter(m => 
        m.enabled && m.showInVerification !== false
    );
    
    // Default wallet number (fallback)
    const defaultWalletNumber = '00962780471734';
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'verificationPaymentModal';
    
    // Build payment methods selection
    let paymentMethodsSelect = '';
    if (paymentMethods.length > 0) {
        paymentMethodsSelect = `
            <div class="form-group">
                <label>طريقة الدفع</label>
                <select id="verificationPaymentMethod" required onchange="updateVerificationPaymentInfo()">
                    <option value="">اختر طريقة الدفع</option>
                    ${paymentMethods.map(m => {
                        const iconHtml = renderPaymentIconHTML(m, '20px');
                        return `<option value="${m.id}" data-account="${m.account || ''}" data-type="${m.type || 'card'}" data-has-api="${m.publicKey ? 'true' : 'false'}">${iconHtml} ${m.nameAr}</option>`;
                    }).join('')}
                </select>
            </div>
            <div id="verificationPaymentInfo" style="display:none; margin-top:10px; padding:10px; background:#f5f5f5; border-radius:8px;">
                <strong>معلومات الدفع:</strong>
                <div id="verificationPaymentAccount"></div>
            </div>
        `;
    }
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width:620px;">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            <h3>تأكيد الدفع - ${planTitle}</h3>
            <p style="margin:0 0 12px 0; color:#374151; font-size:18px; font-weight:bold;">
                المبلغ: <strong style="color:#ff6b35;">${amount} د.أ</strong>
            </p>
            ${paymentMethodsSelect}
            <div id="verificationCardForm" style="display:none; margin-top:15px;"></div>
            <div id="verificationPaymentInfo" style="display:none; margin-top:10px; padding:10px; background:#f5f5f5; border-radius:8px;">
                <strong>معلومات الدفع:</strong>
                <div id="verificationPaymentAccount"></div>
            </div>
            <div class="form-group" id="manualPaymentRef" style="display:none;">
                <label>مرجع التحويل (اختياري)</label>
                <input type="text" id="paymentRefInput" placeholder="آخر 4 أرقام أو ملاحظة">
            </div>
            <div id="gatewayPaymentNote" style="display:none; padding:10px; background:#e3f2fd; border-radius:8px; color:#1976d2; margin-top:10px;">
                <small>💳 سيتم معالجة الدفع فوراً عبر بوابة الدفع الإلكترونية</small>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:15px;">
                <button class="btn-primary" id="verificationPayButton" onclick="processVerificationPayment('${planKey}','${planTitle}', '${amount}')">ادفع الآن</button>
                <button class="btn-secondary" onclick="payVerificationFromWallet('${planKey}','${planTitle}','${amount}')">ادفع من المحفظة</button>
                <button class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
            </div>
        </div>
    `;
    modal.onclick = function(e){ if(e.target===modal) modal.remove(); };
    document.body.appendChild(modal);
    modal.style.display = 'block';
}

// Update verification payment info when method is selected
function updateVerificationPaymentInfo() {
    const select = document.getElementById('verificationPaymentMethod');
    if (!select) return;
    
    const paymentMethodId = select.value;
    if (!paymentMethodId) {
        const infoDiv = document.getElementById('verificationPaymentInfo');
        const cardFormDiv = document.getElementById('verificationCardForm');
        if (infoDiv) infoDiv.style.display = 'none';
        if (cardFormDiv) cardFormDiv.style.display = 'none';
        return;
    }
    
    const paymentMethod = getPaymentMethods().find(m => m.id === paymentMethodId);
    if (!paymentMethod) return;
    
    const infoDiv = document.getElementById('verificationPaymentInfo');
    const accountDiv = document.getElementById('verificationPaymentAccount');
    const cardFormDiv = document.getElementById('verificationCardForm');
    
    // Check if this is a card payment method (card type, gateway type, or has publicKey)
    // Card types include: visa, mastercard, amex, etc.
    const isCardPayment = (paymentMethod.type === 'card') || 
                          (paymentMethod.type === 'gateway') || 
                          (paymentMethod.publicKey && paymentMethod.publicKey.trim() !== '') ||
                          (paymentMethodId === 'visa' || paymentMethodId === 'mastercard');
    
    // If card payment method, show card form
    if (isCardPayment) {
        if (cardFormDiv) {
            cardFormDiv.style.display = 'block';
            cardFormDiv.innerHTML = `
                <div style="background:#fff; padding:20px; border-radius:8px; border:2px solid #e5e7eb; margin-top:15px;">
                    <h4 style="margin:0 0 15px 0; color:#374151; font-size:1.1rem;">💳 معلومات البطاقة الائتمانية</h4>
                    <div class="form-group">
                        <label style="font-weight:600; margin-bottom:8px; display:block;">رقم البطاقة</label>
                        <div style="position:relative;">
                            <input type="text" id="cardNumber" placeholder="1234 5678 9012 3456" maxlength="19" 
                                   oninput="formatCardNumber(this)" required
                                   style="width:100%; padding:12px; padding-right:120px; border:1px solid #ddd; border-radius:6px; font-size:16px; direction:ltr; text-align:left;">
                            <div class="card-type-display" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); display:none; align-items:center; font-size:14px; background:#fff; padding:4px 10px; border-radius:6px; border:2px solid #e5e7eb; box-shadow:0 2px 4px rgba(0,0,0,0.1); direction:rtl;">
                            </div>
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:12px;">
                        <div class="form-group">
                            <label style="font-weight:600; margin-bottom:8px; display:block;">تاريخ الانتهاء</label>
                            <input type="text" id="cardExpiry" placeholder="MM/YY" maxlength="5" 
                                   oninput="formatExpiry(this)" required
                                   style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                        </div>
                        <div class="form-group">
                            <label style="font-weight:600; margin-bottom:8px; display:block;">CVV</label>
                            <input type="password" id="cardCVV" placeholder="123" maxlength="4" required
                                   style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                        </div>
                    </div>
                    <div class="form-group" style="margin-top:12px;">
                        <label style="font-weight:600; margin-bottom:8px; display:block;">اسم حامل البطاقة</label>
                        <input type="text" id="cardName" placeholder="اسم حامل البطاقة كما هو مكتوب على البطاقة" required
                               style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                    </div>
                    <div style="margin-top:12px; padding:10px; background:#f0f9ff; border-radius:6px; border-right:3px solid #0066cc;">
                        <small style="color:#0066cc;">🔒 معلوماتك محمية ومشفرة. لن يتم حفظ بيانات البطاقة.</small>
                    </div>
                </div>
            `;
        }
        if (infoDiv) infoDiv.style.display = 'none';
        // Hide manual payment ref field for gateway
        const manualRefDiv = document.getElementById('manualPaymentRef');
        if (manualRefDiv) manualRefDiv.style.display = 'none';
        // Show gateway payment note
        const gatewayNote = document.getElementById('gatewayPaymentNote');
        if (gatewayNote) {
            gatewayNote.style.display = 'block';
            gatewayNote.innerHTML = '<small>💳 سيتم معالجة الدفع فوراً عبر بوابة الدفع الإلكترونية. بعد إتمام الدفع بنجاح، سيتم تفعيل التوثيق تلقائياً.</small>';
        }
    } else {
        // Show account info for manual payment methods
        const account = paymentMethod.account || '';
        if (account && infoDiv && accountDiv) {
            accountDiv.innerHTML = `<div style="font-size:1.1rem; font-weight:600; color:#333; margin-top:5px;">${account}</div>`;
            infoDiv.style.display = 'block';
        } else if (infoDiv) {
            infoDiv.style.display = 'none';
        }
        if (cardFormDiv) cardFormDiv.style.display = 'none';
        // Show manual payment ref field for manual methods
        const manualRefDiv = document.getElementById('manualPaymentRef');
        if (manualRefDiv) manualRefDiv.style.display = 'block';
        // Hide gateway payment note
        const gatewayNote = document.getElementById('gatewayPaymentNote');
        if (gatewayNote) gatewayNote.style.display = 'none';
    }
}

// Detect card type based on card number
function detectCardType(cardNumber) {
    // Remove spaces
    const cleaned = cardNumber.replace(/\s/g, '');
    
    if (!cleaned || cleaned.length < 4) {
        return null;
    }
    
    // Visa: starts with 4, 13 or 16 digits
    if (/^4/.test(cleaned)) {
        return { type: 'visa', name: 'Visa', nameAr: 'فيزا', icon: '💳', color: '#1A1F71' };
    }
    
    // Mastercard: starts with 51-55 or 2221-2720, 16 digits
    if (/^5[1-5]/.test(cleaned) || /^2[2-7][2-7][0-9]/.test(cleaned)) {
        return { type: 'mastercard', name: 'Mastercard', nameAr: 'ماستركارد', icon: '💳', color: '#EB001B' };
    }
    
    // American Express: starts with 34 or 37
    if (/^3[47]/.test(cleaned)) {
        return { type: 'amex', name: 'American Express', nameAr: 'أمريكان إكسبريس', icon: '💳', color: '#006FCF' };
    }
    
    // Discover: starts with 6011, 65, or 644-649
    if (/^6011/.test(cleaned) || /^65/.test(cleaned) || /^64[4-9]/.test(cleaned)) {
        return { type: 'discover', name: 'Discover', nameAr: 'ديسكفر', icon: '💳', color: '#FF6000' };
    }
    
    return null;
}

// Format card number with spaces and detect card type
function formatCardNumber(input) {
    let value = input.value.replace(/\s/g, '');
    let formatted = value.match(/.{1,4}/g)?.join(' ') || value;
    input.value = formatted;
    
    // Detect and display card type
    const cardTypeInfo = detectCardType(value);
    const cardTypeDisplay = input.closest('.form-group')?.querySelector('.card-type-display') || 
                            input.parentElement?.querySelector('.card-type-display');
    
    if (cardTypeDisplay) {
        if (cardTypeInfo && value.length >= 4) {
            cardTypeDisplay.style.display = 'flex';
            cardTypeDisplay.style.borderColor = cardTypeInfo.color || '#2563eb';
            cardTypeDisplay.innerHTML = `
                <span style="margin-left:6px; font-size:18px;">${cardTypeInfo.icon}</span>
                <span style="font-weight:600; color:${cardTypeInfo.color || '#2563eb'}; font-size:14px;">${cardTypeInfo.nameAr}</span>
            `;
        } else if (value.length === 0) {
            cardTypeDisplay.style.display = 'none';
        } else if (value.length > 0 && value.length < 4) {
            cardTypeDisplay.style.display = 'none';
        }
    }
}

// Format expiry date
function formatExpiry(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length >= 2) {
        value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    input.value = value;
}
function payVerificationFromWallet(planKey, planTitle, amount){
    const current = getCurrentUser();
    if (!current){ alert('يجب تسجيل الدخول'); return; }
    const amt = parseFloat(amount);
    if (!amt || amt<=0){ alert('قيمة غير صالحة'); return; }
    const ok = debitWallet(current.id, amt, `Verification ${planKey}`);
    if (!ok){ alert('رصيد المحفظة غير كافٍ. يرجى شحن الرصيد.'); return; }
    // approve instantly
    const list = getVerificationRequests();
    const nowIso = new Date().toISOString();
    const req = {
        id: 'vreq_'+Date.now(),
        userId: current.id,
        userName: current.name,
        userPhone: current.phone || '',
        planKey,
        planTitle,
        amount,
        walletNumber: '',
        paymentRef: 'WALLET',
        paidByWallet: true,
        status: 'approved',
        createdAt: nowIso,
        approvedAt: nowIso
    };
    list.unshift(req);
    saveVerificationRequests(list);
    // update user verified + expiry
    try {
        const users = getUsers();
        const idx = users.findIndex(u=>u.id===current.id);
        if (idx!==-1){
            const days = planKey==='basic' ? 30 : planKey==='plus' ? 90 : 365;
            users[idx].verified = true;
            users[idx].verificationPending = false;
            users[idx].verificationExpiresAt = new Date(Date.now()+days*24*60*60*1000).toISOString();
            saveUsers(users);
            setCurrentUser(users[idx]);
        }
    } catch(e){}
    // notify user
    try { pushNotification(current.id, 'تم توثيق حسابك تلقائياً ✔️'); } catch(e){}
    document.querySelectorAll('.modal').forEach(m=>m.remove());
    alert('تم الدفع من المحفظة وتوثيق الحساب فوراً');
    try { if (typeof loadUserInfo === 'function') loadUserInfo(); } catch(e){}
}
// Process verification payment (gateway or manual)
function processVerificationPayment(planKey, planTitle, amount) {
    const current = getCurrentUser();
    if (!current) { alert('يجب تسجيل الدخول'); return; }
    
    const paymentMethodSelect = document.getElementById('verificationPaymentMethod');
    const paymentMethodId = paymentMethodSelect ? paymentMethodSelect.value : '';
    
    if (!paymentMethodId) {
        alert('يرجى اختيار طريقة الدفع');
        return;
    }
    
    const paymentMethod = getPaymentMethods().find(m => m.id === paymentMethodId);
    if (!paymentMethod) {
        alert('طريقة الدفع غير موجودة');
        return;
    }
    
    // Check if this is a card payment method (card type, gateway type, or has publicKey)
    const isCardPayment = (paymentMethod.type === 'card') || 
                          (paymentMethod.type === 'gateway') || 
                          (paymentMethod.publicKey && paymentMethod.publicKey.trim() !== '') ||
                          (paymentMethodId === 'visa' || paymentMethodId === 'mastercard');
    
    // If card payment method, process card payment
    if (isCardPayment) {
        processGatewayPayment(planKey, planTitle, amount, paymentMethod, 'verification');
    } else {
        // Manual payment method
        submitVerificationRequest(planKey, planTitle, amount);
    }
}

// Process gateway payment (Stripe, PayPal, Tap, etc.)
function processGatewayPayment(planKey, planTitle, amount, paymentMethod, paymentType, extraData = {}) {
    // Get card details (check both verification and promotion forms)
    const cardNumber = (document.getElementById('cardNumber')?.value || document.getElementById('promoCardNumber')?.value || '').replace(/\s/g, '');
    const cardExpiry = document.getElementById('cardExpiry')?.value || document.getElementById('promoCardExpiry')?.value || '';
    const cardCVV = document.getElementById('cardCVV')?.value || document.getElementById('promoCardCVV')?.value || '';
    const cardName = document.getElementById('cardName')?.value || document.getElementById('promoCardName')?.value || '';
    
    if (!cardNumber || !cardExpiry || !cardCVV || !cardName) {
        alert('يرجى إدخال جميع معلومات البطاقة');
        return;
    }
    
    // Validate card number (Luhn algorithm)
    if (!validateCardNumber(cardNumber)) {
        alert('رقم البطاقة غير صحيح');
        return;
    }
    
    // Detect card type
    const cardTypeInfo = detectCardType(cardNumber);
    if (cardTypeInfo) {
        // Check if card type matches payment method (if payment method is specific to card type)
        if (paymentMethod.id === 'visa' && cardTypeInfo.type !== 'visa') {
            alert(`⚠️ تحذير: نوع البطاقة المدخلة (${cardTypeInfo.nameAr}) لا يتطابق مع طريقة الدفع المختارة (فيزا).\n\nيرجى:\n- استخدام بطاقة فيزا\n- أو اختيار طريقة دفع أخرى`);
            return;
        }
        if (paymentMethod.id === 'mastercard' && cardTypeInfo.type !== 'mastercard') {
            alert(`⚠️ تحذير: نوع البطاقة المدخلة (${cardTypeInfo.nameAr}) لا يتطابق مع طريقة الدفع المختارة (ماستركارد).\n\nيرجى:\n- استخدام بطاقة ماستركارد\n- أو اختيار طريقة دفع أخرى`);
            return;
        }
    }
    
    // Parse expiry
    const [expMonth, expYear] = cardExpiry.split('/');
    if (!expMonth || !expYear) {
        alert('تاريخ الانتهاء غير صحيح');
        return;
    }
    
    // Show loading
    const payButton = document.getElementById('verificationPayButton') || document.getElementById('promoPayButton');
    if (payButton) {
        payButton.disabled = true;
        payButton.textContent = 'جاري المعالجة...';
    }
    
    // Process based on gateway type
    if (paymentMethod.id === 'stripe' || paymentMethod.id === 'tap' || paymentMethod.id === 'moyasar') {
        // For Stripe, Tap, Moyasar - use their SDK
        processStripeLikePayment(paymentMethod, {
            cardNumber,
            expMonth,
            expYear: '20' + expYear,
            cvv: cardCVV,
            name: cardName,
            amount: parseFloat(amount),
            planKey,
            planTitle,
            paymentType,
            ...extraData
        });
    } else if (paymentMethod.id === 'paypal') {
        // PayPal integration
        processPayPalPayment(paymentMethod, {
            cardNumber,
            expMonth,
            expYear: '20' + expYear,
            cvv: cardCVV,
            name: cardName,
            amount: parseFloat(amount),
            planKey,
            planTitle,
            paymentType,
            ...extraData
        });
    } else {
        // Generic gateway - simulate payment (in production, integrate with actual gateway)
        simulateGatewayPayment(paymentMethod, {
            cardNumber,
            expMonth,
            expYear,
            cvv: cardCVV,
            name: cardName,
            amount: parseFloat(amount),
            planKey,
            planTitle,
            paymentType,
            ...extraData
        });
    }
}

// Validate card number using Luhn algorithm
function validateCardNumber(cardNumber) {
    let sum = 0;
    let isEven = false;
    for (let i = cardNumber.length - 1; i >= 0; i--) {
        let digit = parseInt(cardNumber[i]);
        if (isEven) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
        isEven = !isEven;
    }
    return sum % 10 === 0;
}

// Process Stripe-like payment (Stripe, Tap, Moyasar)
function processStripeLikePayment(paymentMethod, paymentData) {
    // In production, integrate with actual gateway SDK
    // Example for Stripe:
    // const stripe = Stripe(paymentMethod.publicKey);
    // stripe.createToken(card).then(result => {
    //     if (result.error) { handle error }
    //     else { process payment with token }
    // });
    
    // For now, simulate payment
    simulateGatewayPayment(paymentMethod, paymentData);
}

// Process PayPal payment
function processPayPalPayment(paymentMethod, paymentData) {
    // In production, integrate with PayPal SDK
    // Example:
    // paypal.Buttons({
    //     createOrder: (data, actions) => {
    //         return actions.order.create({
    //             purchase_units: [{
    //                 amount: { value: paymentData.amount }
    //             }]
    //         });
    //     },
    //     onApprove: (data, actions) => {
    //         return actions.order.capture().then(details => {
    //             // Payment successful
    //             if (paymentData.paymentType === 'verification') {
    //                 approveVerificationInstantly(...);
    //             } else if (paymentData.paymentType === 'promotion') {
    //                 approvePromotionInstantly(...);
    //             }
    //         });
    //     }
    // }).render('#paypal-button-container');
    
    // For now, simulate payment
    simulateGatewayPayment(paymentMethod, paymentData);
}

// Check card balance (simulated - in production, this would be done via payment gateway API)
function checkCardBalance(cardNumber, amount) {
    // In production, this would make an API call to the payment gateway
    // For demo purposes, we simulate balance checking
    
    // Remove spaces from card number
    const cleanedCard = cardNumber.replace(/\s/g, '');
    
    // Simulate balance based on card number patterns
    // Cards ending in specific digits will have insufficient balance for demo
    const lastDigit = cleanedCard.slice(-1);
    
    // For demo: cards ending in 0, 1, or 2 have insufficient balance
    // In production, this would be an actual API call to check balance
    if (lastDigit === '0' || lastDigit === '1' || lastDigit === '2') {
        // Simulate insufficient balance
        return {
            hasBalance: false,
            balance: Math.random() * amount * 0.5, // Less than required amount
            message: 'رصيد البطاقة غير كافٍ لإتمام العملية'
        };
    }
    
    // Cards ending in other digits have sufficient balance
    return {
        hasBalance: true,
        balance: amount * (2 + Math.random() * 3), // More than required amount
        message: 'الرصيد كافٍ'
    };
}

// Simulate gateway payment (for demo - replace with actual gateway integration)
function simulateGatewayPayment(paymentMethod, paymentData) {
    // Show processing message
    const payButton = document.getElementById('verificationPayButton') || document.getElementById('promoPayButton');
    
    // Check card balance first
    const cardNumber = paymentData.cardNumber;
    const amount = parseFloat(paymentData.amount);
    
    if (!cardNumber || !amount) {
        alert('❌ خطأ: معلومات الدفع غير كاملة');
        if (payButton) {
            payButton.disabled = false;
            payButton.textContent = 'ادفع الآن';
        }
        return;
    }
    
    // Check balance
    const balanceCheck = checkCardBalance(cardNumber, amount);
    
    if (!balanceCheck.hasBalance) {
        // Insufficient balance - reject payment
        alert(`❌ فشل الدفع.\n\nالسبب: ${balanceCheck.message}\n\nالرصيد المتاح: ${balanceCheck.balance.toFixed(2)} د.أ\nالمبلغ المطلوب: ${amount.toFixed(2)} د.أ\n\nيرجى:\n- استخدام بطاقة أخرى\n- التأكد من وجود رصيد كافٍ\n- المحاولة مرة أخرى أو استخدام طريقة دفع أخرى`);
        
        // Re-enable button
        if (payButton) {
            payButton.disabled = false;
            payButton.textContent = 'ادفع الآن';
        }
        return;
    }
    
    // Simulate API call delay for payment processing
    setTimeout(() => {
        // In production, make actual API call to payment gateway
        // For now, simulate success after balance check passes
        
        // Additional validation: card expiry check
        const expYear = parseInt('20' + paymentData.expYear);
        const expMonth = parseInt(paymentData.expMonth);
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;
        
        if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
            // Card expired
            alert('❌ فشل الدفع.\n\nالسبب: البطاقة منتهية الصلاحية.\n\nيرجى:\n- التحقق من تاريخ الانتهاء\n- استخدام بطاقة صالحة\n- المحاولة مرة أخرى');
            
            if (payButton) {
                payButton.disabled = false;
                payButton.textContent = 'ادفع الآن';
            }
            return;
        }
        
        // Payment successful - approve immediately
        if (paymentData.paymentType === 'verification') {
            approveVerificationInstantly(paymentData.planKey, paymentData.planTitle, paymentData.amount, paymentMethod);
        } else if (paymentData.paymentType === 'promotion') {
            approvePromotionInstantly(paymentData.adId, paymentData.planKey || paymentData.plan, paymentData.days, paymentData.amount || paymentData.price, paymentMethod);
        }
    }, 2000);
}

// Approve verification instantly after payment
function approveVerificationInstantly(planKey, planTitle, amount, paymentMethod) {
    const current = getCurrentUser();
    if (!current) return;
    
    const list = getVerificationRequests();
    const nowIso = new Date().toISOString();
    const req = {
        id: 'vreq_' + Date.now(),
        userId: current.id,
        userName: current.name,
        userPhone: current.phone || '',
        planKey,
        planTitle,
        amount,
        paymentMethod: paymentMethod.id,
        paymentMethodName: paymentMethod.nameAr,
        paymentAccount: paymentMethod.account || '',
        paymentRef: 'GATEWAY_' + Date.now(),
        paidByGateway: true,
        status: 'approved',
        createdAt: nowIso,
        approvedAt: nowIso
    };
    list.unshift(req);
    saveVerificationRequests(list);
    
    // Update user verified + expiry
    try {
        const users = getUsers();
        const idx = users.findIndex(u => u.id === current.id);
        if (idx !== -1) {
            const days = planKey === 'basic' ? 30 : planKey === 'plus' ? 90 : 365;
            users[idx].verified = true;
            users[idx].verificationPending = false;
            users[idx].verificationExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
            saveUsers(users);
            setCurrentUser(users[idx]);
        }
    } catch (e) {}
    
    // Close all modals
    document.querySelectorAll('.modal').forEach(m => m.remove());
    
    // Show success message with details
    const successMsg = `✅ تم الدفع بنجاح!\n\nتم توثيق حسابك فوراً.\n\nالخطة: ${planTitle}\nالمبلغ: ${amount} د.أ\n\nسيتم تحديث صفحتك تلقائياً.`;
    alert(successMsg);
    
    // Notify user
    try { 
        pushNotification(current.id, `تم توثيق حسابك بنجاح! (${planTitle})`, { type: 'verification' }); 
    } catch (e) {}
    
    // Reload page to show verification badge
    try { 
        if (typeof loadUserInfo === 'function') loadUserInfo(); 
    } catch (e) {}
    
    setTimeout(() => {
        window.location.reload();
    }, 1500);
}

// Submit verification request for manual payment methods
function submitVerificationRequest(planKey, planTitle, amount) {
    const current = getCurrentUser();
    if (!current) { alert('يجب تسجيل الدخول'); return; }
    
    // Get payment method
    const paymentMethodSelect = document.getElementById('verificationPaymentMethod');
    const paymentMethodId = paymentMethodSelect ? paymentMethodSelect.value : '';
    
    if (!paymentMethodId) {
        alert('يرجى اختيار طريقة الدفع');
        return;
    }
    
    // Get payment method details
    const paymentMethod = getPaymentMethods().find(m => m.id === paymentMethodId);
    const paymentMethodName = paymentMethod ? paymentMethod.nameAr : '';
    const paymentAccount = paymentMethod ? paymentMethod.account : '';
    
    const ref = (document.getElementById('paymentRefInput') || {}).value || '';
    const list = getVerificationRequests();
    const req = {
        id: 'vreq_' + Date.now(),
        userId: current.id,
        userName: current.name,
        userPhone: current.phone || '',
        planKey,
        planTitle,
        amount,
        paymentMethod: paymentMethodId,
        paymentMethodName: paymentMethodName,
        paymentAccount: paymentAccount,
        walletNumber: paymentAccount || '',
        paymentRef: ref,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    list.unshift(req);
    saveVerificationRequests(list);
    // mark user pending
    try {
        const users = getUsers();
        const idx = users.findIndex(u => u.id === current.id);
        if (idx !== -1) { users[idx].verificationPending = true; saveUsers(users); setCurrentUser(users[idx]); }
    } catch (e) {}
    // notify admin
    try {
        const admin = (getUsers().find(u => u.role === 'admin'));
        if (admin) {
            pushNotification(admin.id, `طلب توثيق جديد من ${current.name} - ${planTitle}`, { type: 'verification', targetId: req.id });
        }
        pushNotification(current.id, 'تم استلام طلب التوثيق وهو قيد المراجعة', { type: 'verification', targetId: req.id });
    } catch (e) {}
    // WhatsApp confirmation to payment account if it's a phone number
    try {
        if (paymentAccount) {
            const normalizeWa = (n) => n.replace(/^00/, '').replace(/[^\d]/g, '');
            const waNum = normalizeWa(paymentAccount);
            if (waNum.length >= 10) {
                const msg = encodeURIComponent(`طلب توثيق: ${planTitle}\nالاسم: ${current.name}\nالهاتف: ${current.phone || ''}\nالمبلغ: ${amount} د.أ\nطريقة الدفع: ${paymentMethodName}\nمرجع: ${ref || '—'}`);
                window.open(`https://wa.me/${waNum}?text=${msg}`, '_blank');
            }
        }
    } catch (e) {}
    // close any open modals
    document.querySelectorAll('.modal').forEach(m => m.remove());
    alert('تم إرسال طلبك، سيتم مراجعته قريباً');
    try { if (typeof loadUserInfo === 'function') loadUserInfo(); } catch (e) {}
}

// Ads Management
function getAds() {
    const ads = localStorage.getItem(STORAGE_KEYS.ADS);
    const parsed = ads ? JSON.parse(ads) : [];
    // Also sync from IndexedDB in background
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.ADS).then(data => {
            if (data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.ADS, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function saveAds(ads) {
    localStorage.setItem(STORAGE_KEYS.ADS, JSON.stringify(ads));
    // Also save to IndexedDB
    setStoredData(STORAGE_KEYS.ADS, ads).catch(() => {});
}

// Promotions Storage
function getPromotions() {
    const promotions = localStorage.getItem(STORAGE_KEYS.PROMOTIONS);
    const parsed = promotions ? JSON.parse(promotions) : [];
    // Also sync from IndexedDB in background
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.PROMOTIONS).then(data => {
            if (data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function savePromotions(promotions) {
    localStorage.setItem(STORAGE_KEYS.PROMOTIONS, JSON.stringify(promotions));
    // Also save to IndexedDB
    setStoredData(STORAGE_KEYS.PROMOTIONS, promotions).catch(() => {});
}

function getCategories() {
    const categories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    const parsed = categories ? JSON.parse(categories) : [];
    // Also sync from IndexedDB in background
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.CATEGORIES).then(data => {
            if (data && Array.isArray(data) && data.length > 0) {
                localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

function saveCategories(categories) {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    // Also save to IndexedDB
    setStoredData(STORAGE_KEYS.CATEGORIES, categories).catch(() => {});
}

// Category name helper
function getCategoryName(categoryId) {
    const categories = getCategories();
    // Search in main categories
    let category = categories.find(c => c.id === categoryId || c.nameEn === categoryId);
    
    // If not found, search in subcategories
    if (!category) {
        for (const mainCat of categories) {
            if (mainCat.subcategories) {
                const subCat = mainCat.subcategories.find(sc => sc.id === categoryId || sc.nameEn === categoryId);
                if (subCat) {
                    return subCat.nameAr;
                }
            }
        }
    }
    
    return category ? category.nameAr : categoryId;
}

// Get category icon
function getCategoryIcon(categoryId) {
    const categories = getCategories();
    // Search in main categories first
    let category = categories.find(c => c.id === categoryId || c.nameEn === categoryId);
    
    // If found and has icon, return it
    if (category && category.icon) {
        return category.icon;
    }
    
    // If not found, search in subcategories (will inherit parent icon)
    if (!category) {
        for (const mainCat of categories) {
            if (mainCat.subcategories) {
                const subCat = mainCat.subcategories.find(sc => sc.id === categoryId || sc.nameEn === categoryId);
                if (subCat) {
                    // Return parent category icon
                    return mainCat.icon || '📦';
                }
            }
            // Also check if the categoryId matches main category (for backward compatibility)
            if (categoryId === mainCat.id) {
                return mainCat.icon || '📦';
            }
        }
    }
    
    // If still not found but has mainCategory property
    const ads = getAds();
    const ad = ads.find(a => a.category === categoryId);
    if (ad && ad.mainCategory) {
        const mainCat = categories.find(c => c.id === ad.mainCategory);
        if (mainCat && mainCat.icon) {
            return mainCat.icon;
        }
    }
    
    return '📦';
}

// Get main categories only
function getMainCategories() {
    const categories = getCategories();
    return categories.filter(c => c.isMain === true);
}

// Get subcategories for a main category
function getSubcategories(mainCategoryId) {
    const categories = getCategories();
    const mainCategory = categories.find(c => c.id === mainCategoryId || c.nameEn === mainCategoryId);
    return mainCategory && mainCategory.subcategories ? mainCategory.subcategories : [];
}

// Authentication Functions
// Device Tracking Functions
function generateDeviceId() {
    // Generate a unique device ID based on browser fingerprint
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Device fingerprint', 2, 2);
    
    const fingerprint = [
        navigator.userAgent,
        navigator.language,
        screen.width + 'x' + screen.height,
        new Date().getTimezoneOffset(),
        canvas.toDataURL()
    ].join('|');
    
    // Create a simple hash
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
        const char = fingerprint.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    
    return 'device_' + Math.abs(hash).toString(36);
}

function getDeviceName() {
    // Try to get device name from user agent
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac')) return 'Mac';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
    return 'Unknown Device';
}

function getIPAddress() {
    // Note: This is a client-side only solution
    // In a real application, you'd get IP from server
    return 'N/A';
}

function trackDeviceLogin(user) {
    if (!user || user.role !== 'employee') return; // Only track employees
    
    const deviceId = generateDeviceId();
    const deviceName = getDeviceName();
    const ipAddress = getIPAddress();
    const now = new Date().toISOString();
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    
    if (userIndex === -1) return;
    
    // Initialize devices array if not exists
    if (!users[userIndex].devices) {
        users[userIndex].devices = [];
    }
    
    // Check if device already exists
    let deviceIndex = users[userIndex].devices.findIndex(d => d.deviceId === deviceId);
    
    if (deviceIndex === -1) {
        // New device - add it
        const newDevice = {
            deviceId: deviceId,
            deviceName: deviceName,
            ipAddress: ipAddress,
            registeredAt: now,
            lastLogin: now,
            lastLogout: null,
            lastActivity: now,
            disabled: false
        };
        users[userIndex].devices.push(newDevice);
    } else {
        // Existing device - check if disabled
        if (users[userIndex].devices[deviceIndex].disabled) {
            // Device is disabled, don't allow login
            // Return false to indicate login should be blocked
            return false;
        }
        users[userIndex].devices[deviceIndex].lastLogin = now;
        users[userIndex].devices[deviceIndex].lastActivity = now;
    }
    
    // Update user's last login and activity
    users[userIndex].lastLogin = now;
    users[userIndex].lastActivity = now;
    
    saveUsers(users);
    
    // Update current user if it's the same user
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.id === user.id) {
        const updatedUser = users[userIndex];
        setCurrentUser(updatedUser);
    }
    
    return true; // Login allowed
}

function trackDeviceLogout(user) {
    if (!user || user.role !== 'employee') return; // Only track employees
    
    const deviceId = generateDeviceId();
    const now = new Date().toISOString();
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    
    if (userIndex === -1) return;
    
    if (users[userIndex].devices) {
        const deviceIndex = users[userIndex].devices.findIndex(d => d.deviceId === deviceId);
        if (deviceIndex !== -1) {
            users[userIndex].devices[deviceIndex].lastLogout = now;
            users[userIndex].devices[deviceIndex].lastActivity = now;
        }
    }
    
    // Update user's last logout
    users[userIndex].lastLogout = now;
    
    saveUsers(users);
}

function trackDeviceActivity(user) {
    if (!user || user.role !== 'employee') return; // Only track employees
    
    const deviceId = generateDeviceId();
    const now = new Date().toISOString();
    
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    
    if (userIndex === -1) return;
    
    if (users[userIndex].devices) {
        const deviceIndex = users[userIndex].devices.findIndex(d => d.deviceId === deviceId);
        if (deviceIndex !== -1) {
            users[userIndex].devices[deviceIndex].lastActivity = now;
        }
    }
    
    // Update user's last activity
    users[userIndex].lastActivity = now;
    
    saveUsers(users);
    
    // Update current user if it's the same user
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.id === user.id) {
        const updatedUser = users[userIndex];
        setCurrentUser(updatedUser);
    }
}

function handleLogin(event) {
    event.preventDefault();
    const emailInput = document.getElementById('email').value;
    const passwordInput = document.getElementById('password').value;
    const errorDiv = document.getElementById('loginError');
    
    const email = normalizeEmailAddress(emailInput);
    const password = normalizePasswordValue(passwordInput);
    
    const users = getUsers();
    const user = users.find(u => (normalizeEmailAddress(u.email) === email) && (normalizePasswordValue(u.password) === password));
    
    if (user) {
        // Check if user is suspended or disabled (for employees)
        if (isUserSuspended(user)) {
            errorDiv.textContent = 'تم تعطيل حسابك. يرجى التواصل مع الإدارة.';
            errorDiv.style.display = 'block';
            return;
        }
        
        // Check if employee is disabled
        if (user.role === 'employee' && user.enabled === false) {
            errorDiv.textContent = 'تم تعطيل حسابك. يرجى التواصل مع الإدارة.';
            errorDiv.style.display = 'block';
            return;
        }
        
        // Track device for employees
        if (user.role === 'employee') {
            const loginAllowed = trackDeviceLogin(user);
            if (loginAllowed === false) {
                errorDiv.textContent = 'تم تعطيل هذا الجهاز. يرجى التواصل مع الإدارة.';
                errorDiv.style.display = 'block';
                return;
            }
            // Get updated user after device tracking
            const updatedUsers = getUsers();
            const updatedUser = updatedUsers.find(u => u.id === user.id);
            if (updatedUser) {
                setCurrentUser(updatedUser);
            } else {
                setCurrentUser(user);
            }
        } else {
            setCurrentUser(user);
        }
        
        window.location.href = 'index.html';
    } else {
        errorDiv.textContent = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
        errorDiv.style.display = 'block';
    }
}

function handleRegister(event) {
    event.preventDefault();
    
    // Check if registration is allowed
    if (!isRegistrationAllowed()) {
        const errorDiv = document.getElementById('registerError');
        errorDiv.textContent = 'التسجيل غير متاح حالياً. يرجى المحاولة لاحقاً.';
        errorDiv.style.display = 'block';
        return;
    }
    
    const nameRaw = document.getElementById('regName').value;
    const emailRaw = document.getElementById('regEmail').value;
    const phoneRaw = document.getElementById('regPhone').value;
    const countryRaw = document.getElementById('regCountry').value;
    const passwordRaw = document.getElementById('regPassword').value;
    const passwordConfirmRaw = document.getElementById('regPasswordConfirm').value;
    const errorDiv = document.getElementById('registerError');
    const successDiv = document.getElementById('registerSuccess');
    
    const name = (nameRaw || '').trim();
    const email = normalizeEmailAddress(emailRaw);
    const phone = (phoneRaw || '').trim();
    const countryId = (countryRaw || '').trim();
    const password = normalizePasswordValue(passwordRaw);
    const passwordConfirm = normalizePasswordValue(passwordConfirmRaw);
    
    // Validate country
    if (!countryId) {
        errorDiv.textContent = 'يرجى اختيار الدولة';
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
        return;
    }
    
    // Get country details
    const country = getCountryById(countryId);
    if (!country) {
        errorDiv.textContent = 'الدولة المختارة غير صحيحة';
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
        return;
    }
    
    if (password !== passwordConfirm) {
        errorDiv.textContent = 'كلمات المرور غير متطابقة';
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
        return;
    }
    
    if (password.length < 6) {
        errorDiv.textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
        return;
    }
    
    const users = getUsers();
    const userExists = users.find(u => normalizeEmailAddress(u.email) === email);
    
    if (userExists) {
        errorDiv.textContent = 'هذا البريد الإلكتروني مستخدم بالفعل';
        errorDiv.style.display = 'block';
        successDiv.style.display = 'none';
        return;
    }
    
    const newUser = {
        id: 'user_' + Date.now(),
        name: name,
        email: email,
        phone: phone,
        password: password,
        country: countryId,
        countryName: country.nameAr,
        currency: country.currency,
        currencyCode: country.currencyCode,
        role: 'user',
        suspended: false,
        walletBalance: 0,
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    saveUsers(users);
    try { pushNotification(newUser.id, 'مرحباً بك! تم إنشاء حسابك بنجاح.'); } catch(e){}
    
    successDiv.textContent = 'تم إنشاء الحساب بنجاح! سيتم توجيهك إلى صفحة تسجيل الدخول...';
    successDiv.style.display = 'block';
    errorDiv.style.display = 'none';
    
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 2000);
}

async function logout(event) {
    // Prevent default action
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        // Track device logout for employees (non-blocking)
        const currentUser = getCurrentUser();
        if (currentUser && currentUser.role === 'employee' && typeof trackDeviceLogout === 'function') {
            try {
                trackDeviceLogout(currentUser);
            } catch(e) {
                console.error('Error tracking device logout:', e);
            }
        }
        
        // Get token before clearing (for API call)
        const token = localStorage.getItem('token');
        
        // Call API logout endpoint (non-blocking, fire and forget)
        // Use direct fetch with saved token to avoid reading from cleared localStorage
        if (token) {
            // Don't await - fire and forget, continue with logout immediately
            fetch(`${window.location.origin}/api/auth/logout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            }).catch(() => {
                // Ignore API errors - we're logging out locally anyway
            });
        }
        
        // Clear all authentication data immediately
        localStorage.removeItem('token');
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        localStorage.removeItem('classified_current_user');
        
        // Clear current user from storage function
        try {
            if (typeof setCurrentUser === 'function') {
                setCurrentUser(null);
            }
        } catch(e) {
            console.error('Error in setCurrentUser:', e);
        }
        
        // Clear from IndexedDB if available (non-blocking)
        if (typeof dbInstance !== 'undefined' && dbInstance) {
            try {
                const transaction = dbInstance.transaction(['data'], 'readwrite');
                const store = transaction.objectStore('data');
                store.delete(STORAGE_KEYS.CURRENT_USER).catch(() => {});
            } catch(e) {
                // Ignore IndexedDB errors
            }
        }
        
        // Redirect immediately to index.html
        // Use replace to prevent back button from going back to logged-in state
        window.location.replace('index.html');
        
    } catch(error) {
        console.error('Error in logout function:', error);
        // Fallback: clear data and redirect
        try {
            localStorage.removeItem('token');
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
            localStorage.removeItem('classified_current_user');
        } catch(e) {
            // Ignore errors
        }
        window.location.replace('index.html');
    }
    
    return false;
}

// Make logout available globally
if (typeof window !== 'undefined') {
    window.logout = logout;
}

async function checkAuthStatus() {
    // Check for token first (new API-based auth)
    const token = localStorage.getItem('token');
    let user = null;
    
    if (token) {
        // Try to get user from API
        try {
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': 'Bearer ' + token
                }
            });
            if (response.ok) {
                const data = await response.json();
                user = data.user;
                // Save user to localStorage
                if (user) {
                    localStorage.setItem('classified_current_user', JSON.stringify(user));
                }
            } else {
                // Token invalid, remove it
                localStorage.removeItem('token');
            }
        } catch (error) {
            console.error('Error checking auth:', error);
        }
    }
    
    // Fallback to old localStorage method
    if (!user) {
        user = getCurrentUser();
    }
    
    const loginLink = document.getElementById('loginLink');
    const logoutLink = document.getElementById('logoutLink');
    const postAdLink = document.getElementById('postAdLink');
    const adminLink = document.getElementById('adminLink');
    const userDashboardLink = document.getElementById('userDashboardLink');
    
    // Ensure logout button has event listener
    if (logoutLink) {
        // Remove onclick attribute to avoid conflicts
        logoutLink.removeAttribute('onclick');
        
        // Remove any existing listeners by cloning (but keep the element)
        const parent = logoutLink.parentNode;
        const newLogoutLink = logoutLink.cloneNode(true);
        parent.replaceChild(newLogoutLink, logoutLink);
        
        // Add event listener to the new element
        newLogoutLink.addEventListener('click', async function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof logout === 'function') {
                await logout(e);
            } else {
                // Fallback logout
                try {
                    localStorage.removeItem('token');
                    localStorage.removeItem('classified_current_user');
                } catch(err) {
                    console.error('Error removing user:', err);
                }
                window.location.href = 'index.html';
            }
            return false;
        });
    }
    
    // Get logout link again after potential replacement
    const finalLogoutLink = document.getElementById('logoutLink');
    
    if (user) {
        if (loginLink) loginLink.style.display = 'none';
        if (finalLogoutLink) finalLogoutLink.style.display = 'inline';
        if (userDashboardLink && user.role !== 'admin' && user.role !== 'employee') {
            userDashboardLink.style.display = 'inline';
        }
        if (adminLink && (user.role === 'admin' || (user.role === 'employee' && user.permissions && Object.values(user.permissions).some(perm => perm === true)))) {
            adminLink.style.display = 'inline';
            if (userDashboardLink) userDashboardLink.style.display = 'none';
        }
        ensureNavEnhancements();
        
        // Track activity for employees periodically
        if (user.role === 'employee' && typeof trackDeviceActivity === 'function') {
            // Track activity on page load
            trackDeviceActivity(user);
            
            // Track activity every 5 minutes
            if (!window.employeeActivityInterval) {
                window.employeeActivityInterval = setInterval(() => {
                    const currentUser = getCurrentUser();
                    if (currentUser && currentUser.role === 'employee') {
                        trackDeviceActivity(currentUser);
                    }
                }, 5 * 60 * 1000); // 5 minutes
            }
        }
    } else {
        if (loginLink) loginLink.style.display = 'inline';
        if (finalLogoutLink) finalLogoutLink.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
        if (userDashboardLink) userDashboardLink.style.display = 'none';
        
        // Clear activity tracking interval
        if (window.employeeActivityInterval) {
            clearInterval(window.employeeActivityInterval);
            window.employeeActivityInterval = null;
        }
    }
}

// Ad Functions
function loadCategoryOptions() {
    const mainCategorySelect = document.getElementById('adMainCategory');
    if (!mainCategorySelect) return;
    
    const mainCategories = getMainCategories();
    mainCategorySelect.innerHTML = '<option value="">اختر القسم الرئيسي</option>';
    
    mainCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = `${cat.icon || ''} ${cat.nameAr}`;
        mainCategorySelect.appendChild(option);
    });
}

function loadSubcategoryOptions() {
    const mainCategorySelect = document.getElementById('adMainCategory');
    const subcategorySelect = document.getElementById('adCategory');
    const subcategoryGroup = document.getElementById('subcategoryGroup');
    
    if (!mainCategorySelect || !subcategorySelect) return;
    
    const mainCategoryId = mainCategorySelect.value;
    
    if (!mainCategoryId) {
        subcategoryGroup.style.display = 'none';
        subcategorySelect.innerHTML = '<option value="">اختر القسم الفرعي</option>';
        return;
    }
    
    const subcategories = getSubcategories(mainCategoryId);
    
    if (subcategories.length === 0) {
        // If no subcategories, use main category
        subcategoryGroup.style.display = 'none';
        return;
    }
    
    subcategorySelect.innerHTML = '<option value="">اختر القسم الفرعي</option>';
    subcategories.forEach(subCat => {
        const option = document.createElement('option');
        option.value = subCat.id;
        option.textContent = subCat.nameAr;
        subcategorySelect.appendChild(option);
    });
    
    subcategoryGroup.style.display = 'block';
}

// Toggle job-specific fields (hide price, show CV instead of images)
function toggleJobFields() {
    const mainCategorySelect = document.getElementById('adMainCategory');
    const subcategorySelect = document.getElementById('adCategory');
    const priceGroup = document.getElementById('priceGroup');
    const imagesGroup = document.getElementById('imagesGroup');
    const cvGroup = document.getElementById('cvGroup');
    const adPrice = document.getElementById('adPrice');
    
    if (!mainCategorySelect || !priceGroup || !imagesGroup || !cvGroup) return;
    
    const mainCategoryId = mainCategorySelect.value;
    // Check if main category is jobs or if subcategory starts with 'jobs-'
    const subcategoryId = subcategorySelect ? subcategorySelect.value : '';
    const isJobsCategory = mainCategoryId === 'jobs' || subcategoryId.startsWith('jobs-');
    
    if (isJobsCategory) {
        // Hide price field for jobs
        priceGroup.style.display = 'none';
        adPrice.removeAttribute('required');
        adPrice.value = '';
        
        // Hide images, show CV
        imagesGroup.style.display = 'none';
        cvGroup.style.display = 'block';
        
        // Show promotion section for jobs
        const promotionGroup = document.getElementById('promotionGroup');
        if (promotionGroup) promotionGroup.style.display = 'block';
    } else {
        // Show price field for other categories
        priceGroup.style.display = 'block';
        adPrice.setAttribute('required', 'required');
        
        // Show images, hide CV
        imagesGroup.style.display = 'block';
        cvGroup.style.display = 'none';
        
        // Hide promotion section for non-jobs
        const promotionGroup = document.getElementById('promotionGroup');
        if (promotionGroup) promotionGroup.style.display = 'none';
        
        // Clear CV if any
        const cvInput = document.getElementById('adCV');
        if (cvInput) cvInput.value = '';
        const cvPreview = document.getElementById('cvPreview');
        if (cvPreview) cvPreview.innerHTML = '';
    }
}

// Select promotion plan in post-ad form
function selectPromotionPlan(element) {
    // Remove selected class from all plans
    document.querySelectorAll('.promotion-plan-mini').forEach(plan => {
        plan.classList.remove('selected');
        plan.style.background = '';
        plan.style.transform = '';
    });
    
    // Add selected class to clicked plan
    element.classList.add('selected');
    element.style.background = '#e7f3ff';
    element.style.transform = 'scale(1.05)';
    if (!element.style.border.includes('2px solid #0066cc')) {
        element.style.border = '2px solid #0066cc !important';
    }
    
    // Set hidden fields
    const plan = element.dataset.plan;
    const days = element.dataset.days;
    const price = element.dataset.price;
    
    document.getElementById('selectedPromotionPlan').value = plan;
    document.getElementById('selectedPromotionDays').value = days;
    document.getElementById('selectedPromotionPrice').value = price;
    
    // Show promotion info
    const planNames = {
        'bronze': 'برونزي',
        'silver': 'فضّي',
        'gold': 'ذهبي'
    };
    
    document.getElementById('selectedPlanName').textContent = planNames[plan] || plan;
    document.getElementById('selectedPlanDays').textContent = days + ' يوم';
    document.getElementById('selectedPlanPrice').textContent = price + ' د.ع';
    
    const promotionInfo = document.getElementById('promotionInfo');
    if (promotionInfo) promotionInfo.style.display = 'block';
    
    // Uncheck skip promotion checkbox
    const skipPromotion = document.getElementById('skipPromotion');
    if (skipPromotion) skipPromotion.checked = false;
}

// Toggle promotion info visibility
function togglePromotionInfo() {
    const skipPromotion = document.getElementById('skipPromotion');
    const promotionInfo = document.getElementById('promotionInfo');
    
    if (skipPromotion && skipPromotion.checked) {
        // Clear selection
        document.querySelectorAll('.promotion-plan-mini').forEach(plan => {
            plan.classList.remove('selected');
            plan.style.background = '';
            plan.style.transform = '';
            const originalBorder = plan.dataset.plan === 'silver' ? '2px solid #c0c0c0' : (plan.dataset.plan === 'gold' ? '2px solid #ffd700' : '');
            plan.style.border = originalBorder;
        });
        
        document.getElementById('selectedPromotionPlan').value = '';
        document.getElementById('selectedPromotionDays').value = '';
        document.getElementById('selectedPromotionPrice').value = '';
        
        if (promotionInfo) promotionInfo.style.display = 'none';
    } else {
        // If a plan is selected, show info
        const selectedPlan = document.getElementById('selectedPromotionPlan').value;
        if (selectedPlan && promotionInfo) {
            promotionInfo.style.display = 'block';
        }
    }
}

// Preview CV file
function previewCV(event) {
    const file = event.target.files[0];
    const cvPreview = document.getElementById('cvPreview');
    
    if (!cvPreview) return;
    
    if (!file) {
        cvPreview.innerHTML = '';
        return;
    }
    
    // Check file size (5MB max)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        alert('حجم الملف كبير جداً. الحد الأقصى 5MB');
        event.target.value = '';
        cvPreview.innerHTML = '';
        return;
    }
    
    // Check file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
        alert('نوع الملف غير مدعوم. يرجى اختيار ملف PDF أو Word');
        event.target.value = '';
        cvPreview.innerHTML = '';
        return;
    }
    
    // Show preview
    const fileName = file.name;
    const fileSize = (file.size / 1024).toFixed(2) + ' KB';
    const fileIcon = file.type === 'application/pdf' ? getIconHTML('file', '📄') : getIconHTML('document', '📝');
    
    cvPreview.innerHTML = `
        <div style="padding:10px; background:#f5f5f5; border-radius:8px; margin-top:8px; display:flex; align-items:center; gap:10px;">
            <span style="font-size:24px;">${fileIcon}</span>
            <div style="flex:1;">
                <div style="font-weight:bold;">${fileName}</div>
                <div style="font-size:12px; color:#666;">${fileSize}</div>
            </div>
            <button type="button" onclick="removeCV()" style="background:#ff4444; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">إزالة</button>
        </div>
    `;
}

// Remove CV
function removeCV() {
    const cvInput = document.getElementById('adCV');
    const cvPreview = document.getElementById('cvPreview');
    
    if (cvInput) cvInput.value = '';
    if (cvPreview) cvPreview.innerHTML = '';
}

async function handlePostAd(event) {
    event.preventDefault();
    const user = getCurrentUser();
    
    if (!user) {
        alert('يجب تسجيل الدخول أولاً');
        window.location.href = 'login.html';
        return;
    }
    
    // Check ad limit
    const limitCheck = checkUserAdLimit();
    if (!limitCheck.allowed) {
        if (limitCheck.requirePromotion) {
            if (!confirm(limitCheck.message + '\n\nهل تريد ترقية إعلانك الآن؟')) {
                return;
            }
            // Redirect to promotion or show promotion modal
            alert('يرجى ترقية إعلانك لإضافة إعلان جديد');
            return;
        } else {
            alert(limitCheck.message);
            return;
        }
    }
    
    const settings = getSettings();
    const requireApproval = settings.requireApproval !== false;
    
    // Get category - prefer subcategory, fallback to main category
    const mainCategory = document.getElementById('adMainCategory').value;
    const subcategory = document.getElementById('adCategory').value;
    const category = subcategory || mainCategory;
    const isJobsCategory = mainCategory === 'jobs' || (subcategory && subcategory.startsWith('jobs-'));
    
    // Handle images (apply watermark with site name) - only for non-jobs
    const images = [];
    if (!isJobsCategory) {
        const imageFiles = document.getElementById('adImages').files;
        if (imageFiles.length > 0) {
            const imagePromises = [];
            for (let i = 0; i < imageFiles.length; i++) {
                const file = imageFiles[i];
                if (file.type && file.type.startsWith('image/')) {
                    imagePromises.push(watermarkFileWithSiteName(file));
                }
            }
            const loadedImages = await Promise.all(imagePromises);
            loadedImages.forEach(img => { if (img) images.push(img); });
        }
    }
    
    // Handle CV file - only for jobs
    let cvFile = null;
    if (isJobsCategory) {
        const cvInput = document.getElementById('adCV');
        if (cvInput && cvInput.files && cvInput.files.length > 0) {
            const file = cvInput.files[0];
            // Convert file to base64 for storage
            cvFile = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve({
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: e.target.result // base64 data URL
                });
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }
    }
    
    // Get price - only for non-jobs
    const priceInput = document.getElementById('adPrice');
    const price = isJobsCategory ? null : (priceInput ? parseFloat(priceInput.value) : 0);
    
    const newAd = {
        id: 'ad_' + Date.now(),
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userPhone: document.getElementById('adPhone').value,
        title: document.getElementById('adTitle').value,
        category: category,
        mainCategory: mainCategory,
        price: price,
        location: document.getElementById('adLocation').value,
        description: document.getElementById('adDescription').value,
        images: images,
        cvFile: cvFile, // Add CV file for jobs
        status: requireApproval ? 'pending' : 'active',
        createdAt: new Date().toISOString()
    };
    
    // Handle promotion for jobs if selected
    if (isJobsCategory) {
        const skipPromotion = document.getElementById('skipPromotion');
        const selectedPlan = document.getElementById('selectedPromotionPlan');
        
        if (skipPromotion && !skipPromotion.checked && selectedPlan && selectedPlan.value) {
            const plan = selectedPlan.value;
            const days = parseInt(document.getElementById('selectedPromotionDays').value) || 3;
            const promoPrice = parseFloat(document.getElementById('selectedPromotionPrice').value) || 0;
            
            // Check if user wants to pay from wallet
            const userWalletBalance = getWalletBalance(user.id);
            if (userWalletBalance >= promoPrice) {
                // Pay from wallet and promote immediately
                debitWallet(user.id, promoPrice, `ترويج إعلان وظيفي - ${plan}`);
                
                const until = new Date();
                until.setDate(until.getDate() + days);
                newAd.promotedPlan = plan;
                newAd.promotedUntil = until.toISOString();
                
                // Record promotion
                const promotions = getPromotions();
                promotions.push({
                    id: 'promo_' + Date.now(),
                    adId: newAd.id,
                    plan: plan,
                    days: days,
                    price: promoPrice,
                    name: user.name,
                    phone: user.phone || '',
                    status: 'approved',
                    paidByWallet: true,
                    createdAt: new Date().toISOString(),
                    approvedAt: new Date().toISOString()
                });
                savePromotions(promotions);
                
                try {
                    pushNotification(user.id, `تم ترويج إعلانك الوظيفي (${plan}) لمدة ${days} يوم`, { type: 'ad', targetId: newAd.id });
                } catch(e) {}
            } else {
                // Create promotion request
                const promotions = getPromotions();
                promotions.push({
                    id: 'promo_' + Date.now(),
                    adId: newAd.id,
                    plan: plan,
                    days: days,
                    price: promoPrice,
                    name: user.name,
                    phone: user.phone || '',
                    status: 'pending',
                    createdAt: new Date().toISOString()
                });
                savePromotions(promotions);
            }
        }
    }
    
    const ads = getAds();
    ads.push(newAd);
    
    // Save ads and ensure it's saved
    try {
        saveAds(ads);
        // Verify save
        const savedAds = getAds();
        const savedAd = savedAds.find(a => a.id === newAd.id);
        if (!savedAd) {
            console.error('Failed to save ad, retrying...');
            // Retry save
            saveAds(ads);
        }
        
        // Notify about update
        localStorage.setItem('last_ads_update', Date.now().toString());
        localStorage.setItem('site_update_notification', JSON.stringify({
            type: 'ads',
            action: 'new',
            adId: newAd.id,
            timestamp: Date.now()
        }));
        
        // Remove notification after short delay
        setTimeout(() => {
            localStorage.removeItem('site_update_notification');
        }, 100);
    } catch (error) {
        console.error('Error saving ad:', error);
        alert('حدث خطأ أثناء حفظ الإعلان. يرجى المحاولة مرة أخرى.');
        return;
    }
    
    // Notify user about submission/approval state
    try {
        if (requireApproval) {
            pushNotification(user.id, 'تم استلام إعلانك وهو قيد المراجعة.', { type: 'ad', targetId: newAd.id });
        } else {
            pushNotification(user.id, 'تم نشر إعلانك بنجاح وهو ظاهر الآن للجميع.', { type: 'ad', targetId: newAd.id });
        }
    } catch(e){}
    
    // Notify admin if approval required
    if (requireApproval) {
        try {
            const admin = getUsers().find(u => u.role === 'admin');
            if (admin) {
                pushNotification(admin.id, `إعلان جديد قيد المراجعة من ${user.name}`, { type: 'ad', targetId: newAd.id });
            }
        } catch(e){}
    }
    
    const successDiv = document.getElementById('postAdSuccess');
    successDiv.textContent = 'تم إضافة الإعلان بنجاح! ' + (requireApproval ? 'سيتم مراجعته من قبل الإدارة.' : '');
    successDiv.style.display = 'block';
    
    // Refresh user dashboard and admin panel if open
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const channel = new BroadcastChannel('site_updates');
            channel.postMessage({ type: 'ads', action: 'new', adId: newAd.id });
        }
    } catch(e){}
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

function loadAds(filterCategory = 'all', searchTerm = '') {
    const ads = getAds();
    const now = Date.now();
    let filteredAds = ads.filter(ad => ad.status === 'active');
    
    if (filterCategory !== 'all') {
        filteredAds = filteredAds.filter(ad => ad.category === filterCategory);
    }
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredAds = filteredAds.filter(ad => 
            ad.title.toLowerCase().includes(term) ||
            ad.description.toLowerCase().includes(term) ||
            ad.location.toLowerCase().includes(term)
        );
    }
    
    // Sort promoted ads first (and valid window) - with priority by plan (Gold > Silver > Bronze)
    filteredAds.sort((a, b) => {
        const aPromoted = a.promotedUntil && new Date(a.promotedUntil).getTime() > now;
        const bPromoted = b.promotedUntil && new Date(b.promotedUntil).getTime() > now;
        
        if (aPromoted && bPromoted) {
            // Both promoted - sort by plan priority (gold > silver > bronze)
            const planPriority = { 'gold': 3, 'silver': 2, 'bronze': 1 };
            const aPriority = planPriority[a.promotedPlan] || 0;
            const bPriority = planPriority[b.promotedPlan] || 0;
            if (aPriority !== bPriority) return bPriority - aPriority;
            // Same plan - sort by creation date (newer first)
            return new Date(b.createdAt) - new Date(a.createdAt);
        } else if (aPromoted && !bPromoted) {
            return -1; // a comes first
        } else if (!aPromoted && bPromoted) {
            return 1; // b comes first
        } else {
            // Neither promoted - sort by newest first
            return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });

    const adsGrid = document.getElementById('adsGrid');
    if (!adsGrid) return;
    
    if (filteredAds.length === 0) {
        adsGrid.innerHTML = '<p style="text-align:center; grid-column:1/-1; padding:2rem;">لا توجد إعلانات متاحة</p>';
        return;
    }
    
    adsGrid.innerHTML = filteredAds.map(ad => {
        const imageHtml = ad.images && ad.images.length > 0 
            ? `<img src="${ad.images[0]}" alt="${ad.title}">`
            : `<div class="ad-image-placeholder">${getCategoryIcon(ad.category)}</div>`;

        const isPromoted = ad.promotedUntil && new Date(ad.promotedUntil).getTime() > now;
        const ribbon = isPromoted ? `<div class="promo-ribbon"><span>${getIconHTML('favorites', '⭐')} مُمَيَّز</span></div>` : '';
        const promoClass = isPromoted ? ' ad-card-promoted' : '';
        const settings = getSettings();
        const saved = isAdSaved(ad.id);
        const saveBtn = settings.enableSavedAds !== false ? `<button class="card-save-btn ${saved ? 'saved' : ''}" title="${saved ? 'محفوظ' : 'حفظ'}" onclick="toggleSaveAd(event,'${ad.id}')">${getIconHTML('saved', '💾')}</button>` : '';
        
        return `
            <div class="ad-card${promoClass}" onclick="viewAd('${ad.id}')">
                ${ribbon}
                ${saveBtn}
                <div class="ad-image">${imageHtml}</div>
                <div class="ad-content">
                    <div class="ad-title">${ad.title}</div>
                    ${ad.mainCategory === 'jobs' ? '' : `<div class="ad-price">${(ad.price || 0).toLocaleString()} دينار</div>`}
                    <div class="ad-location">📍 ${ad.location}</div>
                    <div class="ad-category">
                        <span class="category-icon">${getCategoryIcon(ad.category)}</span>
                        ${getCategoryName(ad.category)}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterByCategory(category, subcategory = null) {
    // Hide subcategory tabs if switching main category
    if (category === 'all' || (!subcategory && category !== currentMainCategory)) {
        document.getElementById('subCategoryTabs').style.display = 'none';
        currentMainCategory = category;
        currentSubcategory = null;
    }
    
    // Update active main tab
    document.querySelectorAll('.category-tabs .tab-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load and show subcategories if main category selected
    if (category !== 'all') {
        const subcategories = getSubcategories(category);
        if (subcategories.length > 0 && !subcategory) {
            loadSubcategoryTabs(category, subcategories);
        } else if (subcategory) {
            // Update subcategory active state
            document.querySelectorAll('.subcategory-tabs .sub-tab-btn').forEach(btn => btn.classList.remove('active'));
            if (event && event.target) {
                event.target.classList.add('active');
            }
            currentSubcategory = subcategory;
        }
    }
    
    loadAds(subcategory || category);
}

let currentMainCategory = 'all';
let currentSubcategory = null;

function loadMainCategoryTabs() {
    const mainCategories = getMainCategories();
    const tabsContainer = document.getElementById('mainCategoryTabs');
    
    if (!tabsContainer) return;
    
    let tabsHtml = `<button class="tab-btn active" onclick="filterByCategory('all')">
        <span class="tab-icon">🏠</span>
        <span class="tab-text">الكل</span>
    </button>`;
    
    mainCategories.forEach(cat => {
        const isImage = cat.icon && (cat.icon.startsWith('data:image') || cat.icon.startsWith('http'));
        const iconHtml = isImage ? `<img class="tab-icon-img" src="${cat.icon}" alt="${cat.nameAr}">` : `<span class=\"tab-icon\">${cat.icon || '📦'}</span>`;
        tabsHtml += `
            <button class="tab-btn" onclick="filterByCategory('${cat.id}')">
                ${iconHtml}
                <span class="tab-text">${cat.nameAr}</span>
            </button>
        `;
    });
    
    tabsContainer.innerHTML = tabsHtml;
}

function loadSubcategoryTabs(mainCategoryId, subcategories) {
    const subTabsContainer = document.getElementById('subCategoryTabs');
    
    if (!subTabsContainer) return;
    
    let subTabsHtml = `<button class="sub-tab-btn active" onclick="filterByCategory('${mainCategoryId}', '${mainCategoryId}')">
        <span>الكل</span>
    </button>`;
    
    subcategories.forEach(subCat => {
        subTabsHtml += `
            <button class="sub-tab-btn" onclick="filterByCategory('${mainCategoryId}', '${subCat.id}')">
                <span>${subCat.nameAr}</span>
            </button>
        `;
    });
    
    subTabsContainer.innerHTML = subTabsHtml;
    subTabsContainer.style.display = 'flex';
}

function searchAds() {
    const searchTerm = document.getElementById('searchInput').value;
    const category = document.getElementById('categoryFilter').value;
    loadAds(category, searchTerm);
}

function viewAd(adId) {
    // Track ad view
    if (typeof trackAdView === 'function') {
        trackAdView(adId);
    }
    // Track viewed ad for user
    if (typeof addViewedAd === 'function') {
        addViewedAd(adId);
    }
    window.location.href = `ad-details.html?id=${adId}`;
}

function loadAdDetails(adId) {
    // Track ad view when loading details page directly
    if (typeof trackAdView === 'function') {
        trackAdView(adId);
    }
    // Track viewed ad for user
    if (typeof addViewedAd === 'function') {
        addViewedAd(adId);
    }
    
    const ads = getAds();
    const ad = ads.find(a => a.id === adId);
    const content = document.getElementById('adDetailsContent');
    
    if (!ad) {
        content.innerHTML = '<div class="error-message">الإعلان غير موجود</div>';
        return;
    }
    
    // Get user info
    const users = getUsers();
    const user = users.find(u => u.id === ad.userId);
    
    const isJobsCategory = ad.mainCategory === 'jobs' || (ad.category && ad.category.startsWith('jobs-'));
    let imagesHtml = '';
    let cvHtml = '';
    
    if (isJobsCategory) {
        // Show CV for jobs
        if (ad.cvFile) {
            const cvIcon = ad.cvFile.type === 'application/pdf' ? getIconHTML('file', '📄') : getIconHTML('document', '📝');
            const fileSize = (ad.cvFile.size / 1024).toFixed(2) + ' KB';
            cvHtml = `
                <div class="cv-display" style="padding:20px; background:#f5f5f5; border-radius:8px; margin-bottom:20px;">
                    <h3 style="margin:0 0 15px 0;">السيرة الذاتية</h3>
                    <div style="display:flex; align-items:center; gap:15px; padding:15px; background:white; border-radius:8px; border:2px dashed #ddd;">
                        <span style="font-size:48px;">${cvIcon}</span>
                        <div style="flex:1;">
                            <div style="font-weight:bold; font-size:16px; margin-bottom:5px;">${ad.cvFile.name}</div>
                            <div style="font-size:12px; color:#666;">${fileSize}</div>
                        </div>
                        <a href="${ad.cvFile.data}" download="${ad.cvFile.name}" class="btn-primary" style="text-decoration:none; display:inline-block; padding:10px 20px;">تحميل السيرة الذاتية</a>
                    </div>
                </div>
            `;
        } else {
            cvHtml = `<div class="cv-placeholder" style="padding:20px; background:#f5f5f5; border-radius:8px; text-align:center; color:#999;"><span style="font-size:48px;">${getIconHTML('file', '📄')}</span><p>لا توجد سيرة ذاتية</p></div>`;
        }
    } else {
        // Show images for other categories
        if (ad.images && ad.images.length > 0) {
            imagesHtml = `
                <div class="ad-images-gallery">
                    ${ad.images.map((img, index) => `
                        <div class="gallery-item">
                            <img src="${img}" alt="صورة ${index + 1}" onclick="openImageModal('${img}')">
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            imagesHtml = '<div class="ad-image-placeholder"><span>📦</span></div>';
        }
    }
    
    const currentUser = getCurrentUser();
    const canPromote = currentUser && currentUser.id === ad.userId;

    content.innerHTML = `
        <div class="ad-details-container">
            <div class="ad-details-main">
                <div class="ad-details-images">
                    ${isJobsCategory ? cvHtml : imagesHtml}
                </div>
                <div class="ad-details-info">
                    <h1 class="ad-details-title">${ad.title}</h1>
                    ${isJobsCategory ? '' : `<div class="ad-details-price">${(ad.price || 0).toLocaleString()} دينار</div>`}
                    <div class="ad-details-meta">
                        <span class="meta-item">📍 ${ad.location}</span>
                        <span class="meta-item">📁 ${getCategoryName(ad.category)}</span>
                        <span class="meta-item">📅 ${new Date(ad.createdAt).toLocaleDateString('ar')}</span>
                    </div>
                    <div class="ad-details-description">
                        <h3>وصف الإعلان</h3>
                        <p>${ad.description.replace(/\n/g, '<br>')}</p>
                    </div>
                </div>
            </div>
            <div class="ad-details-sidebar">
                <div class="contact-card">
                    <h3>معلومات الاتصال</h3>
                    <div class="contact-info">
                        <p><strong>المعلن:</strong> ${user ? `${user.name}${user.verified ? ' ' + getVerificationBadgeImgHtml() : ''}` : ad.userName}</p>
                        <p><strong>رقم الهاتف:</strong> <a href="tel:${ad.userPhone}">${ad.userPhone}</a></p>
                        ${user && user.email ? `<p><strong>البريد الإلكتروني:</strong> <a href="mailto:${user.email}">${user.email}</a></p>` : ''}
                    </div>
                    <button class="btn-primary btn-contact" onclick="contactUser('${ad.userPhone}', '${user ? user.email : ad.userEmail}')">اتصل الآن</button>
                    ${isLoggedIn() && getCurrentUser().id !== ad.userId ? `
                        <button class="btn-secondary" onclick="startChatWithAdvertiser('${ad.id}')">دردشة مع المعلن</button>
                    ` : ''}
                </div>
                <div class="ad-actions-card">
                    <h3>إجراءات</h3>
                    <button class="btn-secondary" onclick="shareAd('${adId}')">مشاركة</button>
                    <button class="btn-secondary" onclick="printAd()">طباعة</button>
                    ${(() => { const saved = isAdSaved(ad.id); return `<button id="saveBtnDetails" data-ad-id="${ad.id}" class="btn-secondary ${saved?'saved':''}" onclick="toggleSaveAd(event,'${ad.id}')">${saved ? getIconHTML('saved', '💾') + ' محفوظ' : getIconHTML('saved', '💾') + ' حفظ'}</button>`; })()}
                    ${isLoggedIn() && getCurrentUser().id === ad.userId ? `
                        <button class="btn-secondary" onclick="editMyAd('${adId}')">تعديل الإعلان</button>
                        <button class="btn-secondary btn-danger" onclick="deleteMyAd('${adId}')">حذف الإعلان</button>
                        <button class="btn-primary btn-promote" onclick="openPromoteModal('${adId}')">ترويج الإعلان</button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// Promotion Modal & Flow
function openPromoteModal(adId) {
    const existing = document.getElementById('promoteModal');
    if (existing) existing.remove();

    // Get promotion plans from storage
    const plans = getPromotionPlans().filter(p => p.enabled !== false);
    
    // Build plans HTML from stored plans
    const planBadges = {
        'bronze': 'Bronze',
        'silver': 'Silver',
        'gold': 'Gold'
    };
    const planClasses = {
        'bronze': 'plan-bronze',
        'silver': 'plan-silver',
        'gold': 'plan-gold'
    };
    
    const plansHtml = plans.map(plan => `
        <div class="plan-card ${planClasses[plan.id] || ''}" data-plan="${plan.id}" data-days="${plan.days}" data-price="${plan.price}">
            <div class="plan-badge">${planBadges[plan.id] || plan.name}</div>
            <h4>${plan.days} ${plan.days === 1 ? 'يوم' : 'أيام'}</h4>
            <div class="plan-price">${plan.price} د.ع</div>
            <ul>
                ${plan.features.map(f => `<li>${f}</li>`).join('')}
            </ul>
        </div>
    `).join('');

    const modal = document.createElement('div');
    modal.id = 'promoteModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content promote-modal animate-pop">
            <span class="close" onclick="closePromoteModal()">&times;</span>
            <h3>خطط الترويج</h3>
            <div class="plans-grid">
                ${plansHtml}
            </div>
            <form id="promotionForm" class="promotion-form" onsubmit="return submitPromotion(event,'${adId}')">
                <div class="form-row">
                    <label>الخطة المختارة</label>
                    <input type="text" id="promoPlan" readonly required>
                </div>
                <div class="form-row">
                    <label>المدة</label>
                    <input type="text" id="promoDays" readonly required>
                </div>
                <div class="form-row">
                    <label>السعر</label>
                    <input type="text" id="promoPrice" readonly required>
                </div>
                <div class="form-row">
                    <label>اسم المعلن</label>
                    <input type="text" id="promoName" required>
                </div>
                <div class="form-row">
                    <label>هاتف المعلن</label>
                    <input type="tel" id="promoPhone" required>
                </div>
                <div class="form-row">
                    <label>طريقة الدفع</label>
                    <select id="promoPaymentMethod" required>
                        <option value="">اختر طريقة الدفع</option>
                    </select>
                </div>
                <div id="promoCardForm" style="display:none;"></div>
                <div id="promoGatewayNote" style="display:none; padding:10px; background:#e3f2fd; border-radius:8px; color:#1976d2; margin-top:10px;">
                    <small>💳 سيتم معالجة الدفع فوراً عبر بوابة الدفع الإلكترونية. بعد إتمام الدفع بنجاح، سيتم ترويج إعلانك تلقائياً.</small>
                </div>
                <div id="promoPaymentInfo" style="display:none; margin-top:10px; padding:10px; background:#f5f5f5; border-radius:8px;">
                    <strong>معلومات الدفع:</strong>
                    <div id="promoPaymentAccount"></div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:15px;">
                    <button type="submit" class="btn-primary" id="promoPayButton">ادفع الآن</button>
                    <button type="button" class="btn-secondary" onclick="payPromotionFromWallet('${adId}')">ادفع من المحفظة (موافقة فورية)</button>
                </div>
            </form>
        </div>
    `;

    modal.onclick = function(e){ if(e.target===modal) closePromoteModal(); };
    document.body.appendChild(modal);
    modal.style.display = 'block';

    // plan selection
    modal.querySelectorAll('.plan-card').forEach(card => {
        card.addEventListener('click', () => {
            modal.querySelectorAll('.plan-card').forEach(c=>c.classList.remove('selected'));
            card.classList.add('selected');
            document.getElementById('promoPlan').value = card.dataset.plan;
            document.getElementById('promoDays').value = card.dataset.days + ' يوم';
            document.getElementById('promoPrice').value = card.dataset.price + ' د.ع';
        });
    });

    // Select a default plan
    const defaultCard = modal.querySelector('.plan-card.plan-silver');
    if (defaultCard) defaultCard.click();
    
    // Load payment methods
    loadPromotionPaymentMethods();
}

// Load payment methods for promotion
function loadPromotionPaymentMethods() {
    const select = document.getElementById('promoPaymentMethod');
    if (!select) return;
    
    const methods = getPaymentMethods().filter(m => 
        m.enabled && m.showInPromotion !== false
    );
    
    select.innerHTML = '<option value="">اختر طريقة الدفع</option>' + 
        methods.map(m => {
            const iconHtml = renderPaymentIconHTML(m, '20px');
            return `<option value="${m.id}" data-account="${m.account || ''}" data-type="${m.type || 'card'}" data-has-api="${m.publicKey ? 'true' : 'false'}">${iconHtml} ${m.nameAr}</option>`;
        }).join('');
    
    // Show payment info when method is selected
    select.addEventListener('change', function() {
        updatePromotionPaymentInfo();
    });
}

// Update promotion payment info when method is selected
function updatePromotionPaymentInfo() {
    const select = document.getElementById('promoPaymentMethod');
    if (!select) return;
    
    const paymentMethodId = select.value;
    if (!paymentMethodId) {
        const infoDiv = document.getElementById('promoPaymentInfo');
        const cardFormDiv = document.getElementById('promoCardForm');
        if (infoDiv) infoDiv.style.display = 'none';
        if (cardFormDiv) cardFormDiv.style.display = 'none';
        return;
    }
    
    const paymentMethod = getPaymentMethods().find(m => m.id === paymentMethodId);
    if (!paymentMethod) return;
    
    const infoDiv = document.getElementById('promoPaymentInfo');
    const accountDiv = document.getElementById('promoPaymentAccount');
    const cardFormDiv = document.getElementById('promoCardForm');
    
    // Check if this is a card payment method (card type, gateway type, or has publicKey)
    // Card types include: visa, mastercard, amex, etc.
    const isCardPayment = (paymentMethod.type === 'card') || 
                          (paymentMethod.type === 'gateway') || 
                          (paymentMethod.publicKey && paymentMethod.publicKey.trim() !== '') ||
                          (paymentMethodId === 'visa' || paymentMethodId === 'mastercard');
    
    // If card payment method, show card form
    if (isCardPayment) {
        if (cardFormDiv) {
            cardFormDiv.style.display = 'block';
            cardFormDiv.innerHTML = `
                <div style="background:#fff; padding:20px; border-radius:8px; border:2px solid #e5e7eb; margin-top:15px;">
                    <h4 style="margin:0 0 15px 0; color:#374151; font-size:1.1rem;">💳 معلومات البطاقة الائتمانية</h4>
                    <div class="form-group">
                        <label style="font-weight:600; margin-bottom:8px; display:block;">رقم البطاقة</label>
                        <div style="position:relative;">
                            <input type="text" id="promoCardNumber" placeholder="1234 5678 9012 3456" maxlength="19" 
                                   oninput="formatCardNumber(this)" required
                                   style="width:100%; padding:12px; padding-right:120px; border:1px solid #ddd; border-radius:6px; font-size:16px; direction:ltr; text-align:left;">
                            <div class="card-type-display" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); display:none; align-items:center; font-size:14px; background:#fff; padding:4px 10px; border-radius:6px; border:2px solid #e5e7eb; box-shadow:0 2px 4px rgba(0,0,0,0.1); direction:rtl;">
                            </div>
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:12px;">
                        <div class="form-group">
                            <label style="font-weight:600; margin-bottom:8px; display:block;">تاريخ الانتهاء</label>
                            <input type="text" id="promoCardExpiry" placeholder="MM/YY" maxlength="5" 
                                   oninput="formatExpiry(this)" required
                                   style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                        </div>
                        <div class="form-group">
                            <label style="font-weight:600; margin-bottom:8px; display:block;">CVV</label>
                            <input type="password" id="promoCardCVV" placeholder="123" maxlength="4" required
                                   style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                        </div>
                    </div>
                    <div class="form-group" style="margin-top:12px;">
                        <label style="font-weight:600; margin-bottom:8px; display:block;">اسم حامل البطاقة</label>
                        <input type="text" id="promoCardName" placeholder="اسم حامل البطاقة كما هو مكتوب على البطاقة" required
                               style="width:100%; padding:12px; border:1px solid #ddd; border-radius:6px; font-size:16px;">
                    </div>
                    <div style="margin-top:12px; padding:10px; background:#f0f9ff; border-radius:6px; border-right:3px solid #0066cc;">
                        <small style="color:#0066cc;">🔒 معلوماتك محمية ومشفرة. بعد إتمام الدفع بنجاح، سيتم ترويج إعلانك تلقائياً.</small>
                    </div>
                </div>
            `;
        }
        if (infoDiv) infoDiv.style.display = 'none';
        // Show gateway payment note for promotion
        const gatewayNote = document.getElementById('promoGatewayNote');
        if (gatewayNote) {
            gatewayNote.style.display = 'block';
        }
    } else {
        // Show account info for manual payment methods
        const account = paymentMethod.account || '';
        if (account && infoDiv && accountDiv) {
            accountDiv.innerHTML = `<div style="font-size:1.1rem; font-weight:600; color:#333; margin-top:5px;">${account}</div>`;
            infoDiv.style.display = 'block';
        } else if (infoDiv) {
            infoDiv.style.display = 'none';
        }
        if (cardFormDiv) cardFormDiv.style.display = 'none';
        // Hide gateway note for manual payment methods
        const gatewayNote = document.getElementById('promoGatewayNote');
        if (gatewayNote) gatewayNote.style.display = 'none';
    }
}

function closePromoteModal(){
    const m = document.getElementById('promoteModal');
    if(m) m.remove();
}

function submitPromotion(event, adId){
    event.preventDefault();
    const plan = document.getElementById('promoPlan').value;
    const daysText = document.getElementById('promoDays').value;
    const priceText = document.getElementById('promoPrice').value;
    const name = document.getElementById('promoName').value;
    const phone = document.getElementById('promoPhone').value;
    const paymentMethodId = document.getElementById('promoPaymentMethod').value;
    
    if(!plan){ alert('يرجى اختيار خطة'); return false; }
    if(!paymentMethodId){ alert('يرجى اختيار طريقة الدفع'); return false; }

    const days = parseInt(daysText);
    const price = parseFloat(priceText);
    
    // Get payment method details
    const paymentMethod = getPaymentMethods().find(m => m.id === paymentMethodId);
    if (!paymentMethod) {
        alert('طريقة الدفع غير موجودة');
        return false;
    }
    
    // Check if this is a card payment method (card type, gateway type, or has publicKey)
    const isCardPayment = (paymentMethod.type === 'card') || 
                          (paymentMethod.type === 'gateway') || 
                          (paymentMethod.publicKey && paymentMethod.publicKey.trim() !== '') ||
                          (paymentMethodId === 'visa' || paymentMethodId === 'mastercard');
    
    // If card payment method, process card payment
    if (isCardPayment) {
        // Validate card details are filled
        const cardNumber = document.getElementById('promoCardNumber')?.value?.replace(/\s/g, '') || '';
        const cardExpiry = document.getElementById('promoCardExpiry')?.value || '';
        const cardCVV = document.getElementById('promoCardCVV')?.value || '';
        const cardName = document.getElementById('promoCardName')?.value || '';
        
        if (!cardNumber || !cardExpiry || !cardCVV || !cardName) {
            alert('يرجى إدخال جميع معلومات البطاقة الائتمانية');
            return false;
        }
        
        processGatewayPayment(plan, plan, price, paymentMethod, 'promotion', { adId, days, name, phone });
    } else {
        // Manual payment method
        submitPromotionRequest(adId, plan, days, price, name, phone, paymentMethod);
    }
    return false;
}

// Submit promotion request for manual payment methods
function submitPromotionRequest(adId, plan, days, price, name, phone, paymentMethod) {
    const paymentMethodName = paymentMethod ? paymentMethod.nameAr : '';
    const paymentAccount = paymentMethod ? paymentMethod.account : '';

    const promotions = getPromotions();
    const request = {
        id: 'promo_' + Date.now(),
        adId,
        plan,
        days,
        price,
        name,
        phone,
        paymentMethod: paymentMethod.id,
        paymentMethodName: paymentMethodName,
        paymentAccount: paymentAccount,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    promotions.push(request);
    savePromotions(promotions);

    // Show payment instructions
    const paymentInfo = paymentAccount 
        ? `\n\nطريقة الدفع: ${paymentMethodName}\n${paymentAccount ? `الحساب/المعرف: ${paymentAccount}` : ''}`
        : '';
    
    // WhatsApp handoff (use support phone from settings)
    const settings = getSettings();
    const adminPhone = (settings.supportPhone || '').replace(/[^\d+]/g,'');
    const msg = `طلب ترويج إعلان\n\nرقم الإعلان: ${adId}\nالخطة: ${plan}\nالمدة: ${days} يوم\nالسعر: ${price} د.ع\nالاسم: ${name}\nالهاتف: ${phone}${paymentInfo}`;
    const waUrl = adminPhone
        ? `https://wa.me/${adminPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');

    alert('تم إرسال طلب الترويج! سيتم تحويلك إلى واتساب لإتمام التأكيد.');
    closePromoteModal();
}

// Approve promotion instantly after payment
function approvePromotionInstantly(adId, plan, days, price, paymentMethod) {
    const promotions = getPromotions();
    const nowIso = new Date().toISOString();
    const request = {
        id: 'promo_' + Date.now(),
        adId,
        plan,
        days,
        price,
        name: getCurrentUser()?.name || '',
        phone: getCurrentUser()?.phone || '',
        paymentMethod: paymentMethod.id,
        paymentMethodName: paymentMethod.nameAr,
        paymentAccount: paymentMethod.account || '',
        paymentRef: 'GATEWAY_' + Date.now(),
        paidByGateway: true,
        status: 'approved',
        createdAt: nowIso
    };
    promotions.unshift(request);
    savePromotions(promotions);

    // Boost ad
    const ads = getAds();
    const adIdx = ads.findIndex(a => a.id === adId);
    if (adIdx !== -1) {
        const until = new Date();
        until.setDate(until.getDate() + days);
        ads[adIdx].promotedPlan = plan;
        ads[adIdx].promotedUntil = until.toISOString();
        saveAds(ads);
        try { 
            const current = getCurrentUser();
            if (current) {
                pushNotification(current.id, 'تم تأكيد ترويج إعلانك فوراً!', { type: 'ad', targetId: adId }); 
            }
        } catch(e) {}
    }

    closePromoteModal();
    
    // Show success message with details
    const planNames = { 'bronze': 'برونزي', 'silver': 'فضّي', 'gold': 'ذهبي' };
    const planName = planNames[plan] || plan;
    const successMsg = `✅ تم الدفع بنجاح!\n\nتم ترويج إعلانك فوراً.\n\nالخطة: ${planName}\nالمدة: ${days} يوم\nالمبلغ: ${price} د.أ\n\nسيتم تحديث صفحة الإعلان تلقائياً.`;
    alert(successMsg);
    
    // Notify user
    try {
        const current = getCurrentUser();
        if (current) {
            pushNotification(current.id, `تم ترويج إعلانك بنجاح! (${planName} - ${days} يوم)`, { type: 'ad', targetId: adId });
        }
    } catch(e) {}
    
    // Reload ad details or redirect
    try { 
        if (typeof loadAdDetails === 'function') {
            loadAdDetails(adId);
        } else {
            // Reload page or redirect to ad details
            setTimeout(() => {
                window.location.href = `ad-details.html?id=${adId}`;
            }, 1500);
        }
    } catch(e) {
        // Fallback: reload page
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    }
}

function payPromotionFromWallet(adId){
    const current = getCurrentUser();
    if (!current){ alert('يجب تسجيل الدخول'); return; }
    const plan = (document.getElementById('promoPlan')||{}).value;
    const daysText = (document.getElementById('promoDays')||{}).value;
    const priceText = (document.getElementById('promoPrice')||{}).value;
    if(!plan){ alert('يرجى اختيار خطة'); return; }
    const days = parseInt(daysText);
    const price = parseFloat(priceText);
    if (!days || !price){ alert('بيانات الخطة غير صالحة'); return; }
    // Ensure ad belongs to current user
    const ads = getAds();
    const idx = ads.findIndex(a=>a.id===adId && a.userId===current.id);
    if (idx===-1){ alert('لا يمكنك ترويج هذا الإعلان'); return; }
    const ok = debitWallet(current.id, price, `Promotion ${plan} for ${adId}`);
    if (!ok){ alert('رصيد المحفظة غير كافٍ. يرجى شحن الرصيد.'); return; }
    // Approve instantly: set promotedUntil
    const until = new Date(Date.now()+days*24*60*60*1000).toISOString();
    ads[idx].promotedUntil = until;
    saveAds(ads);
    // Record promotion as approved
    const promotions = getPromotions();
    promotions.push({ id: 'promo_'+Date.now(), adId, plan, days, price, name: current.name, phone: current.phone||'', status:'approved', paidByWallet:true, createdAt: new Date().toISOString(), approvedAt: new Date().toISOString() });
    savePromotions(promotions);
    try { pushNotification(current.id, `تم ترويج إعلانك (${plan}) لمدة ${days} يوم`); } catch(e){}
    closePromoteModal();
    alert('تم الدفع من المحفظة والموافقة على الترويج فوراً');
}

function previewImages(event) {
    const previewContainer = document.getElementById('imagePreview');
    previewContainer.innerHTML = '';

    const files = event.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file && file.type && file.type.startsWith('image/')) {
            (async () => {
                try {
                    const dataUrl = await watermarkFileWithSiteName(file);
                    if (!dataUrl) return;
                    const imgDiv = document.createElement('div');
                    imgDiv.className = 'preview-image-item';
                    imgDiv.innerHTML = `
                        <img src="${dataUrl}" alt="Preview">
                        <button type="button" class="remove-image-btn" onclick="removePreviewImage(this)">×</button>
                    `;
                    previewContainer.appendChild(imgDiv);
                } catch(e) {}
            })();
        }
    }
}

function removePreviewImage(btn) {
    btn.parentElement.remove();
    // Also remove from file input
    const fileInput = document.getElementById('adImages');
    const dt = new DataTransfer();
    const files = Array.from(fileInput.files);
    files.forEach(file => {
        if (file !== btn.parentElement.file) {
            dt.items.add(file);
        }
    });
    fileInput.files = dt.files;
}

// Apply site name watermark to an image file and return data URL
function watermarkFileWithSiteName(file) {
    return new Promise((resolve) => {
        try {
            if (!file || !(file.type || '').startsWith('image/')) { resolve(null); return; }
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    try {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        canvas.width = img.naturalWidth || img.width;
                        canvas.height = img.naturalHeight || img.height;
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                        const settings = getSettings();
                        const siteName = (settings && settings.siteName) ? settings.siteName : 'السوق بلس';

                        const padding = Math.max(8, Math.round(canvas.width * 0.02));
                        const fontSize = Math.max(18, Math.round(canvas.width * 0.045));
                        ctx.font = `${fontSize}px Cairo, Arial, sans-serif`;
                        ctx.textAlign = 'right';
                        ctx.textBaseline = 'bottom';

                        const text = siteName;
                        const metrics = ctx.measureText(text);
                        const textWidth = Math.ceil(metrics.width);
                        const textHeight = Math.ceil(fontSize * 1.4);

                        const x = canvas.width - padding;
                        const y = canvas.height - padding;

                        // Background rectangle for legibility
                        ctx.fillStyle = 'rgba(0,0,0,0.35)';
                        ctx.fillRect(x - textWidth - padding * 0.6, y - textHeight + padding * 0.2, textWidth + padding * 0.6, textHeight);

                        // Text shadow
                        ctx.shadowColor = 'rgba(0,0,0,0.6)';
                        ctx.shadowBlur = Math.max(0, Math.round(fontSize * 0.08));
                        ctx.shadowOffsetX = 0;
                        ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.06));

                        // Draw text
                        ctx.fillStyle = '#ffffff';
                        ctx.fillText(text, x, y);

                        resolve(canvas.toDataURL('image/jpeg', 0.92));
                    } catch(err) { resolve(e.target.result); }
                };
                img.onerror = function(){ resolve(e.target.result); };
                img.src = e.target.result;
            };
            reader.onerror = function(){ resolve(null); };
            reader.readAsDataURL(file);
        } catch(err) { resolve(null); }
    });
}

function contactUser(phone, email) {
    const message = `أريد الاستفسار عن الإعلان\n\nرقم الهاتف: ${phone}`;
    if (email) {
        window.location.href = `mailto:${email}?subject=استفسار عن الإعلان&body=${encodeURIComponent(message)}`;
    } else {
        window.location.href = `tel:${phone}`;
    }
}

function shareAd(adId) {
    const url = window.location.origin + window.location.pathname.replace('ad-details.html', '') + `ad-details.html?id=${adId}`;
    if (navigator.share) {
        navigator.share({
            title: 'إعلان من السوق المفتوح',
            url: url
        });
    } else {
        navigator.clipboard.writeText(url);
        alert('تم نسخ رابط الإعلان!');
    }
}

function printAd() {
    window.print();
}

function editMyAd(adId) {
    window.location.href = `edit-ad.html?id=${adId}`;
}

function deleteMyAd(adId) {
    if (!confirm('هل أنت متأكد من حذف هذا الإعلان؟')) return;
    
    const ads = getAds();
    const filteredAds = ads.filter(a => a.id !== adId);
    saveAds(filteredAds);
    alert('تم حذف الإعلان بنجاح');
    window.location.href = 'index.html';
}

function openImageModal(imageSrc) {
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <span class="image-modal-close" onclick="this.parentElement.remove()">&times;</span>
        <img src="${imageSrc}" alt="صورة الإعلان">
    `;
    modal.onclick = function(e) {
        if (e.target === modal) modal.remove();
    };
    document.body.appendChild(modal);
}

// Settings Management
function getSettings() {
    const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const parsed = settings ? JSON.parse(settings) : {
        siteName: 'السوق بلس',
        supportEmail: 'support@example.com',
        supportPhone: '1234567890',
        requireApproval: true,
        allowRegistration: true,
        siteColor: '#ff6b35',
        siteTextColor: '#222222',
        siteLogo: '',
        badgeUrl: '',
        siteDescription: '',
        adsPerPage: 12,
        enableMessages: true,
        enableNotifications: true,
        enableSavedAds: true,
        enableFavorites: true,
        // Custom fonts settings
        fontFamilyName: 'CustomSiteFont',
        fonts: [], // array of {name, weight, style, format, dataUrl}
        fontRegular: '',
        fontMedium: '',
        fontBold: '',
        // Banner slider images (array of {src})
        bannerSlider: [],
        // Optional site background image (data URL or http URL)
        siteBackgroundImage: '',
        // Optional site background video (data URL or http URL)
        siteBackgroundVideo: ''
    };
    // Also sync from IndexedDB in background
    if (dbInstance) {
        getStoredData(STORAGE_KEYS.SETTINGS).then(data => {
            if (data && typeof data === 'object') {
                localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data));
            }
        }).catch(() => {});
    }
    return parsed;
}

// Get icon (image or emoji)
function getIcon(iconKey, defaultEmoji) {
    const icons = localStorage.getItem('site_icons');
    const iconData = icons ? JSON.parse(icons) : {};
    
    if (iconData[iconKey]) {
        const iconSrc = iconData[iconKey];
        // Check if it's an image (data URL or http URL)
        if (iconSrc.startsWith('data:image') || iconSrc.startsWith('http')) {
            return `<img src="${iconSrc}" alt="${iconKey}" class="custom-icon" style="width:1em; height:1em; vertical-align:middle; object-fit:contain;">`;
        }
    }
    
    // Return default emoji
    return defaultEmoji;
}

// Get icon HTML for use in innerHTML
function getIconHTML(iconKey, defaultEmoji) {
    return getIcon(iconKey, defaultEmoji);
}

function saveSettings() {
    const messageDiv = document.getElementById('settingsMessage');
    const badgeFileInput = document.getElementById('badgeFile');
    const badgeUrlInput = document.getElementById('badgeUrl');
    const bannerFileInput = document.getElementById('bannerFile');
    const bannerUrlInput = document.getElementById('bannerUrl');
    const siteBgFileInput = document.getElementById('siteBgFile');
    const siteBgUrlInput = document.getElementById('siteBgUrl');
    const fontPackInput = document.getElementById('siteFontFiles');
    const siteBgVideoFileInput = document.getElementById('siteBgVideoFile');
    const siteBgVideoUrlInput = document.getElementById('siteBgVideoUrl');
    const fontRegularInput = document.getElementById('fontRegularFile');
    const fontMediumInput = document.getElementById('fontMediumFile');
    const fontBoldInput = document.getElementById('fontBoldFile');

    const baseSettings = {
        siteName: document.getElementById('siteName').value,
        supportEmail: document.getElementById('supportEmail').value,
        supportPhone: document.getElementById('supportPhone').value,
        requireApproval: document.getElementById('requireApproval').checked,
        allowRegistration: document.getElementById('allowRegistration').checked,
        siteColor: document.getElementById('siteColor') ? document.getElementById('siteColor').value : '#ff6b35',
        siteTextColor: document.getElementById('siteTextColor') ? document.getElementById('siteTextColor').value : '#222222',
        enableAnimatedBackground: document.getElementById('enableAnimatedBackground') ? document.getElementById('enableAnimatedBackground').checked : true,
        siteBgColor: document.getElementById('siteBgColor') ? document.getElementById('siteBgColor').value : '#001f3f',
        siteLogo: document.getElementById('siteLogo') ? document.getElementById('siteLogo').value : '',
        siteDescription: document.getElementById('siteDescription') ? document.getElementById('siteDescription').value : '',
        adsPerPage: document.getElementById('adsPerPage') ? parseInt(document.getElementById('adsPerPage').value) : 12,
        enableMessages: document.getElementById('enableMessages') ? document.getElementById('enableMessages').checked : true,
        enableNotifications: document.getElementById('enableNotifications') ? document.getElementById('enableNotifications').checked : true,
        enableSavedAds: document.getElementById('enableSavedAds') ? document.getElementById('enableSavedAds').checked : true,
        enableFavorites: document.getElementById('enableFavorites') ? document.getElementById('enableFavorites').checked : true,
        // Welcome bar settings
        enableWelcomeBar: document.getElementById('enableWelcomeBar') ? document.getElementById('enableWelcomeBar').checked : true,
        welcomeBarText: document.getElementById('welcomeBarTextInput') ? document.getElementById('welcomeBarTextInput').value : 'أهلاً وسهلاً في السوق بلس',
        welcomeBarColor: document.getElementById('welcomeBarColor') ? document.getElementById('welcomeBarColor').value : '#667eea',
        welcomeBarTextColor: document.getElementById('welcomeBarTextColor') ? document.getElementById('welcomeBarTextColor').value : '#ffffff',
        welcomeBarUseImage: document.getElementById('welcomeBarUseImage') ? document.getElementById('welcomeBarUseImage').checked : false,
        welcomeBarImage: document.getElementById('welcomeBarImageUrl') ? document.getElementById('welcomeBarImageUrl').value : '',
        welcomeBarStyle: document.getElementById('welcomeBarStyle') ? document.getElementById('welcomeBarStyle').value : 'gradient',
        welcomeBarPosition: document.getElementById('welcomeBarPosition') ? document.getElementById('welcomeBarPosition').value : 'below-nav'
    };

    const finalizeSave = (badgeSrc, bannerSrc, bgSrc, bgVideoSrc, fontPayload) => {
        // read banner slider items from admin DOM if exists
        let bannerSlider = (getSettings().bannerSlider || []);
        const sliderListEl = document.getElementById('sliderList');
        if (sliderListEl && sliderListEl.dataset && sliderListEl.dataset.items) {
            try { bannerSlider = JSON.parse(sliderListEl.dataset.items) || []; } catch(e){ bannerSlider = []; }
        }
        const settings = { ...getSettings(), ...baseSettings, badgeUrl: badgeSrc, bannerUrl: bannerSrc, bannerSlider, siteBackgroundImage: bgSrc, siteBackgroundVideo: bgVideoSrc, ...fontPayload };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
        // Also save to IndexedDB
        setStoredData(STORAGE_KEYS.SETTINGS, settings).catch(() => {});

        if (messageDiv) {
            messageDiv.textContent = 'تم حفظ الإعدادات بنجاح!';
            messageDiv.style.display = 'block';
        }

        updateSiteName();
        updateSiteColor();
        if (typeof updateSiteTextColor === 'function') { updateSiteTextColor(); }
        if (typeof initBannerSlider === 'function') { initBannerSlider(); }
        if (typeof updateBannerImage === 'function') { updateBannerImage(); }
        if (typeof applyCustomFonts === 'function') {
            applyCustomFonts();
        }
        if (typeof applySiteBackground === 'function') { applySiteBackground(); }
        if (typeof updateWelcomeBar === 'function') { updateWelcomeBar(); }

        if (typeof notifySiteUpdate === 'function') {
            notifySiteUpdate('settings');
        } else {
            const updateData = { type: 'settings', timestamp: Date.now(), action: 'update' };
            localStorage.setItem('site_update_notification', JSON.stringify(updateData));
            setTimeout(() => { localStorage.removeItem('site_update_notification'); }, 100);
        }

        if (messageDiv) {
            setTimeout(() => { messageDiv.style.display = 'none'; }, 3000);
        }
    };

    const badgeFile = badgeFileInput && badgeFileInput.files && badgeFileInput.files[0] ? badgeFileInput.files[0] : null;
    const bannerFile = bannerFileInput && bannerFileInput.files && bannerFileInput.files[0] ? bannerFileInput.files[0] : null;
    const bgFile = siteBgFileInput && siteBgFileInput.files && siteBgFileInput.files[0] ? siteBgFileInput.files[0] : null;
    const bgVideoFile = siteBgVideoFileInput && siteBgVideoFileInput.files && siteBgVideoFileInput.files[0] ? siteBgVideoFileInput.files[0] : null;

    const readFileAsDataUrl = (file) => new Promise((resolve) => {
        const r = new FileReader();
        r.onload = (e) => resolve({ dataUrl: e.target.result, name: file.name, type: file.type });
        r.onerror = () => resolve(null);
        r.readAsDataURL(file);
    });

    const inferFormat = (name) => {
        const lower = name.toLowerCase();
        if (lower.endsWith('.woff2')) return 'woff2';
        if (lower.endsWith('.woff')) return 'woff';
        if (lower.endsWith('.otf')) return 'opentype';
        if (lower.endsWith('.ttf')) return 'truetype';
        return '';
    };

    const inferWeight = (name, fallback) => {
        const n = name.toLowerCase();
        if (/thin|hairline|100/.test(n)) return 100;
        if (/extra[- ]?light|ultra[- ]?light|200/.test(n)) return 200;
        if (/light|300/.test(n)) return 300;
        if (/regular|normal|400/.test(n)) return 400;
        if (/medium|500/.test(n)) return 500;
        if (/semi[- ]?bold|demi[- ]?bold|600/.test(n)) return 600;
        if (/bold|700/.test(n)) return 700;
        if (/extra[- ]?bold|ultra[- ]?bold|800/.test(n)) return 800;
        if (/black|heavy|900/.test(n)) return 900;
        return fallback || 400;
    };

    const fontsPromises = [];
    const packFiles = fontPackInput && fontPackInput.files ? Array.from(fontPackInput.files) : [];
    packFiles.forEach(f => fontsPromises.push(readFileAsDataUrl(f).then(r => r && ({
        name: r.name,
        weight: inferWeight(r.name, 400),
        style: /italic/.test(r.name.toLowerCase()) ? 'italic' : 'normal',
        format: inferFormat(r.name),
        dataUrl: r.dataUrl
    }))));

    const regularPromise = fontRegularInput && fontRegularInput.files && fontRegularInput.files[0]
        ? readFileAsDataUrl(fontRegularInput.files[0]).then(r => r && ({
            fontRegular: r.dataUrl
        })) : Promise.resolve(null);
    const mediumPromise = fontMediumInput && fontMediumInput.files && fontMediumInput.files[0]
        ? readFileAsDataUrl(fontMediumInput.files[0]).then(r => r && ({
            fontMedium: r.dataUrl
        })) : Promise.resolve(null);
    const boldPromise = fontBoldInput && fontBoldInput.files && fontBoldInput.files[0]
        ? readFileAsDataUrl(fontBoldInput.files[0]).then(r => r && ({
            fontBold: r.dataUrl
        })) : Promise.resolve(null);

    const badgeSrcPromise = new Promise((resolve) => {
        if (badgeFile && badgeFile.type && badgeFile.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve(badgeUrlInput ? badgeUrlInput.value : '');
            reader.readAsDataURL(badgeFile);
        } else {
            resolve(badgeUrlInput ? badgeUrlInput.value : '');
        }
    });

    const bannerSrcPromise = new Promise((resolve) => {
        if (bannerFile && bannerFile.type && (bannerFile.type.startsWith('image/') || bannerFile.type.startsWith('video/'))) {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve(bannerUrlInput ? bannerUrlInput.value : '');
            reader.readAsDataURL(bannerFile);
        } else {
            resolve(bannerUrlInput ? bannerUrlInput.value : '');
        }
    });

    const bgSrcPromise = new Promise((resolve) => {
        if (bgFile && bgFile.type && bgFile.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve(siteBgUrlInput ? siteBgUrlInput.value : '');
            reader.readAsDataURL(bgFile);
        } else {
            resolve(siteBgUrlInput ? siteBgUrlInput.value : (getSettings().siteBackgroundImage || ''));
        }
    });

    const bgVideoSrcPromise = new Promise((resolve) => {
        if (bgVideoFile && bgVideoFile.type && bgVideoFile.type.startsWith('video/')) {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve(siteBgVideoUrlInput ? siteBgVideoUrlInput.value : '');
            reader.readAsDataURL(bgVideoFile);
        } else {
            resolve(siteBgVideoUrlInput ? siteBgVideoUrlInput.value : (getSettings().siteBackgroundVideo || ''));
        }
    });

    Promise.all([
        Promise.all(fontsPromises).then(list => list.filter(Boolean)),
        regularPromise, mediumPromise, boldPromise,
        badgeSrcPromise, bannerSrcPromise, bgSrcPromise, bgVideoSrcPromise
    ]).then(([fontsList, reg, med, bold, badgeSrc, bannerSrc, bgSrc, bgVideoSrc]) => {
        const fontPayload = {
            fonts: fontsList,
            ...(reg || {}),
            ...(med || {}),
            ...(bold || {})
        };

        finalizeSave(badgeSrc, bannerSrc, bgSrc, bgVideoSrc, fontPayload);
    });
}

// Update site name in all pages
function updateSiteName() {
    const settings = getSettings();
    const siteName = settings.siteName || 'السوق المفتوح';
    
    // Update page title
    document.title = siteName + (window.location.pathname.includes('admin') ? ' - لوحة التحكم' : 
                      window.location.pathname.includes('user-dashboard') ? ' - لوحتي' : 
                      ' - الموقع الإلكتروني للإعلانات');
    
    // Update nav brand (only the site name text, keep badge and prefixes)
    const siteNameSpans = document.querySelectorAll('.nav-brand .site-name-text');
    // If the site name is "السوق بلس", render it with two colors
    const coloredHtml = '<span class="site-name-gold">السوق</span> <span class="site-name-navy">بلس</span>';
    const shouldUseColored = /السوق/.test(siteName) && /بلس/.test(siteName);
    siteNameSpans.forEach(span => {
        if (shouldUseColored) {
            span.innerHTML = coloredHtml;
        } else {
            span.textContent = siteName;
        }
    });

    // Update verification badge image if a custom URL is set
    const defaultBadge = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff'><path d='M22 12l-2.122 2.829.283 3.535-3.464.707L14 22l-2.829-2.122L7.636 20.16l-.707-3.464L4 14l2.122-2.829-.283-3.535 3.464-.707L10 2l2.829 2.122 3.535-.283.707 3.464L20 10l-2.122 2.829z' fill='%2300c853'/><path d='M10.5 13.5l-2-2 1.414-1.414L10.5 10.672l3.586-3.586L15.5 8.5 10.5 13.5z' fill='%23ffffff'/></svg>";
    const badgeSrc = settings.badgeUrl && settings.badgeUrl.trim() !== '' ? settings.badgeUrl : defaultBadge;
    const badges = document.querySelectorAll('.verified-badge');
    badges.forEach(img => {
        if (img && img.getAttribute('src') !== badgeSrc) {
            img.setAttribute('src', badgeSrc);
        }
    });
    
    // Update footer
    const footer = document.querySelector('.footer p');
    if (footer) {
        footer.innerHTML = `&copy; ${new Date().getFullYear()} ${siteName}. جميع الحقوق محفوظة.`;
    }
}

// Update banner image on pages that include it
function updateBannerImage() {
    const settings = getSettings();
    // If slider available, prefer it and skip legacy banner
    const slider = Array.isArray(settings.bannerSlider) ? settings.bannerSlider : [];
    const sliderSection = document.getElementById('bannerSliderSection');
    if (slider && slider.length > 0 && sliderSection) {
        sliderSection.style.display = 'block';
        const siteSection = document.getElementById('siteBannerSection');
        if (siteSection) siteSection.style.display = 'none';
        const heroEl0 = document.querySelector('.hero');
        if (heroEl0) heroEl0.style.background = '';
        if (typeof initBannerSlider === 'function') { initBannerSlider(); }
        return;
    }
    const imgEl = document.getElementById('siteBannerImage');
    const videoEl = document.getElementById('siteBannerVideo');
    const sectionEl = document.getElementById('siteBannerSection');
    const heroEl = document.querySelector('.hero');
    if (!imgEl || !sectionEl) return;
    const url = (settings.bannerUrl || '').trim();

    const isVideoUrl = (u) => {
        if (!u) return false;
        const lower = u.toLowerCase();
        if (lower.startsWith('data:video/')) return true;
        return (lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogg'));
    };

    if (url) {
        if (isVideoUrl(url)) {
            // Show section with video, clear hero background
            if (heroEl) heroEl.style.background = '';
            if (videoEl) {
                videoEl.style.display = 'block';
                if (videoEl.getAttribute('src') !== url) videoEl.setAttribute('src', url);
            }
            imgEl.removeAttribute('src');
            sectionEl.style.display = 'block';
        } else {
            // Use image as hero background; hide separate banner section
            if (heroEl) {
                heroEl.style.background = `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url('${url}') center / cover no-repeat`;
            }
            sectionEl.style.display = 'none';
            imgEl.removeAttribute('src');
            if (videoEl) {
                videoEl.removeAttribute('src');
                videoEl.style.display = 'none';
            }
        }
    } else {
        // No banner set: revert hero and hide section
        if (heroEl) heroEl.style.background = '';
        sectionEl.style.display = 'none';
        imgEl.removeAttribute('src');
        if (videoEl) {
            videoEl.removeAttribute('src');
            videoEl.style.display = 'none';
        }
    }
}

// ===== Banner Slider Runtime (Homepage) =====
function initBannerSlider(){
    const settings = getSettings();
    const slides = Array.isArray(settings.bannerSlider) ? settings.bannerSlider.filter(s => s && s.src) : [];
    const section = document.getElementById('bannerSliderSection');
    const slidesEl = document.getElementById('bannerSlides');
    const dotsEl = document.getElementById('bannerDots');
    const prevBtn = document.getElementById('bannerPrev');
    const nextBtn = document.getElementById('bannerNext');
    if (!section || !slidesEl || !dotsEl || !prevBtn || !nextBtn) return;

    if (!slides || slides.length === 0){ section.style.display = 'none'; return; }

    // Render slides (image or video)
    slidesEl.innerHTML = slides.map((s, i) => {
        const type = s.type || (typeof s.src === 'string' && /^data:video\//i.test(s.src) ? 'video' : undefined);
        const isVideo = type === 'video' || (typeof s.src === 'string' && /(\.mp4|\.webm|\.ogg)$/i.test(s.src));
        const content = isVideo
            ? `<video src="${s.src}" muted autoplay loop playsinline style="width:100%;height:100%;object-fit:cover;"></video>`
            : `<img src="${s.src}" alt="slide ${i+1}">`;
        return `<div class="banner-slide${i===0?' active':''}">${content}</div>`;
    }).join('');
    // Render dots
    dotsEl.innerHTML = slides.map((_, i) => `<div class="banner-dot${i===0?' active':''}" data-index="${i}"></div>`).join('');

    section.style.display = 'block';
    const legacy = document.getElementById('siteBannerSection');
    if (legacy) legacy.style.display = 'none';

    const state = {
        index: 0,
        count: slides.length,
        timer: null,
        intervalMs: 5000,
        hovering: false
    };

    function goTo(idx){
        state.index = (idx + state.count) % state.count;
        const slideNodes = slidesEl.querySelectorAll('.banner-slide');
        const dotNodes = dotsEl.querySelectorAll('.banner-dot');
        slideNodes.forEach((n,k)=> n.classList.toggle('active', k===state.index));
        dotNodes.forEach((n,k)=> n.classList.toggle('active', k===state.index));
    }
    function next(){ goTo(state.index + 1); }
    function prev(){ goTo(state.index - 1); }
    function start(){ stop(); state.timer = setInterval(()=>{ if(!state.hovering) next(); }, state.intervalMs); }
    function stop(){ if(state.timer){ clearInterval(state.timer); state.timer = null; } }

    nextBtn.onclick = next;
    prevBtn.onclick = prev;
    dotsEl.querySelectorAll('.banner-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            const i = parseInt(dot.getAttribute('data-index')) || 0;
            goTo(i);
        });
    });
    section.addEventListener('mouseenter', ()=>{ state.hovering = true; });
    section.addEventListener('mouseleave', ()=>{ state.hovering = false; });

    start();
    // expose for reuse
    window._bannerSlider = { goTo, next, prev, start, stop };
}

// Update site color
function updateSiteColor() {
    const settings = getSettings();
    const siteColor = settings.siteColor || '#ff6b35';
    const bgImage = settings.siteBackgroundImage || '';
    
    // Update CSS variable or direct style
    document.documentElement.style.setProperty('--primary-color', siteColor);
    
    // Update navbar
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        // Remove navy gradient and use the configured site color
        navbar.style.background = '';
        navbar.style.backgroundColor = siteColor;
    }
    
    // Update hero section background (image overrides gradient)
    const hero = document.querySelector('.hero');
    if (hero) {
        if (bgImage) {
            hero.style.background = `url('${bgImage}') center/cover no-repeat`;
        } else {
            const rgb = hexToRgb(siteColor);
            hero.style.background = `linear-gradient(135deg, ${siteColor} 0%, ${adjustBrightness(siteColor, -20)} 100%)`;
        }
    }
}

// Apply site-wide background: custom image overrides animated navy gradient
function applySiteBackground() {
    const settings = getSettings();
    const bgImage = settings.siteBackgroundImage || '';
    const bgVideo = settings.siteBackgroundVideo || '';
    const enableAnim = settings.enableAnimatedBackground !== false; // default true
    const baseColor = settings.siteBgColor || '#001f3f';

    // Remove previous animated layer if exists
    const prev = document.querySelector('.site-animated-bg');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    // Remove previous video layer if exists
    const prevVideo = document.getElementById('site-video-bg');
    if (prevVideo && prevVideo.parentNode) prevVideo.parentNode.removeChild(prevVideo);

    // If a custom background video is provided, use it and return
    if (bgVideo) {
        document.body.style.background = '';
        document.documentElement.style.setProperty('--bg-navy', baseColor);
        const v = document.createElement('video');
        v.id = 'site-video-bg';
        v.className = 'site-video-bg';
        v.src = bgVideo;
        v.autoplay = true;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        document.body.appendChild(v);
        return;
    }

    // If a custom background image is provided, use it on body and return
    if (bgImage) {
        document.body.style.background = `url('${bgImage}') center / cover fixed no-repeat`;
        document.documentElement.style.setProperty('--bg-navy', baseColor);
        return;
    }

    // Otherwise, use animated background if enabled
    if (enableAnim) {
        document.documentElement.style.setProperty('--bg-navy', baseColor);
        document.body.style.background = '';
        const layer = document.createElement('div');
        layer.className = 'site-animated-bg';
        document.body.appendChild(layer);
    } else {
        // Plain color fallback
        document.body.style.backgroundColor = '#f5f5f5';
    }
}

// Update global text color across the site
function updateSiteTextColor() {
    const settings = getSettings();
    const textColor = settings.siteTextColor || '#222222';
    // CSS variable for potential stylesheet usage
    document.documentElement.style.setProperty('--text-color', textColor);
    // Apply to body for inheritance
    if (document.body) {
        document.body.style.color = textColor;
    }
}

// Apply custom fonts saved in settings by injecting @font-face and setting body font-family
function applyCustomFonts() {
    const settings = getSettings();

    // Remove previous style if exists
    const existing = document.getElementById('custom-fonts-style');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    const styleEl = document.createElement('style');
    styleEl.id = 'custom-fonts-style';

    const family = settings.fontFamilyName || 'CustomSiteFont';
    let css = '';

    // From fonts array (bulk upload)
    if (Array.isArray(settings.fonts)) {
        settings.fonts.forEach(f => {
            if (!f || !f.dataUrl) return;
            const weight = f.weight || 400;
            const fontStyle = f.style || 'normal';
            const format = f.format || '';
            const formatDecl = format ? ` format('${format}')` : '';
            css += `@font-face { font-family: '${family}'; src: url('${f.dataUrl}')${formatDecl}; font-weight: ${weight}; font-style: ${fontStyle}; font-display: swap; }\n`;
        });
    }

    // Individual uploads
    if (settings.fontRegular) {
        css += `@font-face { font-family: '${family}'; src: url('${settings.fontRegular}'); font-weight: 400; font-style: normal; font-display: swap; }\n`;
    }
    if (settings.fontMedium) {
        css += `@font-face { font-family: '${family}'; src: url('${settings.fontMedium}'); font-weight: 500; font-style: normal; font-display: swap; }\n`;
    }
    if (settings.fontBold) {
        css += `@font-face { font-family: '${family}'; src: url('${settings.fontBold}'); font-weight: 700; font-style: normal; font-display: swap; }\n`;
    }

    if (css.trim() !== '') {
        styleEl.appendChild(document.createTextNode(css));
        document.head.appendChild(styleEl);

        // Apply to body inline to override stylesheet default
        const fallback = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        document.body && (document.body.style.fontFamily = `'${family}', ${fallback}`);
        // Also apply to key headings if needed
        const siteNameEls = document.querySelectorAll('.nav-brand .site-name-text');
        siteNameEls.forEach(el => { el.style.fontFamily = `'${family}', ${fallback}`; });
    }
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

function adjustBrightness(hex, percent) {
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;
    
    const r = Math.max(0, Math.min(255, rgb.r + (rgb.r * percent / 100)));
    const g = Math.max(0, Math.min(255, rgb.g + (rgb.g * percent / 100)));
    const b = Math.max(0, Math.min(255, rgb.b + (rgb.b * percent / 100)));
    
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

// Check if user is suspended
function isUserSuspended(user) {
    return user && user.suspended === true;
}

// Check if registration is allowed
function isRegistrationAllowed() {
    const settings = getSettings();
    return settings.allowRegistration !== false;
}

// =========================
// Custom Code Application
// =========================
function applyCustomCode() {
    const settings = getSettings();
    
    // Apply custom HTML in head
    if (settings.customHTML) {
        const head = document.head || document.getElementsByTagName('head')[0];
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = settings.customHTML;
        while (tempDiv.firstChild) {
            head.appendChild(tempDiv.firstChild);
        }
    }
    
    // Apply custom CSS
    if (settings.customCSS) {
        let styleEl = document.getElementById('custom-site-css');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'custom-site-css';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = settings.customCSS;
    }
    
    // Apply custom JS
    if (settings.customJS) {
        let scriptEl = document.getElementById('custom-site-js');
        if (scriptEl) {
            scriptEl.remove();
        }
        scriptEl = document.createElement('script');
        scriptEl.id = 'custom-site-js';
        scriptEl.textContent = settings.customJS;
        document.body.appendChild(scriptEl);
    }
}

// =========================
// Site Notifications Display
// =========================
function displaySiteNotifications() {
    const notifications = JSON.parse(localStorage.getItem('site_notifications') || '[]');
    const now = new Date();
    
    const activeNotifications = notifications.filter(n => {
        if (!n.active) return false;
        if (n.expiry) {
            return new Date(n.expiry) > now;
        }
        return true;
    });
    
    if (activeNotifications.length === 0) return;
    
    // Remove old notification containers
    document.querySelectorAll('.site-notification-container').forEach(el => el.remove());
    
    activeNotifications.forEach(notif => {
        const container = document.createElement('div');
        container.className = 'site-notification-container';
        container.style.cssText = `
            position: fixed;
            z-index: 10000;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
            cursor: ${notif.link ? 'pointer' : 'default'};
            font-family: inherit;
        `;
        
        const typeColors = {
            info: { bg: '#3498db', text: '#fff' },
            success: { bg: '#2ecc71', text: '#fff' },
            warning: { bg: '#f39c12', text: '#fff' },
            error: { bg: '#e74c3c', text: '#fff' },
            promotion: { bg: '#9b59b6', text: '#fff' }
        };
        
        const colors = typeColors[notif.type] || typeColors.info;
        container.style.backgroundColor = colors.bg;
        container.style.color = colors.text;
        
        // Position
        const positions = {
            'top-right': { top: '20px', left: 'auto', right: '20px' },
            'top-left': { top: '20px', left: '20px', right: 'auto' },
            'top-center': { top: '20px', left: '50%', right: 'auto', transform: 'translateX(-50%)' },
            'bottom-right': { top: 'auto', bottom: '20px', left: 'auto', right: '20px' },
            'bottom-left': { top: 'auto', bottom: '20px', left: '20px', right: 'auto' },
            'bottom-center': { top: 'auto', bottom: '20px', left: '50%', right: 'auto', transform: 'translateX(-50%)' }
        };
        
        const pos = positions[notif.position] || positions['top-right'];
        Object.assign(container.style, pos);
        
        container.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="flex: 1;">${notif.text}</span>
                <button onclick="this.closest('.site-notification-container').remove()" style="background: transparent; border: none; color: inherit; font-size: 20px; cursor: pointer; padding: 0; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">&times;</button>
            </div>
        `;
        
        if (notif.link) {
            container.onclick = function(e) {
                if (e.target.tagName !== 'BUTTON') {
                    window.open(notif.link, '_blank');
                }
            };
        }
        
        document.body.appendChild(container);
        
        // Auto remove after 10 seconds if no expiry
        if (!notif.expiry) {
            setTimeout(() => {
                if (container.parentNode) {
                    container.style.animation = 'slideOut 0.3s ease-out';
                    setTimeout(() => container.remove(), 300);
                }
            }, 10000);
        }
    });
    
    // Add CSS animations if not exists
    if (!document.getElementById('site-notification-styles')) {
        const style = document.createElement('style');
        style.id = 'site-notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    opacity: 0;
                    transform: translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            @keyframes slideOut {
                from {
                    opacity: 1;
                    transform: translateY(0);
                }
                to {
                    opacity: 0;
                    transform: translateY(-20px);
                }
            }
            @media (max-width: 768px) {
                .site-notification-container {
                    max-width: calc(100% - 40px) !important;
                    left: 20px !important;
                    right: 20px !important;
                    transform: none !important;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// =========================
// Payment Images Display
// =========================
function loadPaymentImagesInFooter() {
    const settings = getSettings();
    const images = settings.paymentImages || [];
    const container = document.getElementById('paymentMethodsImages');
    
    if (!container || images.length === 0) {
        const footer = document.getElementById('paymentMethodsFooter');
        if (footer) footer.style.display = 'none';
        return;
    }
    
    container.innerHTML = images.map(img => `
        <img src="${img.src}" alt="Payment method" style="max-height: 50px; max-width: 120px; object-fit: contain; filter: brightness(0) invert(1); opacity: 0.8;">
    `).join('');
    
    const footer = document.getElementById('paymentMethodsFooter');
    if (footer) footer.style.display = 'block';
}

// =========================
// Ad Limits Check
// =========================
function checkUserAdLimit() {
    const user = getCurrentUser();
    if (!user || user.role === 'admin') return { allowed: true };
    
    const settings = getSettings();
    const freeLimit = settings.freeAdsLimit || 5;
    const requirePromotion = settings.requirePromotionAfterLimit !== false;
    
    const ads = getAds();
    const userAds = ads.filter(a => a.userId === user.id && a.status === 'active');
    
    if (userAds.length >= freeLimit) {
        return {
            allowed: false,
            message: settings.limitExceededMessage || 'لقد وصلت إلى الحد الأقصى من الإعلانات المجانية. يرجى ترقية إعلانك للاستمرار.',
            requirePromotion: requirePromotion
        };
    }
    
    return { allowed: true, remaining: freeLimit - userAds.length };
}

// =========================
// Welcome Bar Functions
// =========================
function updateWelcomeBar() {
    const settings = getSettings();
    const welcomeBar = document.getElementById('welcomeBar');
    const welcomeBarText = document.getElementById('welcomeBarText');
    
    if (!welcomeBar) return;
    
    // Check if welcome bar is enabled
    if (settings.enableWelcomeBar === false) {
        welcomeBar.style.display = 'none';
        return;
    }
    
    // Check if user closed it
    const closed = localStorage.getItem('welcome_bar_closed');
    if (closed === 'true') {
        welcomeBar.style.display = 'none';
        return;
    }
    
    // Update text
    if (welcomeBarText) {
        welcomeBarText.textContent = settings.welcomeBarText || 'أهلاً وسهلاً في السوق بلس';
    }
    
    // Apply styles
    const useImage = settings.welcomeBarUseImage === true && settings.welcomeBarImage;
    const style = settings.welcomeBarStyle || 'gradient';
    const bgColor = settings.welcomeBarColor || '#667eea';
    const textColor = settings.welcomeBarTextColor || '#ffffff';
    
    // Set background
    if (useImage) {
        welcomeBar.style.backgroundImage = `url(${settings.welcomeBarImage})`;
        welcomeBar.style.backgroundSize = 'cover';
        welcomeBar.style.backgroundPosition = 'center';
        welcomeBar.style.backgroundRepeat = 'no-repeat';
        welcomeBar.style.backgroundColor = 'transparent';
    } else {
        welcomeBar.style.backgroundImage = 'none';
        if (style === 'gradient') {
            welcomeBar.style.background = `linear-gradient(135deg, ${bgColor} 0%, ${adjustColor(bgColor, -20)} 100%)`;
        } else if (style === 'animated') {
            welcomeBar.style.background = `linear-gradient(135deg, ${bgColor} 0%, ${adjustColor(bgColor, -20)} 50%, ${bgColor} 100%)`;
            welcomeBar.style.backgroundSize = '200% 200%';
            welcomeBar.style.animation = 'welcomeBarGradient 3s ease infinite';
        } else {
            welcomeBar.style.backgroundColor = bgColor;
        }
    }
    
    // Set text color
    welcomeBar.style.color = textColor;
    if (welcomeBarText) {
        welcomeBarText.style.color = textColor;
    }
    
    // Set position
    const position = settings.welcomeBarPosition || 'below-nav';
    if (position === 'top') {
        welcomeBar.style.position = 'fixed';
        welcomeBar.style.top = '0';
        welcomeBar.style.zIndex = '9999';
    } else {
        welcomeBar.style.position = 'relative';
        welcomeBar.style.top = 'auto';
    }
    
    // Show welcome bar
    welcomeBar.style.display = 'block';
}

function closeWelcomeBar() {
    const welcomeBar = document.getElementById('welcomeBar');
    if (welcomeBar) {
        welcomeBar.style.animation = 'slideOutUp 0.3s ease-out';
        setTimeout(() => {
            welcomeBar.style.display = 'none';
            localStorage.setItem('welcome_bar_closed', 'true');
        }, 300);
    }
}

function adjustColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + percent));
    const b = Math.min(255, Math.max(0, (num & 0x0000FF) + percent));
    return '#' + (0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Apply custom code and notifications on page load
document.addEventListener('DOMContentLoaded', function() {
    applyCustomCode();
    displaySiteNotifications();
    loadPaymentImagesInFooter();
    updateWelcomeBar();
    
    // Check for notification updates
    setInterval(displaySiteNotifications, 5000);
    
    // Check for custom code updates
    window.addEventListener('storage', function(e) {
        if (e.key === 'classified_settings') {
            applyCustomCode();
            loadPaymentImagesInFooter();
            updateWelcomeBar();
        }
        if (e.key === 'site_notifications') {
            displaySiteNotifications();
        }
        if (e.key === 'site_update_notification') {
            if (e.newValue) {
                try {
                    const updateData = JSON.parse(e.newValue);
                    if (updateData.type === 'settings') {
                        updateWelcomeBar();
                    }
                } catch (err) {
                    console.error('Error parsing update notification:', err);
                }
            }
        }
    });
});





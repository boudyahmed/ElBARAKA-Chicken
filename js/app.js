/* 
   AL BARAKA CHICKEN - APP LOGIC
   Core utilities, UI helpers, and cart state
*/

// --- UI Helpers ---
function showLoading() {
    const loader = document.getElementById('loading-overlay');
    if (loader) loader.classList.add('active');
}

function hideLoading() {
    const loader = document.getElementById('loading-overlay');
    if (loader) loader.classList.remove('active');
}

function showToast(message, type = 'success') {
    // Simple alert for now, can be upgraded to toast
    alert(`${type.toUpperCase()}: ${message}`);
}

// --- Network & Offline Handling ---
window.addEventListener('online', () => {
    console.log('[APP] Back online');
    // Optional: reload data or sync cart
});

window.addEventListener('offline', () => {
    console.log('[APP] Offline');
    showToast('You are currently offline. Please check your internet connection.', 'error');
});

function isOnline() {
    return navigator.onLine;
}

// --- Cart Logic ---
class Cart {
    constructor() {
        this.items = [];
        this.load();
    }

    load() {
        try {
            const saved = localStorage.getItem('albaraka_cart');
            if (saved) {
                this.items = JSON.parse(saved);
            }
        } catch (e) {
            console.error('[CART] Failed to load cart', e);
            this.items = [];
        }
        this.updateBadge();
    }

    save() {
        localStorage.setItem('albaraka_cart', JSON.stringify(this.items));
        this.updateBadge();
        console.log('[CART] Saved', this.items);
    }

    addItem(item, quantity = 1) {
        const existing = this.items.find(i => i.id === item.id);
        if (existing) {
            existing.quantity += quantity;
        } else {
            this.items.push({ ...item, quantity });
        }
        this.save();
        showToast('Added to cart');
    }

    removeItem(itemId) {
        this.items = this.items.filter(i => i.id !== itemId);
        this.save();
    }

    updateQuantity(itemId, quantity) {
        const item = this.items.find(i => i.id === itemId);
        if (item) {
            if (quantity <= 0) {
                this.removeItem(itemId);
            } else {
                item.quantity = quantity;
                this.save();
            }
        }
    }

    clear() {
        this.items = [];
        this.save();
        console.log('[CART] Cleared');
    }

    getTotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    updateBadge() {
        const badges = document.querySelectorAll('.cart-badge');
        const count = this.items.reduce((sum, item) => sum + item.quantity, 0);
        badges.forEach(badge => {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'flex' : 'none';
        });
    }
}

// Initialize global cart
const cart = new Cart();

// --- Bottom Navigation Active State ---
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const navItems = document.querySelectorAll('.bottom-nav .nav-item');
    
    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (href && path.includes(href)) {
            item.classList.add('active');
        } else if (path.endsWith('/') && href === 'index.html') {
            item.classList.add('active');
        }
    });
});

// --- Dynamic Logo Fetch ---
document.addEventListener('DOMContentLoaded', async () => {
    try {
        if (typeof supabaseClient !== 'undefined') {
            const { data, error } = await supabaseClient.from('settings').select('logo_url').limit(1).single();
            if (data && data.logo_url) {
                const logoEls = document.querySelectorAll('#app-logo');
                logoEls.forEach(el => el.src = data.logo_url);
            }
        }
    } catch (e) {
        console.error('Failed to load dynamic logo', e);
    }
});

/* 
   AL BARAKA CHICKEN - ADMIN LOGIC
*/

let currentSession = null;

// Ensure Admin is logged in
async function checkAuth() {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error || !session) {
        window.location.href = 'login.html';
        return false;
    }
    currentSession = session;
    return true;
}

// Navigation Logic
function switchTab(tabId) {
    document.querySelectorAll('.admin-section').forEach(el => el.classList.add('hidden'));
    document.getElementById(tabId).classList.remove('hidden');
    
    document.querySelectorAll('.sidebar-nav a').forEach(el => el.classList.remove('active'));
    document.querySelector(`.sidebar-nav a[data-tab="${tabId}"]`).classList.add('active');
    
    // Load Data based on tab
    if (tabId === 'orders-section') loadOrders();
    if (tabId === 'menu-section') loadMenuItems();
    if (tabId === 'settings-section') loadSettings();
}

document.addEventListener('DOMContentLoaded', async () => {
    const isAuth = await checkAuth();
    if (!isAuth) return;

    // Logout
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await supabaseClient.auth.signOut();
        window.location.href = 'login.html';
    });

    // Sidebar navigation
    document.querySelectorAll('.sidebar-nav a').forEach(link => {
        link.addEventListener('click', (e) => {
            if (e.target.dataset.tab) {
                e.preventDefault();
                switchTab(e.target.dataset.tab);
            }
        });
    });

    // Initial Load
    switchTab('orders-section');
});

// --- ORDERS MANAGEMENT ---
async function loadOrders() {
    try {
        const { data, error } = await supabaseClient
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const tbody = document.getElementById('orders-table-body');
        tbody.innerHTML = '';
        
        data.forEach(order => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><small>${order.id.split('-')[0].toUpperCase()}</small></td>
                <td>${new Date(order.created_at).toLocaleString()}</td>
                <td>${order.customer_name}</td>
                <td>$${Number(order.total_amount).toFixed(2)}</td>
                <td><span class="status-badge status-${order.status}">${order.status.toUpperCase()}</span></td>
                <td>
                    <select onchange="updateOrderStatus('${order.id}', this.value)" style="padding:4px; border-radius:4px;">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="paid" ${order.status === 'paid' ? 'selected' : ''}>Paid</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error loading orders', err);
        alert('Failed to load orders');
    }
}

window.updateOrderStatus = async function(orderId, status) {
    try {
        const { error } = await supabaseClient
            .from('orders')
            .update({ status: status })
            .eq('id', orderId);
            
        if (error) throw error;
        loadOrders();
    } catch (err) {
        console.error('Error updating order', err);
        alert('Failed to update order status');
    }
}

// --- MENU MANAGEMENT ---
async function loadMenuItems() {
    try {
        const { data, error } = await supabaseClient
            .from('menu_items')
            .select('*')
            .order('category')
            .order('name');
            
        if (error) throw error;
        
        const tbody = document.getElementById('menu-table-body');
        tbody.innerHTML = '';
        
        data.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${item.image_url || 'https://placehold.co/100?text=No+Img'}" style="width:40px; height:40px; object-fit:cover; border-radius:4px;"></td>
                <td>${item.name}</td>
                <td>${item.category}</td>
                <td>$${Number(item.price).toFixed(2)}</td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="deleteMenuItem('${item.id}')" style="padding:4px 8px; color:var(--primary-color);">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error loading menu', err);
    }
}

// Add Menu Item Modal
const menuModal = document.getElementById('menu-modal');

window.openAddMenuModal = function() {
    document.getElementById('menu-form').reset();
    menuModal.classList.add('active');
}

window.closeMenuModal = function() {
    menuModal.classList.remove('active');
}

document.getElementById('menu-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('menu-name').value;
    const category = document.getElementById('menu-category').value;
    const price = document.getElementById('menu-price').value;
    const desc = document.getElementById('menu-desc').value;
    const fileInput = document.getElementById('menu-image');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
    
    try {
        let imageUrl = null;
        
        // Upload image if selected
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `${fileName}`;
            
            const { error: uploadError } = await supabaseClient.storage
                .from('menu-images')
                .upload(filePath, file);
                
            if (uploadError) throw uploadError;
            
            const { data } = supabaseClient.storage
                .from('menu-images')
                .getPublicUrl(filePath);
                
            imageUrl = data.publicUrl;
        }
        
        // Insert DB record
        const { error: insertError } = await supabaseClient
            .from('menu_items')
            .insert([{
                name: name,
                category: category,
                price: parseFloat(price),
                description: desc,
                image_url: imageUrl,
                is_available: true
            }]);
            
        if (insertError) throw insertError;
        
        closeMenuModal();
        loadMenuItems();
        
    } catch (err) {
        console.error('Error adding menu item', err);
        alert('Failed to add item: ' + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Item';
    }
});

window.deleteMenuItem = async function(id) {
    if(!confirm('Are you sure you want to delete this item?')) return;
    
    try {
        const { error } = await supabaseClient
            .from('menu_items')
            .delete()
            .eq('id', id);
            
        if (error) throw error;
        loadMenuItems();
    } catch (err) {
        console.error('Error deleting', err);
        alert('Failed to delete item');
    }
}

// --- SETTINGS MANAGEMENT ---
async function loadSettings() {
    // Only basic toggle implementation for demonstration
    try {
        const { data, error } = await supabaseClient.from('settings').select('*').limit(1).single();
        if (error) throw error;
        
        if (data && data.payment_methods) {
            document.getElementById('setting-online-payment').checked = data.payment_methods.online;
        }
    } catch(err) {
        console.log(err);
    }
}

window.toggleOnlinePayment = async function(e) {
    try {
        const isEnabled = e.target.checked;
        const { data } = await supabaseClient.from('settings').select('id, payment_methods').limit(1).single();
        
        if (data) {
            const newMethods = { ...data.payment_methods, online: isEnabled };
            await supabaseClient.from('settings').update({ payment_methods: newMethods }).eq('id', data.id);
        }
    } catch (err) {
        console.error(err);
        alert('Failed to update setting');
    }
}

// Handle Logo Upload
document.addEventListener('DOMContentLoaded', () => {
    const logoUploadForm = document.getElementById('logo-upload-form');
    if (logoUploadForm) {
        logoUploadForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fileInput = document.getElementById('logo-image');
            const statusDiv = document.getElementById('logo-upload-status');
            const submitBtn = e.target.querySelector('button[type="submit"]');

            if (fileInput.files.length === 0) return;

            submitBtn.disabled = true;
            submitBtn.textContent = 'Uploading...';
            statusDiv.textContent = '';

            try {
                const file = fileInput.files[0];
                const fileExt = file.name.split('.').pop();
                const fileName = `logo_${Date.now()}.${fileExt}`;
                
                const { error: uploadError } = await supabaseClient.storage
                    .from('menu-images')
                    .upload(fileName, file);
                    
                if (uploadError) throw uploadError;
                
                const { data } = supabaseClient.storage
                    .from('menu-images')
                    .getPublicUrl(fileName);
                    
                const logoUrl = data.publicUrl;

                const { data: settingsData } = await supabaseClient.from('settings').select('id').limit(1).single();
                if (settingsData) {
                    await supabaseClient.from('settings').update({ logo_url: logoUrl }).eq('id', settingsData.id);
                } else {
                    await supabaseClient.from('settings').insert([{ logo_url: logoUrl }]);
                }

                statusDiv.textContent = 'Logo successfully updated! Refresh the public site to see changes.';
                statusDiv.style.color = 'var(--success-color)';
                fileInput.value = '';

            } catch (err) {
                console.error('Logo upload error:', err);
                statusDiv.textContent = 'Failed to upload logo: ' + err.message;
                statusDiv.style.color = 'var(--primary-color)';
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Upload Logo';
            }
        });
    }
});

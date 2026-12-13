
const API_URL = 'https://royal-bites-adminpage-api.onrender.com/api';

// ================================
// CUSTOM MODAL AND NOTIFICATION
// ================================

// Add modal styles
const customStyles = document.createElement('style');

customStyles.textContent = `
    .delivery-modal {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.78);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 20000;
        padding: 20px;
        opacity: 0;
        visibility: hidden;
        transition: 0.25s ease;
    }

    .delivery-modal.active {
        opacity: 1;
        visibility: visible;
    }

    .delivery-modal-content {
        width: 100%;
        max-width: 400px;
        padding: 32px;
        background: #111;
        border: 1px solid rgba(212,175,55,0.3);
        border-radius: 12px;
        text-align: center;
        transform: translateY(15px);
        transition: 0.25s ease;
    }

    .delivery-modal.active .delivery-modal-content {
        transform: translateY(0);
    }

    .delivery-modal-icon {
        width: 65px;
        height: 65px;
        margin: 0 auto 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(212,175,55,0.12);
        border-radius: 50%;
        color: #D4AF37;
        font-size: 25px;
    }

    .delivery-modal-content h2 {
        color: #F1D889;
        font-family: 'Playfair Display', serif;
        font-size: 24px;
        margin-bottom: 12px;
    }

    .delivery-modal-content p {
        color: #aaa;
        font-size: 14px;
        line-height: 1.7;
    }

    .delivery-modal-actions {
        display: flex;
        gap: 12px;
        margin-top: 27px;
    }

    .delivery-modal-actions button {
        flex: 1;
        padding: 12px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: 0.2s;
    }

    .delivery-cancel {
        background: transparent;
        border: 1px solid #444;
        color: #ddd;
    }

    .delivery-cancel:hover {
        background: #252525;
    }

    .delivery-confirm {
        background: #D4AF37;
        border: 1px solid #D4AF37;
        color: #080808;
    }

    .delivery-confirm:hover {
        background: #F1D889;
    }

    .delivery-confirm:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    .custom-notification {
        position: fixed;
        top: 25px;
        right: 25px;
        z-index: 21000;
        display: flex;
        align-items: center;
        gap: 13px;
        min-width: 280px;
        max-width: 380px;
        padding: 16px 20px;
        background: #151515;
        color: #F7F2E8;
        border: 1px solid rgba(212,175,55,0.3);
        border-left: 4px solid #D4AF37;
        border-radius: 9px;
        box-shadow: 0 10px 35px rgba(0,0,0,0.5);
        opacity: 0;
        visibility: hidden;
        transform: translateX(30px);
        transition: 0.3s ease;
    }

    .custom-notification.show {
        opacity: 1;
        visibility: visible;
        transform: translateX(0);
    }

    .custom-notification i {
        color: #D4AF37;
        font-size: 21px;
    }

    .custom-notification span {
        font-size: 14px;
        line-height: 1.5;
    }

    @media(max-width: 500px) {
        .custom-notification {
            left: 15px;
            right: 15px;
            min-width: auto;
        }
    }
`;

document.head.appendChild(customStyles);


// Create confirmation modal
const deliveryModal = document.createElement('div');

deliveryModal.className = 'delivery-modal';

deliveryModal.innerHTML = `
    <div class="delivery-modal-content">

        <div class="delivery-modal-icon">
            <i class="fas fa-truck"></i>
        </div>

        <h2>Confirm Delivery</h2>

        <p>
            Are you sure this order has been delivered?
            Please confirm to update the order status.
        </p>

        <div class="delivery-modal-actions">

            <button type="button" class="delivery-cancel">
                Cancel
            </button>

            <button type="button" class="delivery-confirm">
                Confirm Delivery
            </button>

        </div>

    </div>
`;

document.body.appendChild(deliveryModal);


// Create notification
let notification = document.getElementById('customNotification');

if (!notification) {
    notification = document.createElement('div');
    notification.id = 'customNotification';
    notification.className = 'custom-notification';

    notification.innerHTML = `
        <i class="fas fa-check-circle" id="notificationIcon"></i>
        <span id="notificationText"></span>
    `;

    document.body.appendChild(notification);
}

const notificationText =
    notification.querySelector('#notificationText');

const notificationIcon =
    notification.querySelector('#notificationIcon');

let notificationTimer;

function showNotification(message, type = 'success') {

    notificationText.textContent = message;

    notificationIcon.className = type === 'error'
        ? 'fas fa-exclamation-circle'
        : 'fas fa-check-circle';

    const notificationColor = type === 'error'
        ? '#ff6b6b'
        : '#D4AF37';

    notification.style.borderLeftColor = notificationColor;
    notificationIcon.style.color = notificationColor;

    notification.classList.add('show');

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}


// ================================
// API RESPONSE HANDLER
// ================================

async function getResponseData(response) {

    const responseText = await response.text();

    console.log('API Status:', response.status);
    console.log('API Response:', responseText);

    try {
        return JSON.parse(responseText);
    } catch {
        throw new Error(
            'Server returned HTML instead of JSON. Check the API URL and server.'
        );
    }
}


// ================================
// ADMIN LOGIN
// ================================

const togglePassword = document.getElementById('togglePassword');
const passwordInput = document.getElementById('adminPassword');

if (togglePassword && passwordInput) {

    togglePassword.addEventListener('click', () => {

        const isPassword = passwordInput.type === 'password';

        passwordInput.type = isPassword ? 'text' : 'password';

        togglePassword.classList.toggle('fa-eye');
        togglePassword.classList.toggle('fa-eye-slash');

    });
}


function showLoginMessage(message, type = 'error') {

    const messageElement = document.getElementById('loginMessage');

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.style.color =
        type === 'success' ? '#D4AF37' : '#ff6b6b';
}


const adminLoginForm = document.getElementById('adminLoginForm');

if (adminLoginForm) {

    adminLoginForm.addEventListener('submit', async (event) => {

        event.preventDefault();

        const email = document.getElementById('adminEmail').value.trim();
        const password = passwordInput.value;
        const loginButton = document.getElementById('loginButton');

        loginButton.disabled = true;
        loginButton.textContent = 'Signing in...';

        try {

            const response = await fetch(`${API_URL}/admin/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await getResponseData(response);

            if (!response.ok) {
                throw new Error(data.message || 'Admin login failed.');
            }

            if (!data.token) {
                throw new Error('Authentication token was not received.');
            }

            sessionStorage.setItem('adminToken', data.token);

            showLoginMessage('Login successful!', 'success');

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 800);

        } catch (error) {

            showLoginMessage(error.message);
            console.error('Login Error:', error);

        } finally {

            loginButton.disabled = false;

            loginButton.innerHTML =
                'Sign In <i class="fas fa-arrow-right"></i>';

        }

    });
}


// ================================
// FETCH AND DISPLAY ORDERS
// ================================

async function loadAdminOrders() {

    const token = sessionStorage.getItem('adminToken');
    const ordersTable = document.getElementById('ordersTable');

    if (!ordersTable) return;

    if (!token) {
        window.location.href = 'admin-login.html';
        return;
    }

    ordersTable.innerHTML = `
        <tr>
            <td colspan="9" class="empty-table">
                Loading orders...
            </td>
        </tr>
    `;

    try {

        const response = await fetch(`${API_URL}/admin/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await getResponseData(response);

        if (!response.ok) {
            throw new Error(data.message || 'Unable to load orders.');
        }

        const orders = data.orders || [];

        // Total Orders
        document.getElementById('totalOrders').textContent =
            orders.length;

        // Total Earnings
        const totalEarnings = orders.reduce((sum, order) => {

            if (order.paymentStatus === 'Paid') {
                return sum + Number(order.total || 0);
            }

            return sum;

        }, 0);

        document.getElementById('totalRevenue').textContent =
            '₹' + totalEarnings.toLocaleString('en-IN');

        if (orders.length === 0) {

            ordersTable.innerHTML = `
                <tr>
                    <td colspan="9" class="empty-table">
                        No orders found.
                    </td>
                </tr>
            `;

            return;
        }

        ordersTable.innerHTML = orders.map(order => {

            const customerName =
                order.userId?.name || 'Unknown Customer';

            const customerAddress =
                order.userId?.address || 'Address not available';

            // Food Items
            const foodItems = Array.isArray(order.items)
                ? order.items.map(item => `
                    <div class="order-food-item">
                        ${escapeHTML(item.name || 'Food')}
                        <span>× ${Number(item.quantity || 1)}</span>
                    </div>
                `).join('')
                : 'No items';

            // Order Date
            const orderDate = order.date
                ? new Date(order.date).toLocaleDateString('en-IN')
                : 'N/A';

            return `
                <tr>

                    <td>${escapeHTML(order.orderId)}</td>

                    <td>${escapeHTML(customerName)}</td>

                    <td>${escapeHTML(customerAddress)}</td>

                    <td>${foodItems}</td>

                    <td>${orderDate}</td>

                    <td>
                        ₹${Number(order.total || 0).toLocaleString('en-IN')}
                    </td>

                    <td>${escapeHTML(order.paymentStatus)}</td>

                    <td>${escapeHTML(order.status)}</td>

                    <td>
                        ${
                            order.status === 'Processing'
                            ? `
                                <button
                                    class="deliver-btn"
                                    data-id="${escapeHTML(order._id)}"
                                    type="button">
                                    Mark Delivered
                                </button>
                            `
                            : order.status === 'Delivered'
                                ? '<span class="delivered-label">Delivered</span>'
                                : '—'
                        }
                    </td>

                </tr>
            `;

        }).join('');

    } catch (error) {

        console.error('Loading Orders Error:', error);

        ordersTable.innerHTML = `
            <tr>
                <td colspan="9" class="empty-table">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// ================================
// PREVENT HTML INJECTION
// ================================

function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);

}


// ================================
// DASHBOARD INITIALIZATION
// ================================

if (document.getElementById('ordersTable')) {

    loadAdminOrders();

    document.getElementById('refreshOrders')
        ?.addEventListener('click', loadAdminOrders);

}


// ================================
// DELIVERY CONFIRMATION
// ================================

let selectedDeliveryButton = null;

const cancelDeliveryButton =
    deliveryModal.querySelector('.delivery-cancel');

const confirmDeliveryButton =
    deliveryModal.querySelector('.delivery-confirm');


function openDeliveryModal(button) {

    selectedDeliveryButton = button;

    deliveryModal.classList.add('active');

}


function closeDeliveryModal() {

    deliveryModal.classList.remove('active');

    selectedDeliveryButton = null;

    confirmDeliveryButton.disabled = false;

    confirmDeliveryButton.textContent = 'Confirm Delivery';

}


// Cancel button
cancelDeliveryButton.addEventListener('click', closeDeliveryModal);


// Close when clicking outside the modal
deliveryModal.addEventListener('click', (event) => {

    if (event.target === deliveryModal) {
        closeDeliveryModal();
    }

});


// Escape key closes modal
document.addEventListener('keydown', (event) => {

    if (
        event.key === 'Escape' &&
        deliveryModal.classList.contains('active')
    ) {
        closeDeliveryModal();
    }

});


// Click Mark Delivered
document.getElementById('ordersTable')
    ?.addEventListener('click', (event) => {

        const button = event.target.closest('.deliver-btn');

        if (!button) return;

        const token = sessionStorage.getItem('adminToken');

        if (!token) {
            window.location.href = 'admin-login.html';
            return;
        }

        openDeliveryModal(button);

    });


// Confirm Delivery
confirmDeliveryButton.addEventListener('click', async () => {

    const button = selectedDeliveryButton;

    if (!button) return;

    const orderId = button.dataset.id;
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
        window.location.href = 'admin-login.html';
        return;
    }

    confirmDeliveryButton.disabled = true;
    confirmDeliveryButton.textContent = 'Updating...';

    button.disabled = true;
    button.textContent = 'Updating...';

    try {

        const response = await fetch(
            `${API_URL}/admin/orders/${encodeURIComponent(orderId)}/deliver`,
            {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }
        );

        const data = await getResponseData(response);

        if (!response.ok) {
            throw new Error(data.message || 'Unable to update order.');
        }

        // Verify server response
        if (data.order?.status !== 'Delivered') {
            throw new Error('Order status was not updated.');
        }

        // Close confirmation popup
        closeDeliveryModal();

        // Reload orders from MongoDB
        await loadAdminOrders();

        // Show success notification
        showNotification(
            'Order successfully marked as delivered!',
            'success'
        );

    } catch (error) {

        console.error('Delivery Error:', error);

        closeDeliveryModal();

        button.disabled = false;
        button.textContent = 'Mark Delivered';

        showNotification(error.message, 'error');

    }

});


// ================================
// ADMIN LOGOUT
// ================================

document.getElementById('adminLogout')
    ?.addEventListener('click', () => {

        sessionStorage.removeItem('adminToken');

        window.location.href = 'admin-login.html';

    });

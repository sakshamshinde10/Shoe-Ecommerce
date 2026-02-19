// ======================= CART FUNCTIONALITY =======================

// Initialize cart
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Add item to cart
function addToCart(productId, name, price, image, size, quantity) {
    if (!currentUser) {
        alert('Please login to add items to cart.');
        window.location.href = 'account.html';
        return;
    }
    const existingItem = cart.find(item => item.id === productId && item.size === size);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: productId,
            name: name,
            price: parseFloat(price.replace('₹', '')),
            image: image,
            size: size,
            quantity: quantity
        });
    }
    saveCart();
    updateCartCounter();
    alert('Item added to cart!');
}

// Save cart
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Update counter
function updateCartCounter() {
    const counter = document.getElementById('cart-counter');
    if (counter) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        counter.textContent = totalItems;
        counter.style.display = totalItems > 0 ? 'inline' : 'none';
    }
}

// Display cart items
function displayCart() {
    const cartTable = document.querySelector('.cart-page table tbody');
    const totalPriceTable = document.querySelector('.total-price table tbody');
    if (!cartTable || !totalPriceTable) return;

    cartTable.innerHTML = '';
    let subtotal = 0;

    cart.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="cart-info">
                    <img src="${item.image}">
                    <div>
                        <p>${item.name}</p>
                        <small>Price: ₹${item.price.toFixed(2)}</small><br>
                        <small>Size: ${item.size}</small><br>
                        <a href="#" onclick="removeFromCart('${item.id}', '${item.size}')">Remove</a>
                    </div>
                </div>
            </td>
            <td><input type="number" min="1" value="${item.quantity}" onchange="updateQuantity('${item.id}', '${item.size}', this.value)"></td>
            <td>₹${(item.price * item.quantity).toFixed(2)}</td>
        `;
        cartTable.appendChild(row);
        subtotal += item.price * item.quantity;
    });

    const tax = subtotal * 0.175;
    const total = subtotal + tax;

    totalPriceTable.innerHTML = `
        <tr><td>Subtotal</td><td>₹${subtotal.toFixed(2)}</td></tr>
        <tr><td>Tax</td><td>₹${tax.toFixed(2)}</td></tr>
        <tr><td>Total</td><td>₹${total.toFixed(2)}</td></tr>
    `;
}

// Remove from cart
function removeFromCart(productId, size) {
    cart = cart.filter(item => !(item.id === productId && item.size === size));
    saveCart();
    displayCart();
}

// Update quantity
function updateQuantity(productId, size, quantity) {
    const item = cart.find(item => item.id === productId && item.size === size);
    if (item) {
        const newQuantity = Math.max(1, parseInt(quantity) || 1);
        item.quantity = newQuantity;
        if (newQuantity <= 0) {
            removeFromCart(productId, size);
        } else {
            saveCart();
            displayCart();
        }
    }
}

// ======================= PRODUCT VIEW FUNCTION =======================

// Store selected product in localStorage and open details page
function viewProduct(name, price, image) {
    const product = { name, price, image };
    localStorage.setItem("selectedProduct", JSON.stringify(product));
    window.location.href = "products-details.html";
}

// ======================= USER AUTHENTICATION =======================

let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

// Register user
async function registerUser(name, email, password, street, city, state, zipcode, country) {
    try {
        const response = await fetch('http://localhost:3001/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password, street, city, state, zipcode, country })
        });
        const result = await response.json();
        if (response.ok) {
            alert('Registration successful! Please login.');
            return true;
        } else {
            alert(result.error);
            return false;
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed. Please try again.');
        return false;
    }
}

// Login user
async function loginUser(email, password) {
    try {
        const response = await fetch('http://localhost:3001/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        const result = await response.json();
        if (response.ok) {
            currentUser = result.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            alert(`Welcome back, ${currentUser.name}!`);
            updateAuthUI();
            return true;
        } else {
            alert(result.error);
            return false;
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again.');
        return false;
    }
}

// Logout user
function logoutUser() {
    if (!currentUser) {
        alert('Please login first.');
        return;
    }
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateAuthUI();
    alert('Logged out successfully.');
}

// Update UI based on authentication status
function updateAuthUI() {
    const accountLink = document.querySelector('nav ul li a[href="account.html"]');
    if (currentUser) {
        accountLink.textContent = `Hi, ${currentUser.name}`;
    } else {
        accountLink.textContent = 'Account';
    }
}

// ======================= ORDER FUNCTIONALITY =======================

// Checkout and place order
async function checkout() {
    if (!currentUser) {
        alert('Please login to place an order.');
        window.location.href = 'account.html';
        return;
    }

    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.175;
    const total = subtotal + tax;

    try {
        const response = await fetch('http://localhost:3001/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: currentUser.id,
                items: cart,
                total: total
            })
        });

        if (response.ok) {
            const result = await response.json();
            alert(`Order placed successfully! Order ID: ${result.orderId}`);
            cart = [];
            saveCart();
            updateCartCounter();
            displayCart();
        } else {
            const error = await response.json();
            alert(error.error || 'Failed to place order. Please try again.');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        alert('Error placing order. Please check your connection.');
    }
}

// ======================= ORDER VIEWING =======================

// Load and display orders
async function loadOrders(status = '') {
    try {
        const url = status ? `http://localhost:3001/api/orders?status=${status}` : 'http://localhost:3001/api/orders';
        const response = await fetch(url);
        if (response.ok) {
            const orders = await response.json();
            displayOrders(orders);
        } else {
            document.getElementById('orders-container').innerHTML = '<p>Failed to load orders.</p>';
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        document.getElementById('orders-container').innerHTML = '<p>Error loading orders. Please check your connection.</p>';
    }
}

// Display orders
function displayOrders(orders) {
    const container = document.getElementById('orders-container');
    if (!container) return;

    if (orders.length === 0) {
        container.innerHTML = '<p>No orders found.</p>';
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <h3>Order ID: ${order.id}</h3>
                <span class="order-status ${order.status}">${order.status}</span>
                <p>Order Date: ${new Date(order.orderDate).toLocaleDateString()}</p>
                ${order.userName ? `<p>User: ${order.userName}</p>` : ''}
            </div>
            <div class="order-items">
                ${JSON.parse(order.items).map(item => `
                    <div class="order-item">
                        <img src="${item.image}" alt="${item.name}">
                        <div class="item-details">
                            <p>${item.name}</p>
                            <small>Size: ${item.size} | Quantity: ${item.quantity}</small>
                            <p>₹${(item.price * item.quantity).toFixed(2)}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="order-total">
                <strong>Total: ₹${order.total.toFixed(2)}</strong>
                ${order.status === 'pending' ? `<button class="deliver-btn" onclick="markAsDelivered(${order.id})">Mark as Delivered</button>` : ''}
            </div>
        </div>
    `).join('');
}

// Mark as delivered
async function markAsDelivered(orderId) {
    try {
        const response = await fetch(`http://localhost:3001/api/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: 'delivered' })
        });
        if (response.ok) {
            alert('Order marked as delivered!');
            loadOrders(); // Reload orders
        } else {
            alert('Failed to update order status.');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Error updating order status.');
    }
}

// Filter orders
function filterOrders(status) {
    loadOrders(status);
}

// ======================= INITIALIZATION =======================
document.addEventListener('DOMContentLoaded', function() {
    // Migrate old cart items to include size if missing
    cart = cart.map(item => ({
        ...item,
        size: item.size || 'N/A'
    }));
    saveCart();

    updateCartCounter();
    updateAuthUI();
    if (document.querySelector('.cart-page')) {
        displayCart();
    }
});

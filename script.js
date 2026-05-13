// Global State
let allProducts = [];
let currentCategory = 'All';
let cart = [];
let favorites = JSON.parse(localStorage.getItem('nk_favorites') || '[]');
let orderHistory = JSON.parse(localStorage.getItem('nk_orderHistory') || '[]');
let selectedProductForModal = null;
let isAdmin = sessionStorage.getItem('isAdmin') === 'true';
let deferredInstallPrompt = null;

// DOM Elements
const productsGrid = document.getElementById('productsGrid');
const loadingIndicator = document.getElementById('loadingIndicator');
const categoryFilters = document.getElementById('categoryFilters');
const searchInput = document.getElementById('searchInput');
const sectionTitle = document.getElementById('sectionTitle');
const productCount = document.getElementById('productCount');

// Cart DOM Elements
const cartToggle = document.getElementById('cartToggle');
const cartOverlay = document.getElementById('cartOverlay');
const cartSidebar = document.getElementById('cartSidebar');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsContainer = document.getElementById('cartItems');
const cartBadge = document.getElementById('cartBadge');
const cartTotalValue = document.getElementById('cartTotalValue');
const cartItemCount = document.getElementById('cartItemCount');

// Modal Elements
const packetModal = document.getElementById('packetModal');
const packetModalOverlay = document.getElementById('packetModalOverlay');
const closePacketBtn = document.getElementById('closePacketBtn');
const packetOptionsContainer = document.getElementById('packetOptions');
const modalProductName = document.getElementById('modalProductName');
const modalProductImage = document.getElementById('modalProductImage');
const modalProductCategory = document.getElementById('modalProductCategory');
const modalBasePrice = document.getElementById('modalBasePrice');

// Admin Elements
const adminModal = document.getElementById('adminModal');
const adminModalOverlay = document.getElementById('adminModalOverlay');
const closeAdminBtn = document.getElementById('closeAdminBtn');
const adminForm = document.getElementById('adminForm');
const ownerAvatar = document.querySelector('.owner-avatar');
const adminDownloadBtn = document.getElementById('adminDownloadBtn');

// Dashboard Elements
const dashboardModal = document.getElementById('dashboardModal');
const dashboardModalOverlay = document.getElementById('dashboardModalOverlay');
const closeDashboardBtn = document.getElementById('closeDashboardBtn');
const dashboardList = document.getElementById('dashboardList');
const dashboardSearch = document.getElementById('dashboardSearch');
const dashTotalCount = document.getElementById('dashTotalCount');
const dashDownloadBtn = document.getElementById('dashDownloadBtn');

// About Elements
const aboutModal = document.getElementById('aboutModal');
const aboutModalOverlay = document.getElementById('aboutModalOverlay');
const closeAboutBtn = document.getElementById('closeAboutBtn');

// Contact Elements
const contactModal = document.getElementById('contactModal');
const contactModalOverlay = document.getElementById('contactModalOverlay');
const closeContactBtn = document.getElementById('closeContactBtn');

// Toast
const toastContainer = document.getElementById('toastContainer');

// Initialize App
async function init() {
    setupEventListeners();
    if (isAdmin) showAdminBadge();
    await fetchProducts();
    loadCartFromStorage();

    // iOS Navbar scroll effect
    const nav = document.getElementById('mainNav');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 30) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    });
}

// Show Toast Notification
function showToast(message, icon = 'fa-check-circle') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> ${message}`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// Fetch Products Data
async function fetchProducts() {
    try {
        const savedProducts = localStorage.getItem('kamal_store_products');
        if (savedProducts) {
            allProducts = JSON.parse(savedProducts);
            console.log("Loaded products from localStorage");
        } else {
            const timestamp = new Date().getTime();
            const response = await fetch(`products.json?t=${timestamp}`);
            const data = await response.json();
            allProducts = data;
        }
        renderProducts();
        loadingIndicator.style.display = 'none';
    } catch (error) {
        console.error('Error fetching products:', error);
        productsGrid.innerHTML = '<div class="empty-state"><p>Error loading products.</p></div>';
    }
}

// Render Products
function renderProducts() {
    if (!allProducts.length) return;
    let filteredProducts = allProducts;

    if (currentCategory === 'Favorites') {
        filteredProducts = filteredProducts.filter(p => favorites.includes(p.id));
    } else if (currentCategory !== 'All') {
        filteredProducts = filteredProducts.filter(p => p.category === currentCategory);
    }

    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        filteredProducts = filteredProducts.filter(p =>
            p.name.toLowerCase().includes(searchTerm) ||
            p.english_name.toLowerCase().includes(searchTerm) ||
            p.category.toLowerCase().includes(searchTerm)
        );
    }

    // Update header
    sectionTitle.textContent = currentCategory === 'All' ? 'All Products' : currentCategory;
    productCount.textContent = `${filteredProducts.length} items`;

    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = '<div class="empty-state" style="text-align:center;padding:60px 0;color:var(--text-secondary);grid-column:1/-1;"><i class="fa-solid fa-search" style="font-size:2rem;opacity:0.3;margin-bottom:12px;display:block;"></i><p>No products found.</p></div>';
        productsGrid.style.display = 'grid';
        return;
    }

    productsGrid.style.display = 'grid';
    
    let html = '';
    
    html += filteredProducts.map((product, i) => `
        <div class="product-card" style="animation:fadeUp 0.4s ${i * 0.03}s both">
            <div class="image-container">
                <img src="${product.image}" alt="${product.name}" class="product-image" loading="lazy" onerror="this.onerror=null; this.src='https://placehold.co/400x400/16161e/6c5ce7?text=${encodeURIComponent(product.english_name)}';">
                <button class="favorite-btn ${favorites.includes(product.id) ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite(${product.id})" aria-label="Toggle favorite">
                    <i class="fa-${favorites.includes(product.id) ? 'solid' : 'regular'} fa-heart"></i>
                </button>
            </div>
            <div class="product-category">${product.category}</div>
            <h3 class="product-title">${product.name}</h3>
            <div class="product-unit">${product.unit}</div>
            <div class="product-bottom">
                <div class="product-price">₹${product.price}</div>
                <button class="add-to-cart-btn" onclick="handleProductClick(${product.id})" aria-label="Add to cart">
                    <i class="fa-solid fa-plus"></i>
                </button>
            </div>
        </div>
    `).join('');

    productsGrid.innerHTML = html;

    // Inject animation keyframe if not already
    if (!document.getElementById('fadeUpStyle')) {
        const style = document.createElement('style');
        style.id = 'fadeUpStyle';
        style.textContent = '@keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}';
        document.head.appendChild(style);
    }
}

// Event Listeners
function setupEventListeners() {
    categoryFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category;
        renderProducts();
    });

    searchInput.addEventListener('input', () => renderProducts());
    cartToggle.addEventListener('click', openCart);
    closeCartBtn.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
    closePacketBtn.addEventListener('click', closePacketModal);
    packetModalOverlay.addEventListener('click', closePacketModal);

    // Admin Events
    ownerAvatar.addEventListener('click', handleAdminLogin);
    closeAdminBtn.addEventListener('click', closeAdminModal);
    adminModalOverlay.addEventListener('click', closeAdminModal);
    adminForm.addEventListener('submit', saveProduct);
    adminDownloadBtn.addEventListener('click', downloadProductsJson);

    // Dashboard Events
    closeDashboardBtn.addEventListener('click', closeAdminDashboard);
    dashboardModalOverlay.addEventListener('click', closeAdminDashboard);
    dashboardSearch.addEventListener('input', renderAdminDashboard);
    dashDownloadBtn.addEventListener('click', downloadProductsJson);

    // About Events
    closeAboutBtn.addEventListener('click', closeAboutModal);
    aboutModalOverlay.addEventListener('click', closeAboutModal);

    // Contact Events
    closeContactBtn.addEventListener('click', closeContactModal);
    contactModalOverlay.addEventListener('click', closeContactModal);
}

// --- Packet Modal ---
function handleProductClick(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    if (product.packets && product.packets.length > 0) {
        openPacketModal(product);
    } else {
        addToCart(productId);
    }
}

function openPacketModal(product) {
    selectedProductForModal = product;
    modalProductName.textContent = product.name;
    modalProductCategory.textContent = product.category;
    modalBasePrice.textContent = `₹${product.price} / ${product.unit}`;
    modalProductImage.src = product.image;
    modalProductImage.onerror = function() {
        this.src = `https://placehold.co/400x400/16161e/6c5ce7?text=${encodeURIComponent(product.english_name)}`;
    };

    // Packet buttons
    let html = product.packets.map(packet => `
        <div class="packet-option">
            <button class="packet-btn" onclick="selectPacketAndAddToCart('${packet.size}', ${packet.price})">
                <div class="packet-size">${packet.size}</div>
                <div class="packet-price">₹${packet.price}</div>
            </button>
        </div>
    `).join('');

    // Custom option
    let unitOptions = '';
    if (product.customType === 'weight') {
        unitOptions = '<option value="kg">kg</option><option value="g">g</option>';
    } else if (product.customType === 'liquid') {
        unitOptions = '<option value="L">L</option><option value="ml">ml</option>';
    } else if (product.customType === 'cut') {
        unitOptions = '<option value="கட்டு">கட்டு</option>';
    } else {
        unitOptions = '<option value="pc">pc</option>';
    }

    html += `
        <div class="custom-option-section">
            <div class="custom-option-title"><i class="fa-solid fa-sliders"></i> Custom Quantity</div>
            <div class="custom-option-row">
                <input type="number" id="customQtyInput" class="custom-input" placeholder="Enter qty" min="0.1" step="any" oninput="calcCustomPrice()">
                <select id="customUnitSelect" class="custom-select" onchange="calcCustomPrice()">${unitOptions}</select>
                <button onclick="addCustomQuantity()" class="custom-add-btn"><i class="fa-solid fa-cart-plus"></i> Add</button>
            </div>
            <div class="custom-calc-price" id="customCalcPrice"></div>
        </div>
    `;

    packetOptionsContainer.innerHTML = html;
    packetModal.classList.add('open');
    packetModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function calcCustomPrice() {
    if (!selectedProductForModal) return;
    const qty = parseFloat(document.getElementById('customQtyInput').value);
    const unit = document.getElementById('customUnitSelect').value;
    const el = document.getElementById('customCalcPrice');
    if (!qty || qty <= 0) { el.innerHTML = ''; return; }
    const price = computeCustomPrice(qty, unit);
    el.innerHTML = `Estimated: <span>₹${price}</span>`;
}

function computeCustomPrice(qty, unit) {
    const bp = selectedProductForModal.basePrice;
    const bu = selectedProductForModal.baseUnit;
    if (selectedProductForModal.customType === 'weight') {
        let ppk = bu.includes('kg') ? bp : (bp * (1000 / parseInt(bu)));
        return unit === 'kg' ? Math.round(qty * ppk) : Math.round(qty * ppk / 1000);
    } else if (selectedProductForModal.customType === 'liquid') {
        let ppl = (bu.includes('L') && !bu.includes('ml')) ? bp : (bp * (1000 / parseInt(bu)));
        return unit === 'L' ? Math.round(qty * ppl) : Math.round(qty * ppl / 1000);
    }
    return Math.round(qty * bp);
}

function addCustomQuantity() {
    if (!selectedProductForModal) return;
    const qty = parseFloat(document.getElementById('customQtyInput').value);
    const unit = document.getElementById('customUnitSelect').value;
    if (!qty || qty <= 0) { showToast('Please enter a valid quantity', 'fa-exclamation-circle'); return; }
    const price = computeCustomPrice(qty, unit);
    selectPacketAndAddToCart(qty + ' ' + unit, price);
}

function closePacketModal() {
    packetModal.classList.remove('open');
    packetModalOverlay.classList.remove('active');
    document.body.style.overflow = '';
    selectedProductForModal = null;
}

function selectPacketAndAddToCart(size, price) {
    if (!selectedProductForModal) return;
    const existingItem = cart.find(item => item.id === selectedProductForModal.id && item.packetSize === size);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...selectedProductForModal, quantity: 1, price: price, unit: size, packetSize: size });
    }
    updateCartUI();
    saveCartToStorage();
    closePacketModal();
    showToast(`${selectedProductForModal.english_name} (${size}) added!`, 'fa-bag-shopping');
    cartToggle.style.transform = 'scale(1.3)';
    setTimeout(() => cartToggle.style.transform = 'scale(1)', 300);
}

// --- Cart ---
function openCart() {
    cartSidebar.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    cartSidebar.classList.remove('open');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    const existingItem = cart.find(item => item.id === productId && !item.packetSize);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    updateCartUI();
    saveCartToStorage();
    showToast(`${product.english_name} added!`, 'fa-bag-shopping');
    cartToggle.style.transform = 'scale(1.3)';
    setTimeout(() => cartToggle.style.transform = 'scale(1)', 300);
}

function removeFromCart(cartIndex) {
    cart.splice(cartIndex, 1);
    updateCartUI();
    saveCartToStorage();
}

function updateQuantity(cartIndex, change) {
    cart[cartIndex].quantity += change;
    if (cart[cartIndex].quantity <= 0) {
        removeFromCart(cartIndex);
    } else {
        updateCartUI();
        saveCartToStorage();
    }
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalItems;
    cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
    cartItemCount.textContent = `${totalItems} item${totalItems !== 1 ? 's' : ''}`;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `<div class="empty-cart"><i class="fa-solid fa-basket-shopping"></i><p>Your bag is empty.</p></div>`;
        cartTotalValue.textContent = '₹0';
        document.getElementById('checkoutBtn').disabled = true;
        document.getElementById('checkoutBtn').style.opacity = '0.5';
        return;
    }

    document.getElementById('checkoutBtn').disabled = false;
    document.getElementById('checkoutBtn').style.opacity = '1';

    cartItemsContainer.innerHTML = cart.map((item, idx) => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-img" onerror="this.src='https://placehold.co/100x100/16161e/6c5ce7?text=${encodeURIComponent(item.english_name)}'">
            <div class="cart-item-details">
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-price">₹${item.price} <span style="font-size:0.8em;color:var(--text-secondary)">/ ${item.unit}</span></div>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn" onclick="updateQuantity(${idx}, -1)"><i class="fa-solid fa-minus"></i></button>
                <span class="qty-val">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity(${idx}, 1)"><i class="fa-solid fa-plus"></i></button>
            </div>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotalValue.textContent = `₹${total}`;
}

// --- Checkout Logic ---
function placeOrder() {
    if (cart.length === 0) return;
    
    const address = document.getElementById('deliveryAddress').value.trim();
    if (!address) {
        showToast("Please enter your delivery location!", "fa-location-dot");
        document.getElementById('deliveryAddress').focus();
        return;
    }

    const phoneNumber = "918015223290";
    let message = `Hello Mr Kamal, I want to order:\n\n`;
    
    cart.forEach((item, index) => {
        message += `${index + 1}. ${item.name} (${item.unit}) x ${item.quantity} - ₹${item.price * item.quantity}\n`;
    });

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    message += `\n*Total Amount: ₹${total}*\n`;
    message += `*Location:* ${address}\n\n`;
    message += `Please confirm my order. Thank you!`;

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    // Save to order history
    const order = {
        id: Date.now(),
        date: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        items: cart.map(item => ({ name: item.name, unit: item.unit, quantity: item.quantity, price: item.price, id: item.id, packetSize: item.packetSize })),
        total: total,
        address: address
    };
    orderHistory.unshift(order);
    if (orderHistory.length > 50) orderHistory = orderHistory.slice(0, 50);
    localStorage.setItem('nk_orderHistory', JSON.stringify(orderHistory));

    window.open(whatsappUrl, '_blank');
    showToast("Opening WhatsApp...", "fa-brands fa-whatsapp");
}

// --- Admin Logic ---
function handleAdminLogin() {
    if (isAdmin) {
        openAdminDashboard();
        return;
    }
    const password = prompt("Enter Admin Password:");
    if (password === "kamal@123") {
        isAdmin = true;
        sessionStorage.setItem('isAdmin', 'true');
        showToast("Welcome Back, Kamal!", "fa-user-shield");
        showAdminBadge();
        openAdminDashboard();
    } else if (password !== null) {
        showToast("Incorrect Password", "fa-xmark-circle");
    }
}

function openAdminDashboard() {
    dashboardModal.classList.add('open');
    dashboardModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    renderAdminDashboard();
}

function closeAdminDashboard() {
    dashboardModal.classList.remove('open');
    dashboardModalOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

function renderAdminDashboard() {
    const searchTerm = dashboardSearch.value.toLowerCase().trim();
    let filtered = allProducts;
    if (searchTerm) {
        filtered = allProducts.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            p.english_name.toLowerCase().includes(searchTerm)
        );
    }

    dashTotalCount.textContent = allProducts.length;

    if (filtered.length === 0) {
        dashboardList.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-secondary);">No products matching search.</div>';
        return;
    }

    dashboardList.innerHTML = filtered.map(product => `
        <div class="dashboard-item">
            <img src="${product.image}" class="dash-img" onerror="this.src='https://placehold.co/50x50/16161e/6c5ce7?text=${encodeURIComponent(product.english_name[0])}'">
            <div class="dash-info">
                <div class="dash-name">${product.name}</div>
                <div class="dash-meta">${product.category} • ₹${product.price} / ${product.unit}</div>
            </div>
            <div class="dash-controls">
                <button class="dash-btn edit" onclick="openAdminModal(${product.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="dash-btn delete" onclick="deleteProduct(${product.id})"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

function logoutAdmin() {
    if (confirm("Logout from Admin mode?")) {
        isAdmin = false;
        sessionStorage.removeItem('isAdmin');
        showToast("Logged out successfully", "fa-sign-out-alt");
        setTimeout(() => location.reload(), 800);
    }
}

function showAdminBadge() {
    if (document.querySelector('.admin-badge')) return;
    const badge = document.createElement('div');
    badge.className = 'admin-badge';
    badge.style.cursor = 'pointer';
    badge.onclick = openAdminDashboard;
    badge.innerHTML = '<i class="fa-solid fa-unlock"></i> ADMIN DASHBOARD';
    document.body.appendChild(badge);
}

function openAdminModal(productId = null) {
    const title = document.getElementById('adminModalTitle');
    const form = document.getElementById('adminForm');
    form.reset();
    document.getElementById('editProductId').value = '';

    if (productId) {
        const product = allProducts.find(p => p.id === productId);
        if (product) {
            title.textContent = "Edit Product";
            document.getElementById('editProductId').value = product.id;
            document.getElementById('adminCategory').value = product.category;
            document.getElementById('adminNameTa').value = product.name.split(' (')[0];
            document.getElementById('adminNameEn').value = product.english_name;
            document.getElementById('adminPrice').value = product.basePrice || product.price;
            document.getElementById('adminUnit').value = product.baseUnit || product.unit;
            document.getElementById('adminImage').value = product.image;
            document.getElementById('adminCustomType').value = product.customType || 'piece';
        }
    } else {
        title.textContent = "Add New Product";
    }

    adminModal.classList.add('open');
    adminModalOverlay.classList.add('active');
    // Ensure admin modal is above dashboard
    adminModal.style.zIndex = '1100';
    adminModalOverlay.style.zIndex = '1099';
    document.body.style.overflow = 'hidden';
}

function closeAdminModal() {
    adminModal.classList.remove('open');
    adminModalOverlay.classList.remove('active');
    if (!dashboardModal.classList.contains('open')) {
        document.body.style.overflow = '';
    }
}

function saveProduct(e) {
    e.preventDefault();
    const id = document.getElementById('editProductId').value;
    const category = document.getElementById('adminCategory').value;
    const ta = document.getElementById('adminNameTa').value;
    const en = document.getElementById('adminNameEn').value;
    const price = parseInt(document.getElementById('adminPrice').value);
    const unit = document.getElementById('adminUnit').value;
    const image = document.getElementById('adminImage').value;
    const customType = document.getElementById('adminCustomType').value;

    const productData = {
        name: `${ta} (${en})`,
        english_name: en,
        category: category,
        price: price,
        unit: unit,
        image: image,
        description: `Premium quality ${ta} (${en}).`,
        customType: customType,
        basePrice: price,
        baseUnit: unit,
        packets: generatePackets(price, unit, customType)
    };

    if (id) {
        // Update
        const index = allProducts.findIndex(p => p.id == id);
        if (index !== -1) {
            allProducts[index] = { ...allProducts[index], ...productData };
        }
    } else {
        // Create
        const newId = allProducts.length > 0 ? Math.max(...allProducts.map(p => p.id)) + 1 : 1;
        allProducts.unshift({ id: newId, ...productData });
    }

    saveProductsToStorage();
    renderProducts();
    renderAdminDashboard();
    closeAdminModal();
    showToast(id ? "Product Updated" : "Product Added", "fa-save");
}

function generatePackets(price, unit, type) {
    if (type === 'weight') {
        const p250 = Math.round(price / 4);
        const p500 = Math.round(price / 2);
        return [{size:'250g', price:p250}, {size:'500g', price:p500}, {size:unit, price:price}];
    } else if (type === 'piece' || type === 'cut') {
        return [{size:unit, price:price}, {size:`2 ${unit.split(' ')[1] || 'pc'}`, price:price*2}, {size:`3 ${unit.split(' ')[1] || 'pc'}`, price:price*3}];
    }
    return [];
}

function deleteProduct(productId) {
    if (confirm("Are you sure you want to delete this product?")) {
        allProducts = allProducts.filter(p => p.id !== productId);
        saveProductsToStorage();
        renderProducts();
        showToast("Product Deleted", "fa-trash");
    }
}

function saveProductsToStorage() {
    localStorage.setItem('kamal_store_products', JSON.stringify(allProducts));
}

function downloadProductsJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allProducts, null, 4));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "products.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    showToast("JSON Exported! Replace products.json with this file.", "fa-file-download");
}

// Local Storage
function saveCartToStorage() { localStorage.setItem('ooruCart', JSON.stringify(cart)); }
function loadCartFromStorage() {
    const saved = localStorage.getItem('ooruCart');
    if (saved) { try { cart = JSON.parse(saved); updateCartUI(); } catch(e) { cart = []; } }
}

// --- About Logic ---
function openAboutModal() {
    aboutModal.classList.add('open');
    aboutModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAboutModal() {
    aboutModal.classList.remove('open');
    aboutModalOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

// --- Contact Logic ---
function openContactModal() {
    contactModal.classList.add('open');
    contactModalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeContactModal() {
    contactModal.classList.remove('open');
    contactModalOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

// --- Hero Title Rotation Logic ---
const heroAnnouncements = [
    'Freshness delivered<br>to your door.',
    'Up to 15% discount<br>on all products.',
    '15km Free Home<br>Delivery Support'
];
let currentHeroIndex = 0;

function rotateHeroTitle() {
    const el = document.getElementById('heroTitle');
    if (!el) return;
    el.style.opacity = '0';
    el.style.transform = 'translateY(10px)';
    
    setTimeout(() => {
        currentHeroIndex = (currentHeroIndex + 1) % heroAnnouncements.length;
        el.innerHTML = heroAnnouncements[currentHeroIndex];
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
    }, 500);
}

setInterval(rotateHeroTitle, 5000);

// --- Favorites ---
function toggleFavorite(productId) {
    const idx = favorites.indexOf(productId);
    if (idx > -1) {
        favorites.splice(idx, 1);
        showToast('Removed from favorites', 'fa-heart-crack');
    } else {
        favorites.push(productId);
        showToast('Added to favorites!', 'fa-heart');
    }
    localStorage.setItem('nk_favorites', JSON.stringify(favorites));
    renderProducts();
}

// --- Mobile Search ---
function openMobileSearch() {
    const overlay = document.getElementById('mobileSearchOverlay');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('mobileSearchInput').focus(), 100);
    renderMobileSearchResults('');
}

function closeMobileSearch() {
    const overlay = document.getElementById('mobileSearchOverlay');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('mobileSearchInput').value = '';
}

function renderMobileSearchResults(term) {
    const container = document.getElementById('mobileSearchResults');
    if (!term.trim()) {
        // Show popular / recent
        container.innerHTML = '<div style="text-align:center;padding:40px 0;color:var(--text-secondary);"><i class="fa-solid fa-magnifying-glass" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:12px;"></i>Search for products by name</div>';
        return;
    }
    const results = allProducts.filter(p =>
        p.name.toLowerCase().includes(term.toLowerCase()) ||
        p.english_name.toLowerCase().includes(term.toLowerCase()) ||
        p.category.toLowerCase().includes(term.toLowerCase())
    ).slice(0, 20);

    if (results.length === 0) {
        container.innerHTML = '<div style="text-align:center;padding:40px 0;color:var(--text-secondary);">No products found.</div>';
        return;
    }

    container.innerHTML = results.map(p => `
        <div class="mobile-search-item" onclick="closeMobileSearch(); handleProductClick(${p.id})">
            <img src="${p.image}" alt="${p.name}" onerror="this.src='https://placehold.co/100x100/16161e/6c5ce7?text=${encodeURIComponent(p.english_name[0])}'">
            <div class="mobile-search-item-info">
                <div class="mobile-search-item-name">${p.name}</div>
                <div class="mobile-search-item-meta">${p.category} • ${p.unit}</div>
            </div>
            <div class="mobile-search-item-price">₹${p.price}</div>
        </div>
    `).join('');
}

// --- Order History ---
function openOrderHistory() {
    const modal = document.getElementById('orderHistoryModal');
    const overlay = document.getElementById('orderHistoryOverlay');
    modal.classList.add('open');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    renderOrderHistory();
}

function closeOrderHistory() {
    document.getElementById('orderHistoryModal').classList.remove('open');
    document.getElementById('orderHistoryOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

function renderOrderHistory() {
    const container = document.getElementById('orderHistoryList');
    if (orderHistory.length === 0) {
        container.innerHTML = '<div class="empty-cart"><i class="fa-solid fa-receipt"></i><p>No orders yet. Place your first order!</p></div>';
        return;
    }
    container.innerHTML = orderHistory.map(order => `
        <div class="order-history-card">
            <div class="order-card-header">
                <div class="order-date"><i class="fa-solid fa-calendar"></i> ${order.date}</div>
                <div class="order-total-badge">₹${order.total}</div>
            </div>
            <div class="order-items-list">
                ${order.items.map(item => `
                    <div class="order-item-row">
                        <span>${item.name} (${item.unit}) x${item.quantity}</span>
                        <span>₹${item.price * item.quantity}</span>
                    </div>
                `).join('')}
            </div>
            <button class="reorder-btn" onclick="reorder(${order.id})">
                <i class="fa-solid fa-rotate-right"></i> Reorder
            </button>
        </div>
    `).join('');
}

function reorder(orderId) {
    const order = orderHistory.find(o => o.id === orderId);
    if (!order) return;
    order.items.forEach(item => {
        const product = allProducts.find(p => p.id === item.id);
        if (product) {
            const existing = cart.find(c => c.id === item.id && c.packetSize === item.packetSize);
            if (existing) {
                existing.quantity += item.quantity;
            } else {
                cart.push({ ...product, quantity: item.quantity, price: item.price, unit: item.unit, packetSize: item.packetSize });
            }
        }
    });
    updateCartUI();
    saveCartToStorage();
    closeOrderHistory();
    openCart();
    showToast('Items added to cart!', 'fa-rotate-right');
}

// --- Voice Search (Tamil) ---
function startVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showToast('Voice search not supported in this browser', 'fa-microphone-slash');
        return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'ta-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const btn = document.getElementById('voiceSearchBtn');
    btn.classList.add('listening');
    showToast('Listening... speak now', 'fa-microphone');

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        document.getElementById('mobileSearchInput').value = transcript;
        renderMobileSearchResults(transcript);
        btn.classList.remove('listening');
    };
    recognition.onerror = () => {
        btn.classList.remove('listening');
        showToast('Could not understand. Try again.', 'fa-exclamation-circle');
    };
    recognition.onend = () => btn.classList.remove('listening');
    recognition.start();
}

// --- PWA Install ---
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    // Show custom install banner after a delay
    setTimeout(() => {
        if (localStorage.getItem('nk_pwa_dismissed')) return;
        showPWAInstallBanner();
    }, 5000);
});

function showPWAInstallBanner() {
    if (document.querySelector('.pwa-install-banner')) return;
    const banner = document.createElement('div');
    banner.className = 'pwa-install-banner';
    banner.innerHTML = `
        <img src="file.jpg" class="pwa-icon" alt="App Icon">
        <div class="pwa-install-info">
            <strong>Install Namma Kadai</strong>
            <span>Add to home screen for quick access</span>
        </div>
        <button class="pwa-install-btn" onclick="installPWA()">Install</button>
        <button class="pwa-dismiss-btn" onclick="dismissPWA()"><i class="fa-solid fa-xmark"></i></button>
    `;
    document.body.appendChild(banner);
    setTimeout(() => banner.classList.add('show'), 100);
}

function installPWA() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(choice => {
        if (choice.outcome === 'accepted') {
            showToast('App installed successfully!', 'fa-mobile-screen');
        }
        deferredInstallPrompt = null;
        dismissPWA();
    });
}

function dismissPWA() {
    const banner = document.querySelector('.pwa-install-banner');
    if (banner) {
        banner.classList.remove('show');
        setTimeout(() => banner.remove(), 500);
    }
    localStorage.setItem('nk_pwa_dismissed', 'true');
}

// --- Setup Phase 1 Event Listeners ---
function setupPhase1Events() {
    // Mobile Search
    document.getElementById('mobileSearchFab').addEventListener('click', openMobileSearch);
    document.getElementById('closeMobileSearch').addEventListener('click', closeMobileSearch);
    document.getElementById('mobileSearchInput').addEventListener('input', (e) => {
        renderMobileSearchResults(e.target.value);
    });

    // Voice Search
    document.getElementById('voiceSearchBtn').addEventListener('click', startVoiceSearch);

    // Order History
    document.getElementById('closeOrderHistory').addEventListener('click', closeOrderHistory);
    document.getElementById('orderHistoryOverlay').addEventListener('click', closeOrderHistory);
}

// Start
document.addEventListener('DOMContentLoaded', () => {
    init();
    setupPhase1Events();
});

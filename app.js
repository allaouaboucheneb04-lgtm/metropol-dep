import { collection, addDoc, getDocs, onSnapshot, orderBy, query, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { db, STORE_SETTINGS } from './firebase-config.js';

const productsGrid = document.getElementById('productsGrid');
const loadingProducts = document.getElementById('loadingProducts');
const searchInput = document.getElementById('searchInput');
const storeEmailText = document.getElementById('storeEmailText');
storeEmailText.textContent = STORE_SETTINGS.orderEmail;

const openCartBtn = document.getElementById('openCartBtn');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartDrawer = document.getElementById('cartDrawer');
const overlay = document.getElementById('overlay');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const cartTotal = document.getElementById('cartTotal');
const submitOrderBtn = document.getElementById('submitOrderBtn');
const emailOrderBtn = document.getElementById('emailOrderBtn');
const orderMessage = document.getElementById('orderMessage');

const customerName = document.getElementById('customerName');
const customerPhone = document.getElementById('customerPhone');
const customerEmail = document.getElementById('customerEmail');
const customerNotes = document.getElementById('customerNotes');

let allProducts = [];
let cart = [];

function money(value) {
  return Number(value || 0).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
}

function openCart() {
  cartDrawer.classList.add('open');
  overlay.classList.add('show');
}

function closeCart() {
  cartDrawer.classList.remove('open');
  overlay.classList.remove('show');
}

openCartBtn.addEventListener('click', openCart);
closeCartBtn.addEventListener('click', closeCart);
overlay.addEventListener('click', closeCart);

function productVisual(product) {
  if (product.image) {
    return `<img src="${product.image}" alt="${product.name}" class="product-photo">`;
  }
  return `<span>${product.icon || '🛍️'}</span>`;
}

function renderProducts() {
  const term = searchInput.value.trim().toLowerCase();
  const filtered = allProducts.filter(product => {
    const haystack = `${product.name} ${product.category} ${product.description}`.toLowerCase();
    return haystack.includes(term);
  });

  if (!filtered.length) {
    productsGrid.innerHTML = '<div class="empty-cart">Aucun produit trouvé.</div>';
    return;
  }

  productsGrid.innerHTML = filtered.map(product => {
    const outOfStock = Number(product.stock || 0) <= 0;
    return `
      <article class="product-card">
        <div class="product-image ${product.image ? 'has-image' : ''}">${productVisual(product)}</div>
        <div class="product-content">
          <div class="product-meta-row">
            <span class="product-category">${product.category}</span>
            <span class="stock-badge ${outOfStock ? 'out' : ''}">${outOfStock ? 'Rupture' : `${product.stock} en stock`}</span>
          </div>
          <h4>${product.name}</h4>
          <p>${product.description}</p>
          <div class="price-row">
            <span class="price">${money(product.price)}</span>
            <button class="btn btn-gold" ${outOfStock ? 'disabled' : ''} data-add="${product.id}">${outOfStock ? 'Indisponible' : 'Ajouter'}</button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  document.querySelectorAll('[data-add]').forEach(button => {
    button.addEventListener('click', () => addToCart(button.dataset.add));
  });
}

function addToCart(id) {
  const product = allProducts.find(item => item.id === id);
  if (!product || Number(product.stock || 0) <= 0) return;

  const existing = cart.find(item => item.id === id);
  if (existing) {
    if (existing.quantity < Number(product.stock || 0)) {
      existing.quantity += 1;
    }
  } else {
    cart.push({ id: product.id, name: product.name, price: Number(product.price), quantity: 1 });
  }

  renderCart();
  openCart();
}

window.changeQty = (id, delta) => {
  const item = cart.find(product => product.id === id);
  const liveProduct = allProducts.find(product => product.id === id);
  if (!item || !liveProduct) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(product => product.id !== id);
  }
  if (item.quantity > Number(liveProduct.stock || 0)) {
    item.quantity = Number(liveProduct.stock || 0);
  }
  renderCart();
};

function renderCart() {
  if (!cart.length) {
    cartItems.innerHTML = '<div class="empty-cart">Votre panier est vide.</div>';
  } else {
    cartItems.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong>
          <small>${money(item.price)} l’unité</small>
          <div class="qty-row">
            <button onclick="changeQty('${item.id}', -1)">−</button>
            <span>${item.quantity}</span>
            <button onclick="changeQty('${item.id}', 1)">+</button>
          </div>
        </div>
        <strong>${money(item.price * item.quantity)}</strong>
      </div>
    `).join('');
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartTotal.textContent = money(total);
  cartCount.textContent = count;
  updateEmailLink(total);
}

function updateEmailLink(total) {
  if (!cart.length) {
    emailOrderBtn.classList.add('disabled');
    emailOrderBtn.href = '#';
    return;
  }

  const lines = cart.map(item => `- ${item.name} x${item.quantity} = ${money(item.price * item.quantity)}`).join('%0D%0A');
  const subject = encodeURIComponent(`Commande ${STORE_SETTINGS.storeName}`);
  const body = encodeURIComponent(
    `Nom: ${customerName.value || ''}\nTéléphone: ${customerPhone.value || ''}\nEmail: ${customerEmail.value || ''}\n\nProduits:\n${decodeURIComponent(lines)}\n\nTotal: ${money(total)}\n\nNotes: ${customerNotes.value || ''}`
  );

  emailOrderBtn.classList.remove('disabled');
  emailOrderBtn.href = `mailto:${STORE_SETTINGS.orderEmail}?subject=${subject}&body=${body}`;
}

[customerName, customerPhone, customerEmail, customerNotes].forEach(input => {
  input.addEventListener('input', () => updateEmailLink(cart.reduce((sum, item) => sum + item.price * item.quantity, 0)));
});

searchInput.addEventListener('input', renderProducts);

async function submitOrder() {
  orderMessage.textContent = '';
  if (!cart.length) {
    orderMessage.textContent = 'Ajoutez au moins un produit.';
    return;
  }
  if (!customerName.value.trim() || !customerPhone.value.trim()) {
    orderMessage.textContent = 'Entrez au minimum votre nom et téléphone.';
    return;
  }

  submitOrderBtn.disabled = true;
  submitOrderBtn.textContent = 'Envoi en cours...';

  try {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    await addDoc(collection(db, 'orders'), {
      customerName: customerName.value.trim(),
      customerPhone: customerPhone.value.trim(),
      customerEmail: customerEmail.value.trim(),
      notes: customerNotes.value.trim(),
      items: cart,
      total,
      status: 'nouvelle',
      createdAt: serverTimestamp()
    });

    cart = [];
    renderCart();
    customerName.value = '';
    customerPhone.value = '';
    customerEmail.value = '';
    customerNotes.value = '';
    orderMessage.textContent = 'Commande enregistrée avec succès.';
  } catch (error) {
    console.error(error);
    orderMessage.textContent = 'Erreur Firebase. Vérifiez la configuration.';
  } finally {
    submitOrderBtn.disabled = false;
    submitOrderBtn.textContent = 'Envoyer la commande';
  }
}

submitOrderBtn.addEventListener('click', submitOrder);

function attachRealtimeProducts() {
  const productsQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  onSnapshot(productsQuery, (snapshot) => {
    allProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    loadingProducts.style.display = 'none';
    renderProducts();
  }, (error) => {
    console.error(error);
    loadingProducts.textContent = 'Impossible de charger les produits. Vérifiez Firebase.';
  });
}

async function ensureInitialRendering() {
  try {
    const snapshot = await getDocs(collection(db, 'products'));
    if (!snapshot.empty) {
      loadingProducts.style.display = 'none';
    }
  } catch (error) {
    console.error(error);
  }
  attachRealtimeProducts();
}

ensureInitialRendering();
renderCart();

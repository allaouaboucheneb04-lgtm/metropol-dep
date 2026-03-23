import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { auth, db, DEFAULT_PRODUCTS } from './firebase-config.js';

const authCard = document.getElementById('authCard');
const dashboardCard = document.getElementById('dashboardCard');
const loginForm = document.getElementById('loginForm');
const authMessage = document.getElementById('authMessage');
const seedAdminBtn = document.getElementById('seedAdminBtn');
const logoutBtn = document.getElementById('logoutBtn');
const statsGrid = document.getElementById('statsGrid');
const adminProductsTable = document.getElementById('adminProductsTable');
const ordersTable = document.getElementById('ordersTable');
const productMessage = document.getElementById('productMessage');
const productForm = document.getElementById('productForm');
const resetFormBtn = document.getElementById('resetFormBtn');

const productId = document.getElementById('productId');
const productName = document.getElementById('productName');
const productCategory = document.getElementById('productCategory');
const productPrice = document.getElementById('productPrice');
const productStock = document.getElementById('productStock');
const productIcon = document.getElementById('productIcon');
const productImage = document.getElementById('productImage');
const productDescription = document.getElementById('productDescription');

let liveProducts = [];
let liveOrders = [];
let unsubscribeProducts = null;
let unsubscribeOrders = null;

function money(value) {
  return Number(value || 0).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
}

function setAuthView(loggedIn) {
  authCard.classList.toggle('hidden', loggedIn);
  dashboardCard.classList.toggle('hidden', !loggedIn);
}

async function isCurrentUserAdmin(user) {
  if (!user) return false;
  const adminRef = doc(db, 'admins', user.uid);
  const adminSnap = await getDoc(adminRef);
  return adminSnap.exists() && adminSnap.data().active === true;
}

async function seedDefaultProducts() {
  const snapshot = await getDocs(collection(db, 'products'));
  if (!snapshot.empty) return;
  for (const product of DEFAULT_PRODUCTS) {
    await addDoc(collection(db, 'products'), {
      ...product,
      createdAt: serverTimestamp()
    });
  }
}

function renderStats() {
  const totalProducts = liveProducts.length;
  const totalStock = liveProducts.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const totalValue = liveProducts.reduce((sum, product) => sum + Number(product.stock || 0) * Number(product.price || 0), 0);
  const totalOrders = liveOrders.length;

  statsGrid.innerHTML = `
    <div class="stat-card"><span>Produits</span><strong>${totalProducts}</strong></div>
    <div class="stat-card"><span>Inventaire</span><strong>${totalStock}</strong></div>
    <div class="stat-card"><span>Valeur stock</span><strong>${money(totalValue)}</strong></div>
    <div class="stat-card"><span>Commandes</span><strong>${totalOrders}</strong></div>
  `;
}

function renderProductsTable() {
  if (!liveProducts.length) {
    adminProductsTable.innerHTML = '<tr><td colspan="5">Aucun produit.</td></tr>';
    return;
  }
  adminProductsTable.innerHTML = liveProducts.map(product => `
    <tr>
      <td><strong>${product.icon || '🛍️'} ${product.name}</strong><br><small>${product.description || ''}</small></td>
      <td>${product.category}</td>
      <td>${money(product.price)}</td>
      <td>${product.stock}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-outline btn-small" data-edit="${product.id}">Modifier</button>
          <button class="btn btn-outline btn-small danger" data-delete="${product.id}">Supprimer</button>
        </div>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('[data-edit]').forEach(button => {
    button.addEventListener('click', () => fillForm(button.dataset.edit));
  });
  document.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', () => removeProduct(button.dataset.delete));
  });
}

function formatDate(timestamp) {
  const raw = timestamp?.toDate ? timestamp.toDate() : null;
  if (!raw) return '—';
  return raw.toLocaleString('fr-CA');
}

function renderOrdersTable() {
  if (!liveOrders.length) {
    ordersTable.innerHTML = '<tr><td colspan="5">Aucune commande.</td></tr>';
    return;
  }

  ordersTable.innerHTML = liveOrders.map(order => `
    <tr>
      <td><strong>${order.customerName || 'Sans nom'}</strong><br><small>${order.customerPhone || ''}<br>${order.customerEmail || ''}</small></td>
      <td><small>${(order.items || []).map(item => `${item.name} x${item.quantity}`).join('<br>')}<br><br>${formatDate(order.createdAt)}</small></td>
      <td>${money(order.total)}</td>
      <td><span class="stock-badge">${order.status || 'nouvelle'}</span></td>
      <td><button class="btn btn-outline btn-small" data-complete="${order.id}">Marquer traitée</button></td>
    </tr>
  `).join('');

  document.querySelectorAll('[data-complete]').forEach(button => {
    button.addEventListener('click', () => markOrderComplete(button.dataset.complete));
  });
}

function fillForm(id) {
  const product = liveProducts.find(item => item.id === id);
  if (!product) return;
  productId.value = product.id;
  productName.value = product.name || '';
  productCategory.value = product.category || '';
  productPrice.value = product.price || 0;
  productStock.value = product.stock || 0;
  productIcon.value = product.icon || '';
  productImage.value = product.image || '';
  productDescription.value = product.description || '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  productForm.reset();
  productId.value = '';
}

async function removeProduct(id) {
  if (!confirm('Supprimer ce produit ?')) return;
  await deleteDoc(doc(db, 'products', id));
}

async function markOrderComplete(id) {
  await updateDoc(doc(db, 'orders', id), { status: 'traitée' });
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authMessage.textContent = '';
  const email = document.getElementById('adminEmail').value.trim();
  const password = document.getElementById('adminPassword').value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error(error);
    authMessage.textContent = 'Connexion impossible. Vérifiez email, mot de passe et configuration Firebase.';
  }
});

seedAdminBtn.addEventListener('click', async () => {
  authMessage.textContent = '';
  const email = document.getElementById('adminEmail').value.trim();
  const password = document.getElementById('adminPassword').value;
  if (!email || !password) {
    authMessage.textContent = 'Entrez un email et un mot de passe pour créer le premier admin.';
    return;
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'admins', credential.user.uid), {
      email,
      role: 'admin',
      active: true,
      createdAt: serverTimestamp()
    });
    await seedDefaultProducts();
    authMessage.textContent = 'Premier admin créé avec succès.';
  } catch (error) {
    console.error(error);
    authMessage.textContent = 'Création impossible. Si le compte existe déjà, connectez-vous.';
  }
});

logoutBtn.addEventListener('click', async () => {
  await signOut(auth);
});

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  productMessage.textContent = '';

  const payload = {
    name: productName.value.trim(),
    category: productCategory.value.trim(),
    price: Number(productPrice.value || 0),
    stock: Number(productStock.value || 0),
    icon: productIcon.value.trim(),
    image: productImage.value.trim(),
    description: productDescription.value.trim()
  };

  try {
    if (productId.value) {
      await updateDoc(doc(db, 'products', productId.value), payload);
      productMessage.textContent = 'Produit modifié.';
    } else {
      await addDoc(collection(db, 'products'), {
        ...payload,
        createdAt: serverTimestamp()
      });
      productMessage.textContent = 'Produit ajouté.';
    }
    resetForm();
  } catch (error) {
    console.error(error);
    productMessage.textContent = 'Erreur lors de l’enregistrement.';
  }
});

resetFormBtn.addEventListener('click', resetForm);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    setAuthView(false);
    if (unsubscribeProducts) unsubscribeProducts();
    if (unsubscribeOrders) unsubscribeOrders();
    return;
  }

  const allowed = await isCurrentUserAdmin(user);
  if (!allowed) {
    await signOut(auth);
    authMessage.textContent = 'Ce compte n’est pas autorisé comme admin.';
    return;
  }

  setAuthView(true);
  await seedDefaultProducts();

  const productsQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  unsubscribeProducts = onSnapshot(productsQuery, (snapshot) => {
    liveProducts = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    renderStats();
    renderProductsTable();
  });

  const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  unsubscribeOrders = onSnapshot(ordersQuery, (snapshot) => {
    liveOrders = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    renderStats();
    renderOrdersTable();
  });
});

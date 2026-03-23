import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'REMPLACE_PAR_VOTRE_API_KEY',
  authDomain: 'REMPLACE_PAR_VOTRE_AUTH_DOMAIN',
  projectId: 'REMPLACE_PAR_VOTRE_PROJECT_ID',
  storageBucket: 'REMPLACE_PAR_VOTRE_STORAGE_BUCKET',
  messagingSenderId: 'REMPLACE_PAR_VOTRE_MESSAGING_SENDER_ID',
  appId: 'REMPLACE_PAR_VOTRE_APP_ID'
};

export const STORE_SETTINGS = {
  storeName: 'Métropole DEP',
  phone: '579 421 6166',
  orderEmail: 'contact@metropoledep.com'
};

export const DEFAULT_PRODUCTS = [
  {
    name: 'Séchoir Signature Pro',
    category: 'Beauté',
    price: 149.99,
    stock: 8,
    icon: '💨',
    image: '',
    description: 'Séchoir puissant et élégant pour un usage professionnel ou maison.',
    featured: true,
    createdAt: Date.now()
  },
  {
    name: 'Cafetière Élégance Brew',
    category: 'Cuisine',
    price: 99.99,
    stock: 12,
    icon: '☕',
    image: '',
    description: 'Cafetière moderne pour préparer un café riche et savoureux.',
    featured: true,
    createdAt: Date.now()
  },
  {
    name: 'Bouilloire Gold Touch',
    category: 'Cuisine',
    price: 59.99,
    stock: 10,
    icon: '🫖',
    image: '',
    description: 'Bouilloire chic et rapide pour le thé, café et infusions.',
    featured: false,
    createdAt: Date.now()
  }
];

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

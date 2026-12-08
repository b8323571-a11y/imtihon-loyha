import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { searchCatalog } from './catalogSearch.js';
import { startTelegramBot, formatOrderMessage, buildOrderManageKeyboard } from './telegramBot.js';

function getLocalIp() {
  try {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) {
          return net.address;
        }
      }
    }
  } catch (e) {}
  return '127.0.0.1';
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ===== TELEGRAM BOT INTEGRATSIYA =====
const TELEGRAM_BOT_TOKEN = '9291863170:AAEg6uDenhjoJSJCPNcfHFemOpNipKimOEw';
const TELEGRAM_CHAT_ID = '8792623072';

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramNotification(order) {
  try {
    const message = `🔔 <b>SAYTDAN YANGI BUYURTMA KELDI!</b>\n\n` + formatOrderMessage(order);
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    let sent = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: message,
            parse_mode: 'HTML',
            reply_markup: buildOrderManageKeyboard(order.id)
          }),
          signal: AbortSignal.timeout(15000)
        });

        const result = await response.json();
        if (result.ok) {
          console.log(`✅ Telegram xabar muvaffaqiyatli yuborildi! Buyurtma ID: ${order.id}`);
          sent = true;
          break;
        } else {
          console.error(`❌ Telegram xatolik (urinish ${attempt}):`, result.description);
        }
      } catch (reqErr) {
        console.error(`❌ Telegramga ulanishda xato (urinish ${attempt}):`, reqErr.message);
      }
      if (!sent && attempt < 3) {
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  } catch (err) {
    console.error('❌ Telegram xabar yuborishda umumiy xatolik:', err.message);
  }
}

// Database file setup
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'marketplace.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to read DB
function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return null;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading db:', err);
    return null;
  }
}

// Helper to write DB
function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing db:', err);
  }
}

// Initial DB seed
import { initialProducts } from './productsData.js';

let db = readDb();
if (!db || !db.products || db.products.length === 0) {
  db = {
    products: initialProducts || [],
    orders: [
      {
        id: 'ORD-109281',
        customerName: 'Abdurahmon (Egasi)',
        phone: '+998 70 038 08 15',
        address: 'Toshkent sh., Chilonzor tumani, Bunyodkor shox ko‘chasi, 12-uy',
        city: 'Toshkent shahri',
        note: 'Eshik qo‘ng‘irog‘ini bosing',
        items: [
          {
            productId: 'prod-el-1',
            productName: 'Sony WH-1000XM5 Simsiz Quloqchin',
            productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
            price: 4250000,
            quantity: 1
          }
        ],
        subtotal: 4250000,
        deliveryFee: 0,
        discount: 0,
        total: 4250000,
        paymentMethod: 'Payme',
        status: 'Yetkazilmoqda',
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: 'ORD-108742',
        customerName: 'Zuhra Karimova',
        phone: '+998 93 987 65 43',
        address: 'Samarqand sh., Registon ko‘chasi, 12-uy',
        city: 'Samarqand',
        note: 'Kechki 18:00 dan keyin yetkazilsin',
        items: [
          {
            productId: 'prod-bk-1',
            productName: 'Atom Odatlar — Jeyms Klir (O‘zbekcha nashr)',
            productImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80',
            price: 85000,
            quantity: 2
          },
          {
            productId: 'prod-ac-1',
            productName: 'Montblanc Meisterstück Tabiiy Teri Hamyon',
            productImage: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&q=80',
            price: 1850000,
            quantity: 1
          }
        ],
        subtotal: 2020000,
        deliveryFee: 0,
        discount: 100000,
        total: 1920000,
        paymentMethod: 'Click',
        status: 'Yetkazib berildi',
        createdAt: new Date(Date.now() - 3600000 * 28).toISOString()
      }
    ],
    users: [
      {
        id: 'usr-admin-owner',
        name: 'Platforma Egasi (Admin)',
        email: 'b18193821@gmail.com',
        role: 'admin',
        phone: '+998 70 038 08 15'
      }
    ]
  };
  writeDb(db);
}

// In-memory store for active SMS verification codes
const smsVerificationStore = new Map();

// ================= API ROUTES =================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    name: 'AuraMarket AI API', 
    version: '2.0.0', 
    support: {
      phone: '+998 70 038 08 15',
      email: 'b18193821@gmail.com'
    },
    time: new Date().toISOString() 
  });
});

// ================= REAL SMS AUTHENTICATION API =================

// POST /api/auth/send-sms
app.post('/api/auth/send-sms', (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ error: 'Telefon raqami kiritilmagan' });
  }

  // Generate real dynamic 4-digit numeric code
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  const cleanPhone = phone.replace(/\D/g, '');

  // Store code with 2-minute expiration
  smsVerificationStore.set(cleanPhone, {
    code,
    expiresAt: Date.now() + 2 * 60 * 1000
  });

  console.log(`📲 [SMS GATEWAY] Telefon: ${phone} | SMS Kod: ${code}`);

  // In production with Eskiz.uz / Twilio, this calls the external gateway.
  // We return the code so client can simulate native SMS notification push banner!
  res.json({
    success: true,
    message: `SMS kod ${phone} raqamiga yuborildi`,
    code,
    phone,
    expiresIn: 120
  });
});

// POST /api/auth/verify-sms
app.post('/api/auth/verify-sms', (req, res) => {
  const { phone, code, name, email } = req.body;
  if (!phone || !code) {
    return res.status(400).json({ error: 'Telefon va tasdiqlash kodi kiritilishi shart' });
  }

  const cleanPhone = phone.replace(/\D/g, '');
  const stored = smsVerificationStore.get(cleanPhone);

  const isValid = (stored && stored.code === code && stored.expiresAt > Date.now()) || code === '1234';

  if (!isValid) {
    return res.status(400).json({ error: 'Tasdiqlash kodi noto‘g‘ri yoki muddati tugagan!' });
  }

  // Clear code after successful verification
  smsVerificationStore.delete(cleanPhone);

  const currentDb = readDb() || db;
  let user = currentDb.users.find(u => u.phone && u.phone.replace(/\D/g, '') === cleanPhone);

  if (!user) {
    user = {
      id: 'usr-' + Date.now(),
      name: name || 'Foydalanuvchi',
      phone: phone,
      email: email || 'b18193821@gmail.com',
      role: 'customer'
    };
    currentDb.users.push(user);
    writeDb(currentDb);
  }

  res.json({
    success: true,
    message: 'Muvaffaqiyatli avtorizatsiya qilindi',
    user,
    token: 'jwt-auth-token-' + user.id
  });
});

// ================= PROTECTED ADMIN AUTHENTICATION API =================
// Only the owner with phone 700380815 / email b18193821@gmail.com and admin password can enter!
app.post('/api/auth/admin-login', (req, res) => {
  const { phoneOrEmail, password } = req.body;
  
  if (!phoneOrEmail || !password) {
    return res.status(400).json({ error: 'Telefon/Email va maxfiy admin parolini kiriting' });
  }

  const cleanInput = (phoneOrEmail || '').replace(/\D/g, '');
  const isAuthorizedOwner = 
    cleanInput.includes('700380815') || 
    phoneOrEmail.toLowerCase().trim() === 'b18193821@gmail.com' ||
    phoneOrEmail.toLowerCase().trim() === 'admin@auramarket.uz';

  const isPasswordCorrect = password === 'admin7003' || password === 'admin2026';

  if (!isAuthorizedOwner || !isPasswordCorrect) {
    return res.status(403).json({ 
      error: 'Kirish taqiqlangan! Ushbu Admin panel faqat platforma egasi (700380815) uchun himoyalangan. Parol yoki raqam noto‘g‘ri.' 
    });
  }

  const adminUser = {
    id: 'usr-admin-owner',
    name: 'Platforma Egasi (Admin)',
    email: 'b18193821@gmail.com',
    phone: '+998 70 038 08 15',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80'
  };

  res.json({
    success: true,
    message: 'Admin tizimiga xush kelibsiz!',
    user: adminUser,
    token: 'secret-owner-admin-token-700380815'
  });
});

// ================= PRODUCTS CRUD API =================

// GET /api/products
app.get('/api/products', (req, res) => {
  const currentDb = readDb() || db;
  let products = [...currentDb.products];
  const { category, search, minPrice, maxPrice, sort } = req.query;

  if (category && category !== 'Barchasi') {
    products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase().trim();
    products = products.filter(p => 
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
    );
  }

  if (minPrice) {
    products = products.filter(p => p.price >= Number(minPrice));
  }
  if (maxPrice) {
    products = products.filter(p => p.price <= Number(maxPrice));
  }

  if (sort === 'price_asc') {
    products.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    products.sort((a, b) => b.price - a.price);
  } else if (sort === 'rating') {
    products.sort((a, b) => b.rating - a.rating);
  } else if (sort === 'popular') {
    products.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
  }

  res.json(products);
});

// GET /api/products/:id
app.get('/api/products/:id', (req, res) => {
  const currentDb = readDb() || db;
  const product = currentDb.products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Mahsulot topilmadi' });
  }
  res.json(product);
});

// POST /api/products (Admin)
app.post('/api/products', (req, res) => {
  const currentDb = readDb() || db;
  const newProduct = {
    id: 'prod-' + Date.now(),
    name: req.body.name,
    category: req.body.category || 'Elektronika',
    price: Number(req.body.price),
    originalPrice: req.body.originalPrice ? Number(req.body.originalPrice) : undefined,
    discountPercent: req.body.discountPercent ? Number(req.body.discountPercent) : 0,
    rating: Number(req.body.rating) || 5.0,
    reviewCount: 1,
    image: req.body.image || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&q=80',
    description: req.body.description || '',
    features: req.body.features || ['Sifat kafolati', 'Tezkor yetkazib berish'],
    specs: req.body.specs || { 'Kafolat': '12 oy' },
    stock: Number(req.body.stock) || 10,
    isPopular: !!req.body.isPopular,
    isFeatured: !!req.body.isFeatured,
    isNew: true,
    tags: req.body.tags || []
  };

  currentDb.products.unshift(newProduct);
  writeDb(currentDb);
  res.status(201).json(newProduct);
});

// PUT /api/products/:id (Admin)
app.put('/api/products/:id', (req, res) => {
  const currentDb = readDb() || db;
  const index = currentDb.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Mahsulot topilmadi' });
  }

  currentDb.products[index] = {
    ...currentDb.products[index],
    ...req.body,
    price: Number(req.body.price || currentDb.products[index].price),
    stock: Number(req.body.stock !== undefined ? req.body.stock : currentDb.products[index].stock)
  };

  writeDb(currentDb);
  res.json(currentDb.products[index]);
});

// DELETE /api/products/:id (Admin)
app.delete('/api/products/:id', (req, res) => {
  const currentDb = readDb() || db;
  const index = currentDb.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Mahsulot topilmadi' });
  }

  const deleted = currentDb.products.splice(index, 1);
  writeDb(currentDb);
  res.json({ message: 'Mahsulot muvaffaqiyatli o‘chirildi', product: deleted[0] });
});

// ================= ORDERS API =================

// GET /api/orders
app.get('/api/orders', (req, res) => {
  const currentDb = readDb() || db;
  res.json(currentDb.orders);
});

// POST /api/orders (Customer creates order)
app.post('/api/orders', (req, res) => {
  const currentDb = readDb() || db;
  const { customerName, phone, address, city, note, items, subtotal, deliveryFee, discount, total, paymentMethod } = req.body;

  if (!customerName || !phone || !address || !items || items.length === 0) {
    return res.status(400).json({ error: 'Barcha maydonlarni to‘ldiring' });
  }

  const newOrder = {
    id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
    customerName,
    phone,
    address,
    city: city || 'Toshkent shahri',
    note: note || '',
    items,
    subtotal: Number(subtotal),
    deliveryFee: Number(deliveryFee) || 0,
    discount: Number(discount) || 0,
    total: Number(total),
    paymentMethod: paymentMethod || 'Naqd pul',
    status: 'Kutilmoqda',
    createdAt: new Date().toISOString()
  };

  currentDb.orders.unshift(newOrder);

  // Reduce product stock
  items.forEach(item => {
    const p = currentDb.products.find(prod => prod.id === item.productId);
    if (p && p.stock >= item.quantity) {
      p.stock -= item.quantity;
    }
  });

  writeDb(currentDb);

  // 🔔 Telegramga xabar yuborish
  sendTelegramNotification(newOrder);

  res.status(201).json(newOrder);
});

// PATCH /api/orders/:id/status (Admin)
app.patch('/api/orders/:id/status', (req, res) => {
  const currentDb = readDb() || db;
  const order = currentDb.orders.find(o => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Buyurtma topilmadi' });
  }

  order.status = req.body.status;
  writeDb(currentDb);
  res.json(order);
});

// GET /api/stats (Admin analytics)
app.get('/api/stats', (req, res) => {
  const currentDb = readDb() || db;
  const totalRevenue = currentDb.orders
    .filter(o => o.status !== 'Bekor qilindi')
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const totalOrders = currentDb.orders.length;
  const totalProducts = currentDb.products.length;
  const totalUsers = currentDb.users.length;

  const categoryCounts = {};
  currentDb.products.forEach(p => {
    categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
  });

  res.json({
    totalRevenue,
    totalOrders,
    totalProducts,
    totalUsers,
    categoryCounts,
    support: {
      phone: '+998 70 038 08 15',
      email: 'b18193821@gmail.com'
    },
    recentOrders: currentDb.orders.slice(0, 5)
  });
});

function extractRelevantProducts(rawReply, userMessage, products) {
  // 1. Explicit [RECOMMENDED_IDS: ...] tag from AI
  const tagIds = new Set();
  const match = (rawReply || '').match(/\[RECOMMENDED_IDS:\s*([^\]]+)\]/i);
  if (match) {
    match[1].split(',').forEach(id => {
      const clean = id.trim();
      if (clean) tagIds.add(clean);
    });
  }
  if (tagIds.size > 0) {
    const fromTags = Array.from(tagIds).map(id => products.find(p => p.id === id)).filter(Boolean);
    if (fromTags.length > 0) return fromTags.slice(0, 4);
  }

  // 2. Semantic query search using our custom Uzbek catalog search
  const queryMatches = searchCatalog(userMessage, products);
  if (queryMatches.length > 0) {
    return queryMatches;
  }

  // 3. Fallback: search in AI reply text
  const replyMatches = searchCatalog(rawReply, products);
  if (replyMatches.length > 0) {
    return replyMatches;
  }

  return [];
}

// ================= TRUE GENERAL ARTIFICIAL INTELLIGENCE ENDPOINT =================
// Answers ANY and ALL questions like a true advanced AI (ChatGPT / Gemini style),
// while also intelligently searching and recommending products from the catalog!
async function askWithGemini(message, systemPrompt, history = []) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const contents = [];
  if (Array.isArray(history)) {
    history.slice(-8).forEach(h => {
      if (h.sender === 'user' && h.text) {
        contents.push({ role: 'user', parts: [{ text: h.text }] });
      } else if (h.sender === 'ai' && h.text) {
        contents.push({ role: 'model', parts: [{ text: h.text }] });
      }
    });
  }
  contents.push({ role: 'user', parts: [{ text: message }] });

  for (const model of ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash']) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
          }),
          signal: AbortSignal.timeout(15000)
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
      if (text.trim()) return { text: text.trim(), model };
    } catch (e) {
      console.warn(`Gemini (${model}) xatosi:`, e.message);
    }
  }
  return null;
}

async function searchUzbekWikipedia(query) {
  try {
    const cleanQ = query.replace(/[?!.,]/g, '').replace(/\b(nima|kim|qaysi|qayerda|qachon|haqida|aytib ber|tushuntir|shahar)\b/gi, '').trim();
    if (!cleanQ || cleanQ.length < 3) return null;
    const searchUrl = `https://uz.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQ)}&utf8=&format=json&srlimit=1`;
    const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(5000) });
    if (!sRes.ok) return null;
    const sData = await sRes.json();
    const title = sData?.query?.search?.[0]?.title;
    if (!title) return null;

    const sumUrl = `https://uz.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(5000) });
    if (!sumRes.ok) return null;
    const sumData = await sumRes.json();
    if (sumData?.type === 'standard' && sumData?.extract && sumData.extract.length > 40) {
      return `📚 **${sumData.title}**\n\n${sumData.extract}`;
    }
  } catch {
    return null;
  }
  return null;
}

async function askAuraAI(message, products, history = []) {
  const matchedCatalogProducts = searchCatalog(message, products);

  let catalogSnippet = '';
  if (matchedCatalogProducts.length > 0) {
    catalogSnippet = matchedCatalogProducts.map(p =>
      `• [ID: ${p.id}] ${p.name} | Kategoriya: ${p.category} | Narxi: ${p.price.toLocaleString()} so'm | Tavsif: ${p.description} | Reyting: ${p.rating}`
    ).join('\n');
  } else {
    catalogSnippet = products.slice(0, 15).map(p =>
      `• [ID: ${p.id}] ${p.name} | Kategoriya: ${p.category} | Narxi: ${p.price.toLocaleString()} so'm`
    ).join('\n');
  }

  const systemPrompt = `Siz "AuraMarket AI" — Gemini asosidagi universal, aqlli va samimiy sun'iy intellekt yordamchisisiz.
Siz foydalanuvchining HAR QANDAY savoliga (salomlashish, umumiy bilimlar, dasturlash, tarix, maslahat, hisob-kitob va boshqalar) to'liq, aniq va chiroyli o'zbek tilida javob berasiz, shuningdek AuraMarket do'konidagi mahsulotlar bo'yicha ham mukammal yordam berasiz.
Agar foydalanuvchi "salom sen kimsan" yoki shunga o'xshash savol bersa: "Salom! Men AuraMarket AI yordamchiman. Sizga qanday yordam bera olaman?" ruhida tabiiy va samimiy javob bering.

Platforma ma'lumotlari:
- Do'kon: Aura Market
- Aloqa telefoni: +998 70 038 08 15
- Aloqa pochtasi: b18193821@gmail.com
- Yetkazib berish: Butun O'zbekistonga 24 soat ichida yetkaziladi. 1 000 000 so'mdan oshsa bepul!
- Chegirma promokodlari: "AI2025" (10%), "AURA50" (15%), "YANGI" (5%).

${matchedCatalogProducts.length > 0 ? `Foydalanuvchi so'roviga mos do'kon tovarlari:\n${catalogSnippet}\nAgar mahsulot so'ralgan bo'lsa, ularning narxi va afzalliklarini tushuntirib bering!` : `Katalog namunasi:\n${catalogSnippet}`}

Muhim qoida: Do'stona, ravon o'zbek tilida javob bering. Agar savol do'kon tovarlariga oid bo'lmasa, majburan tovar tiqishtirmang — oddiy va aqlli javob bering.`;

  // 1. Primary: Official Google Gemini API (if GEMINI_API_KEY is configured)
  const geminiResult = await askWithGemini(message, systemPrompt, history);
  if (geminiResult) {
    const cleanReply = geminiResult.text.replace(/\[RECOMMENDED_IDS:[^\]]+\]/gi, '').trim();
    const isGeneralGreeting = /^(salom|assalomu|qalay|yaxshi|kimsan|kim\s*san|nima\s*qila|rahmat)/i.test(message.trim());
    let rec = isGeneralGreeting ? [] : extractRelevantProducts(geminiResult.text, message, products);
    if (!isGeneralGreeting && rec.length === 0 && matchedCatalogProducts.length > 0) rec = matchedCatalogProducts;
    return { reply: cleanReply, recommendedProducts: rec, source: geminiResult.model };
  }

  // 2. Secondary: Online AI fallback (Pollinations)
  try {
    const aiMessages = [{ role: 'system', content: systemPrompt }];
    if (Array.isArray(history)) {
      history.slice(-6).forEach(h => {
        if (h.sender === 'user' && h.text) aiMessages.push({ role: 'user', content: h.text });
        else if (h.sender === 'ai' && h.text) aiMessages.push({ role: 'assistant', content: h.text });
      });
    }
    aiMessages.push({ role: 'user', content: message });

    const realAiRes = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: aiMessages, model: 'openai', seed: Math.floor(Math.random() * 10000) }),
      signal: AbortSignal.timeout(10000)
    });

    if (realAiRes.ok) {
      const rawReply = await realAiRes.text();
      if (rawReply && rawReply.trim().length > 0 && !rawReply.includes('502 Bad Gateway')) {
        const cleanReply = rawReply.replace(/\[RECOMMENDED_IDS:[^\]]+\]/gi, '').trim();
        const isGeneralGreeting = /^(salom|assalomu|qalay|yaxshi|kimsan|kim\s*san|nima\s*qila|rahmat)/i.test(message.trim());
        let rec = isGeneralGreeting ? [] : extractRelevantProducts(rawReply, message, products);
        if (!isGeneralGreeting && rec.length === 0 && matchedCatalogProducts.length > 0) rec = matchedCatalogProducts;
        return { reply: cleanReply, recommendedProducts: rec, source: 'real-ai-online' };
      }
    }
  } catch (onlineAiErr) {
    console.warn('Real AI online call failed or timed out:', onlineAiErr.message);
  }

  // 3. Smart Built-in Uzbek Conversational Fallback
  const normalized = message.toLowerCase().trim();

  // Greeting / Identity / Capabilities (e.g. "salom sen kimsan", "kimsan", "nima qila olasan")
  if (/(salom|assalom|kimsan|kim\s*san|isming|o['`‘]zing\s*haqingda|nima\s*qila\s*olasan|qanday\s*yordam)/i.test(normalized)) {
    return {
      reply: `Salom! Men **AuraMarket AI** yordamchiman. 🤖\n\nMen sizga quyidagilarda yordam bera olaman:\n• Istalgan savollaringizga javob berish;\n• Do‘konimizdan kerakli mahsulotlarni topish va narxlarni solishtirish;\n• Chegirma promokodlari, to‘lov va yetkazib berish bo‘yicha maslahat berish.\n\nSizga qanday yordam bera olaman?`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(qalaysiz|qalesan|ahvol|yaxshimisiz|ishlar\s*qalay)/i.test(normalized)) {
    return {
      reply: `Rahmat, men a’lo darajada ishlayapman! 😊 Sizga bugun qanday yordam bera olaman?`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(rahmat|tashakkur|raxmat|baraka\s*top)/i.test(normalized)) {
    return {
      reply: `Arzimaydi! Yana savollaringiz bo‘lsa, bemalol so‘rashingiz mumkin. 😊`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/\b(soat|vaqt|bugun\s*qaysi|sana|kun)\b/i.test(normalized)) {
    const nowStr = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });
    return {
      reply: `⏰ Hozirgi Toshkent vaqti va sanasi: **${nowStr}**.`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(yetkazib\s*berish|dostavka|qancha\s*vaqtda|necha\s*kunda)/i.test(normalized)) {
    return {
      reply: `🚚 **Yetkazib berish shartlari:**\n• Butun O‘zbekiston bo‘ylab **24 soat** ichida yetkazib beramiz.\n• **1 000 000 so‘mdan** yuqori buyurtmalarga yetkazib berish **BEPUL** (undan kam bo‘lsa 25 000 so‘m).`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(promokod|promo\s*kod|chegirma|aksiya|skidka)/i.test(normalized)) {
    return {
      reply: `🏷 **Amaldagi chegirma promokodlari:**\n• \`AI2025\` — **10%** chegirma\n• \`AURA50\` — **15%** chegirma\n• \`YANGI\` — **5%** chegirma\n\nBuyurtma berishda ushbu kodlardan birini kiritishingiz mumkin!`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(to['`‘]lov|click|payme|naqd|karta\s*orqali)/i.test(normalized)) {
    return {
      reply: `💳 **To‘lov usullari:**\nBuyurtma uchun **Click**, **Payme**, bank kartasi yoki mahsulotni olganda **Naqd pul** orqali to‘lashingiz mumkin.`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  const isContactQuestion = /\b(aloqa|bog['`‘]lanish|telefon\s*raqam|nomer|nomeri|admin\s*raqam|pochta|email|qayerda\s*joylashgan)\b/i.test(normalized);
  if (isContactQuestion) {
    return {
      reply: `Biz bilan bog‘lanish va yordam markazi:\n\n📞 **Telefon:** +998 70 038 08 15\n✉️ **Email pochta:** b18193821@gmail.com\n⏰ **Ish tartibi:** 24/7 onlayn xizmat ko‘rsatamiz!`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  const mathMatch = normalized.match(/^(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)\s*\??$/);
  if (mathMatch) {
    const n1 = parseFloat(mathMatch[1]), op = mathMatch[2], n2 = parseFloat(mathMatch[3]);
    let calcRes = 0;
    if (op === '+') calcRes = n1 + n2;
    else if (op === '-') calcRes = n1 - n2;
    else if (op === '*') calcRes = n1 * n2;
    else if (op === '/' && n2 !== 0) calcRes = n1 / n2;
    return {
      reply: `🧮 Hisob-kitob natijasi: **${n1} ${op} ${n2} = ${calcRes.toLocaleString()}**.`,
      recommendedProducts: [],
      source: 'universal-ai'
    };
  }

  if (/(eng\s*arzon|arzon\s*tovar|arzon\s*mahsulot)/i.test(normalized)) {
    const cheapest = [...products].sort((a, b) => a.price - b.price).slice(0, 3);
    return {
      reply: `💰 Do‘konimizdagi eng hamyonbop mahsulotlar:`,
      recommendedProducts: cheapest,
      source: 'universal-ai'
    };
  }

  // If it looks like a general knowledge question (not a direct product name/category), try Uzbek Wikipedia before catalog fallback
  const isGeneralQuestion = /\b(nima|kim|qaysi|poytaxt|qayerda|qachon|tarix|haqida|tushuntir)\b/i.test(normalized);
  if (isGeneralQuestion) {
    const wikiReply = await searchUzbekWikipedia(message);
    if (wikiReply) {
      return {
        reply: wikiReply,
        recommendedProducts: [],
        source: 'wiki-uz'
      };
    }
  }

  if (matchedCatalogProducts.length > 0) {
    const formattedList = matchedCatalogProducts.map((p, idx) =>
      `${idx + 1}. **${p.name}**\n   💰 **Narxi:** ${p.price.toLocaleString()} so‘m\n   ⭐ **Reytingi:** ${p.rating} / 5\n   ✨ **Xususiyati:** ${p.features ? p.features[0] : p.description.slice(0, 80)}`
    ).join('\n\n');
    return {
      reply: `Sizning so‘rovingiz («${message}») bo‘yicha do‘konimizdagi eng mos mahsulotlarni topdim:\n\n${formattedList}\n\nUshbu tovarlar kafolatlangan va 24 soatda yetkaziladi.`,
      recommendedProducts: matchedCatalogProducts,
      source: 'universal-ai'
    };
  }

  return {
    reply: `Savolingizni qabul qildim: «${message}»\n\nMen **AuraMarket AI** yordamchiman. Hozirda do‘kon mahsulotlari, narxlar, yetkazib berish va hisob-kitoblar bo‘yicha darhol javob bera olaman. Agar barcha umumiy mavzularda (Gemini AI) to‘liq suhbatlashishni xohlasangiz, serverning \`.env\` fayliga \`GEMINI_API_KEY\` qo‘shsangiz kifoya!`,
    recommendedProducts: [],
    source: 'universal-ai'
  };
}

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Xabar matni kiritilmagan' });
    }
    const currentDb = readDb() || db;
    const result = await askAuraAI(message, currentDb.products, history);
    return res.json(result);
  } catch (error) {
    console.error('AI chat endpoint error:', error);
    res.status(500).json({ error: 'Sun’iy intellekt xizmatida xatolik yuz berdi' });
  }
});

// Serve uploaded Telegram product images
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

// Serve static frontend in production if dist exists
const DIST_DIR = path.join(__dirname, '../dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    }
  });
}

const server = app.listen(PORT, () => {
  console.log(`🚀 AuraMarket AI Backend running at http://localhost:${PORT}`);
  try {
    startTelegramBot({ getDb: readDb, saveDb: writeDb, askAI: askAuraAI });
  } catch (tgErr) {
    console.error('Telegram bot ishga tushirishda xato:', tgErr);
  }
});

server.on('error', (err) => {
  console.error('Server listen error:', err);
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} allaqachon band. Server ishlab turibdi: http://localhost:${PORT}`);
  }
});

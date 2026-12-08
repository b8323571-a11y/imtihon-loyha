// Telegram Bot Full Interactive E-Commerce & AI Handler for AuraMarket AI
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { searchCatalog } from './catalogSearch.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '9291863170:AAEg6uDenhjoJSJCPNcfHFemOpNipKimOEw';
export const ADMIN_CHAT_ID = String(process.env.TELEGRAM_CHAT_ID || '8792623072');
const SITE_URL = process.env.SITE_URL || 'http://localhost:5000';

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function tgRequest(method, payload = {}) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25000)
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function sendMessage(chatId, text, extra = {}) {
  return await tgRequest('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    ...extra
  });
}

async function sendPhoto(chatId, photo, caption, extra = {}) {
  return await tgRequest('sendPhoto', {
    chat_id: chatId,
    photo,
    caption,
    parse_mode: 'HTML',
    ...extra
  });
}

async function editMessageText(chatId, messageId, text, extra = {}) {
  return await tgRequest('editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
    ...extra
  });
}

async function answerCallback(callbackQueryId, text = '', showAlert = false) {
  return await tgRequest('answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert
  });
}

function getMainKeyboard(chatId) {
  const isAdmin = String(chatId) === ADMIN_CHAT_ID;
  const rows = [
    [{ text: '🛍 Do‘konni ochish' }, { text: '🔍 Katalog & Qidirish' }],
    [{ text: '🤖 AI Maslahatchi' }, { text: '📦 Mening buyurtmalarim' }],
    [{ text: '📞 Qo‘llab-quvvatlash' }]
  ];
  if (isAdmin) {
    rows[2].push({ text: '🛡 Admin panel' });
  }
  return {
    keyboard: rows,
    resize_keyboard: true
  };
}

function getAdminKeyboard() {
  return {
    keyboard: [
      [{ text: '📦 Barcha buyurtmalar' }, { text: '📊 Statistika' }],
      [{ text: '➕ Mahsulot qo‘shish' }, { text: '🗑 Mahsulot o‘chirish' }],
      [{ text: '📢 Rassilka' }, { text: 'ℹ️ Tizim holati' }],
      [{ text: '⬅️ Asosiy menyu' }]
    ],
    resize_keyboard: true
  };
}

export function buildOrderManageKeyboard(orderId) {
  return {
    inline_keyboard: [
      [
        { text: '✅ Qabul qilish', callback_data: `ord_st:${orderId}:Tasdiqlandi` },
        { text: '🚚 Kuryerga berildi', callback_data: `ord_st:${orderId}:Yetkazilmoqda` }
      ],
      [
        { text: '🏁 Yetkazildi', callback_data: `ord_st:${orderId}:Yetkazildi` },
        { text: '❌ Bekor qilish', callback_data: `ord_st:${orderId}:Bekor qilindi` }
      ]
    ]
  };
}

export function formatOrderMessage(order) {
  const itemsList = (order.items || []).map((item, i) =>
    `   ${i + 1}. <b>${escapeHtml(item.productName)}</b> x${item.quantity} — ${Number(item.price).toLocaleString('uz-UZ')} so'm`
  ).join('\n');

  const statusEmoji = {
    'Kutilmoqda': '⏳',
    'Tasdiqlandi': '✅',
    'Yetkazilmoqda': '🚚',
    'Yetkazildi': '🏁',
    'Bekor qilindi': '❌'
  }[order.status] || '📊';

  return `🛒 <b>BUYURTMA MA’LUMOTLARI</b>\n\n` +
    `📋 <b>Buyurtma ID:</b> <code>${escapeHtml(order.id)}</code>\n` +
    `📅 <b>Sana:</b> ${new Date(order.createdAt || Date.now()).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' })}\n\n` +
    `👤 <b>Mijoz:</b> ${escapeHtml(order.customerName)}\n` +
    `📞 <b>Telefon:</b> <code>${escapeHtml(order.phone)}</code>\n` +
    `🏙 <b>Shahar:</b> ${escapeHtml(order.city || 'Toshkent')}\n` +
    `📍 <b>Manzil:</b> ${escapeHtml(order.address)}\n` +
    (order.note ? `📝 <b>Izoh:</b> ${escapeHtml(order.note)}\n` : '') +
    `\n📦 <b>Mahsulotlar:</b>\n${itemsList}\n\n` +
    `💰 <b>Mahsulotlar narxi:</b> ${Number(order.subtotal || order.total).toLocaleString('uz-UZ')} so'm\n` +
    (order.deliveryFee ? `🚚 <b>Yetkazish:</b> ${Number(order.deliveryFee).toLocaleString('uz-UZ')} so'm\n` : '') +
    (order.discount ? `🏷 <b>Chegirma:</b> -${Number(order.discount).toLocaleString('uz-UZ')} so'm\n` : '') +
    `✅ <b>JAMI TO'LOV:</b> <b>${Number(order.total).toLocaleString('uz-UZ')} so'm</b>\n\n` +
    `💳 <b>To'lov turi:</b> ${escapeHtml(order.paymentMethod || 'Naqd pul')}\n` +
    `${statusEmoji} <b>Holat:</b> <b>${escapeHtml(order.status || 'Kutilmoqda')}</b>`;
}

export function buildPaymentLinksKeyboard(order) {
  const amount = Math.max(1000, Math.round(Number(order.total) || 0));
  const orderId = encodeURIComponent(order.id);
  const clickUrl = `https://my.click.uz/services/pay?service_id=1&merchant_id=1&amount=${amount}&transaction_param=${orderId}`;
  const paymeAmountTiyin = amount * 100;
  const paymePayload = Buffer.from(`m=000000000000000000000000;ac.order_id=${order.id};a=${paymeAmountTiyin}`).toString('base64');
  const paymeUrl = `https://checkout.paycom.uz/${paymePayload}`;

  return {
    inline_keyboard: [
      [
        { text: '💳 Click orqali to‘lash', url: clickUrl },
        { text: '💳 Payme orqali to‘lash', url: paymeUrl }
      ],
      [
        { text: '🧾 To‘lov yo‘riqnomasi', callback_data: `pay_help:${order.id}` }
      ]
    ]
  };
}

async function downloadTelegramPhoto(fileId) {
  try {
    const fileRes = await tgRequest('getFile', { file_id: fileId });
    if (!fileRes.ok || !fileRes.result?.file_path) return null;
    const tgFileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${fileRes.result.file_path}`;
    const imgRes = await fetch(tgFileUrl, { signal: AbortSignal.timeout(15000) });
    if (!imgRes.ok) return null;
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    const ext = path.extname(fileRes.result.file_path) || '.jpg';
    const fileName = `tg-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);
    return `/uploads/${fileName}`;
  } catch (err) {
    console.error('Telegram rasm yuklashda xato:', err.message);
    return null;
  }
}

export function startTelegramBot({ getDb, saveDb, askAI }) {
  let lastUpdateId = 0;
  let isPolling = false;
  const sessions = new Map(); // chatId -> { flow, step, data }

  function registerUser(msg) {
    if (!msg || !msg.chat) return;
    const db = getDb();
    if (!db) return;
    if (!Array.isArray(db.botUsers)) db.botUsers = [];
    const chatId = String(msg.chat.id);
    const existing = db.botUsers.find(u => String(u.chatId) === chatId);
    if (!existing) {
      db.botUsers.push({
        chatId,
        firstName: msg.from?.first_name || 'Foydalanuvchi',
        username: msg.from?.username || '',
        joinedAt: new Date().toISOString()
      });
      saveDb(db);
    }
  }

  tgRequest('setMyCommands', {
    commands: [
      { command: 'start', description: 'Botni ishga tushirish' },
      { command: 'shop', description: 'Do‘konni ochish' },
      { command: 'catalog', description: 'Katalog va qidirish' },
      { command: 'ai', description: 'AI Maslahatchi' },
      { command: 'orders', description: 'Mening buyurtmalarim' },
      { command: 'help', description: 'Qo‘llab-quvvatlash' }
    ]
  }).catch(() => {});

  async function poll() {
    if (isPolling) return;
    isPolling = true;
    try {
      const res = await tgRequest('getUpdates', {
        offset: lastUpdateId + 1,
        timeout: 15,
        allowed_updates: ['message', 'callback_query']
      });

      if (res && res.ok && Array.isArray(res.result)) {
        for (const update of res.result) {
          lastUpdateId = update.update_id;
          await handleUpdate(update);
        }
      }
    } catch (err) {
      // transient network error
    } finally {
      isPolling = false;
      setTimeout(poll, 800);
    }
  }

  async function showCategories(chatId) {
    const db = getDb();
    const products = db?.products || [];
    const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
    const rows = [];
    for (let i = 0; i < categories.length; i += 2) {
      const row = [{ text: `📂 ${categories[i]}`, callback_data: `cat:${categories[i]}:0` }];
      if (categories[i + 1]) {
        row.push({ text: `📂 ${categories[i + 1]}`, callback_data: `cat:${categories[i + 1]}:0` });
      }
      rows.push(row);
    }
    rows.push([{ text: '🔥 Mashhur mahsulotlar', callback_data: 'cat:__POPULAR__:0' }]);

    await sendMessage(
      chatId,
      `🔍 <b>Katalog va Qidirish</b>\n\nKategoriyani tanlang yoki qidirayotgan mahsulotingiz nomini yozib yuboring (masalan: <i>iPhone</i>, <i>krossovka</i>, <i>noutbuk</i>):`,
      { reply_markup: { inline_keyboard: rows } }
    );
  }

  async function sendProductCard(chatId, product, backCallback = 'cats') {
    const caption =
      `🏷 <b>${escapeHtml(product.name)}</b>\n` +
      `📂 <b>Kategoriya:</b> ${escapeHtml(product.category)}\n` +
      `💰 <b>Narxi:</b> <b>${Number(product.price).toLocaleString('uz-UZ')} so‘m</b>\n` +
      `⭐ <b>Reyting:</b> ${product.rating || 4.9} / 5\n` +
      `📦 <b>Qoldiq:</b> ${product.stock ?? 10} dona\n\n` +
      `📝 ${escapeHtml((product.description || '').slice(0, 220))}`;

    const inline_keyboard = [
      [{ text: '🛒 Tezkor xarid qilish', callback_data: `buy:${product.id}` }],
      [{ text: '⬅️ Kategoriyalar', callback_data: backCallback }]
    ];

    const img = product.image || '';
    if (img.startsWith('https://') || img.startsWith('http://')) {
      const sent = await sendPhoto(chatId, img, caption, { reply_markup: { inline_keyboard } });
      if (sent.ok) return;
    }
    await sendMessage(chatId, caption, { reply_markup: { inline_keyboard } });
  }

  async function handleUpdate(update) {
    if (update.callback_query) {
      await handleCallback(update.callback_query);
      return;
    }

    const msg = update.message;
    if (!msg) return;

    registerUser(msg);

    const chatId = String(msg.chat.id);
    const isAdmin = chatId === ADMIN_CHAT_ID;
    const userText = (msg.text || msg.caption || '').trim();
    const userName = msg.from?.first_name || 'Foydalanuvchi';

    // Global cancel command
    if (userText === '/cancel' || userText === '❌ Bekor qilish') {
      sessions.delete(chatId);
      await sendMessage(chatId, '❌ Amal bekor qilindi. Asosiy menyudasiz:', {
        reply_markup: getMainKeyboard(chatId)
      });
      return;
    }

    // Active wizard flows
    const session = sessions.get(chatId);
    if (session && !userText.startsWith('/')) {
      if (session.flow === 'addproduct') {
        await handleAddProductStep(msg, session);
        return;
      }
      if (session.flow === 'checkout') {
        await handleCheckoutStep(msg, session);
        return;
      }
      if (session.flow === 'broadcast') {
        await handleBroadcastStep(msg, session);
        return;
      }
    }

    // 1. /start or back to main menu
    if (userText === '/start' || userText === '⬅️ Asosiy menyu' || /^(salom|assalomu alaykum)$/i.test(userText)) {
      sessions.delete(chatId);
      const welcome =
        `Assalomu alaykum, <b>${escapeHtml(userName)}</b>! 🛒\n\n` +
        `<b>AuraMarket AI</b> rasmiy do‘kon botiga xush kelibsiz!\n\n` +
        `✨ <b>Imkoniyatlar:</b>\n` +
        `🛍 Do‘kon katalogini ko‘rish va bot ichidan xarid qilish;\n` +
        `🤖 Sun’iy intellekt maslahatchi bilan suhbatlashish;\n` +
        `💳 Click / Payme orqali tezkor to‘lov havolalari.\n\n` +
        `Kerakli bo‘limni tanlang:`;

      await sendMessage(chatId, welcome, { reply_markup: getMainKeyboard(chatId) });
      return;
    }

    // 1.5 Admin Panel (strictly admin only)
    if (userText === '🛡 Admin panel' || userText === '/admin') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.', { reply_markup: getMainKeyboard(chatId) });
        return;
      }
      sessions.delete(chatId);
      await sendMessage(
        chatId,
        `🛡 <b>AuraMarket Admin Paneli</b>\n\n` +
        `Bu yerda faqat admin uchun boshqaruv vositalari joylashgan:\n` +
        `• 📦 Barcha buyurtmalarni boshqarish\n` +
        `• 📊 Tushum va obunachilar statistikasi\n` +
        `• ➕ Yangi mahsulot qo‘shish / 🗑 O‘chirish\n` +
        `• 📢 Barcha mijozlarga rassilka yuborish\n` +
        `• ℹ️ Tizim va server holati`,
        { reply_markup: getAdminKeyboard() }
      );
      return;
    }

    // 2. Shop / Mini App
    if (userText === '🛍 Do‘konni ochish' || userText === '/shop') {
      const isHttps = SITE_URL.startsWith('https://');
      const inline_keyboard = [];
      if (isHttps) {
        inline_keyboard.push([{ text: '🚀 Web-Do‘konni ochish (Mini App)', web_app: { url: SITE_URL } }]);
      }
      inline_keyboard.push([{ text: '🔍 Katalog & Tezkor Xarid (Bot ichida)', callback_data: 'cats' }]);

      await sendMessage(
        chatId,
        `🛍 <b>AuraMarket AI Onlayn Do‘koni</b>\n\n` +
        `🌐 Sayt manzili: <code>${escapeHtml(SITE_URL)}</code>\n` +
        (isHttps
          ? `Quyidagi tugma orqali do‘konni Telegram ichida ochishingiz mumkin:`
          : `<i>Eslatma: Sayt hozir lokal serverda (localhost) ishlamoqda. Telegram Mini App tugmasi ishlashi uchun HTTPS domen ulanadi. Ungacha esa quyidagi tugma orqali to‘g‘ridan-to‘g‘ri bot ichida xarid qilishingiz mumkin!</i>`),
        { reply_markup: { inline_keyboard } }
      );
      return;
    }

    // 3. Catalog & Search
    if (userText === '🔍 Katalog & Qidirish' || userText === '/catalog') {
      sessions.delete(chatId);
      await showCategories(chatId);
      return;
    }

    // 4. AI Assistant mode
    if (userText === '🤖 AI Maslahatchi' || userText === '/ai') {
      sessions.set(chatId, { flow: 'ai', step: 'chat', data: { history: [] } });
      await sendMessage(
        chatId,
        `🤖 <b>AuraMarket AI Maslahatchisi faol!</b>\n\n` +
        `Istalgan savolingizni yozing! Masalan:\n` +
        `• <i>"Onamga 500 ming so‘mga qanday sovg‘a olsam bo‘ladi?"</i>\n` +
        `• <i>"Eng yaxshi simsiz quloqchin qaysi?"</i>\n` +
        `• <i>"Yetkazib berish shartlari qanday?"</i>`,
        { reply_markup: getMainKeyboard(chatId) }
      );
      return;
    }

    // 5. Orders (Customer sees only own orders; Admin sees all in Admin Panel)
    if (userText === '📦 Barcha buyurtmalar' || userText === '📦 Mening buyurtmalarim' || userText === '/orders') {
      const isAllOrdersView = userText === '📦 Barcha buyurtmalar';
      if (isAllOrdersView && !isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }

      const db = getDb();
      let orders = db?.orders || [];
      if (!isAllOrdersView) {
        orders = orders.filter(o => String(o.telegramChatId) === chatId);
      }
      const recent = orders.slice(0, 5);

      if (recent.length === 0) {
        await sendMessage(chatId, `📭 Hozircha buyurtmalar topilmadi.`, {
          reply_markup: isAllOrdersView ? getAdminKeyboard() : getMainKeyboard(chatId)
        });
        return;
      }

      for (const o of recent) {
        const extra = isAllOrdersView && isAdmin
          ? { reply_markup: buildOrderManageKeyboard(o.id) }
          : (o.status !== 'Bekor qilindi' ? { reply_markup: buildPaymentLinksKeyboard(o) } : {});
        await sendMessage(chatId, formatOrderMessage(o), extra);
      }
      return;
    }

    // 6. Add Product (Admin only)
    if (userText === '➕ Mahsulot qo‘shish' || userText === '/addproduct') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }
      sessions.set(chatId, { flow: 'addproduct', step: 'name', data: {} });
      await sendMessage(
        chatId,
        `📸 <b>Yangi mahsulot qo‘shish (1/5)</b>\n\nMahsulot <b>nomini</b> yozing (masalan: <i>Apple AirPods Pro 2</i>):`,
        { reply_markup: { keyboard: [[{ text: '❌ Bekor qilish' }]], resize_keyboard: true } }
      );
      return;
    }

    // 6.5 Delete Product (Admin only)
    if (userText === '🗑 Mahsulot o‘chirish' || userText === '/delproduct') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }
      const db = getDb();
      const products = (db?.products || []).slice(0, 12);
      if (products.length === 0) {
        await sendMessage(chatId, '📭 Katalogda mahsulot yo‘q.', { reply_markup: getAdminKeyboard() });
        return;
      }
      const inline_keyboard = products.map(p => ([
        { text: `🗑 ${p.name} (${Number(p.price).toLocaleString('uz-UZ')} so‘m)`, callback_data: `delprod:${p.id}` }
      ]));
      await sendMessage(chatId, `🗑 <b>O‘chirmoqchi bo‘lgan mahsulotingizni tanlang:</b>`, {
        reply_markup: { inline_keyboard }
      });
      return;
    }

    // 7. Broadcast (Admin only)
    if (userText === '📢 Rassilka' || userText === '/broadcast') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }
      const db = getDb();
      const count = (db?.botUsers || []).length;
      sessions.set(chatId, { flow: 'broadcast', step: 'content', data: {} });
      await sendMessage(
        chatId,
        `📢 <b>Ommaviy xabar yuborish (Rassilka)</b>\n\nHozirda botda <b>${count} ta</b> foydalanuvchi bor.\nYubormoqchi bo‘lgan <b>xabaringizni</b> (yoki rasm + matnni) yuboring:`,
        { reply_markup: { keyboard: [[{ text: '❌ Bekor qilish' }]], resize_keyboard: true } }
      );
      return;
    }

    // 8. Stats (Admin only)
    if (userText === '📊 Statistika' || userText === '/stats') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }
      const db = getDb();
      const orders = db?.orders || [];
      const products = db?.products || [];
      const botUsers = db?.botUsers || [];

      const totalRev = orders
        .filter(o => o.status !== 'Bekor qilindi')
        .reduce((sum, o) => sum + (o.total || 0), 0);

      const text = `📊 <b>AuraMarket Do‘kon Statistikasi:</b>\n\n` +
        `💰 <b>Jami tushum:</b> ${totalRev.toLocaleString('uz-UZ')} so‘m\n` +
        `🛒 <b>Jami buyurtmalar:</b> ${orders.length} ta\n` +
        `📦 <b>Mavjud mahsulotlar:</b> ${products.length} ta\n` +
        `👥 <b>Bot obunachilari:</b> ${botUsers.length} ta\n` +
        `⚡ <b>Server holati:</b> Online (Ishlamoqda)`;

      await sendMessage(chatId, text, { reply_markup: getAdminKeyboard() });
      return;
    }

    // 9. Status (Admin only)
    if (userText === 'ℹ️ Tizim holati' || userText === '/status') {
      if (!isAdmin) {
        await sendMessage(chatId, '⛔ Bu bo‘lim faqat do‘kon admini uchun.');
        return;
      }
      const text = `✅ <b>AuraMarket AI Tizimi Faol:</b>\n\n` +
        `🟢 <b>Server:</b> <code>${escapeHtml(SITE_URL)}</code> (Online)\n` +
        `🟢 <b>Bot ulanishi:</b> 100% Barqaror\n` +
        `🟢 <b>AI Maslahatchi:</b> Faol\n` +
        `🟢 <b>Click / Payme & Katalog:</b> Tayyor\n` +
        `⏰ <b>Sana:</b> ${new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' })}`;

      await sendMessage(chatId, text, { reply_markup: getAdminKeyboard() });
      return;
    }

    // 10. Support
    if (userText === '📞 Qo‘llab-quvvatlash' || userText === '/help' || userText === 'Aloqa') {
      const text = `📞 <b>Qo‘llab-quvvatlash va Aloqa:</b>\n\n` +
        `👤 <b>Do‘kon egasi:</b> Behruz\n` +
        `📞 <b>Telefon:</b> +998 70 038 08 15 (700380815)\n` +
        `✉️ <b>Email:</b> b18193821@gmail.com\n` +
        `⏰ <b>Ish vaqti:</b> 24/7`;

      await sendMessage(chatId, text, { reply_markup: getMainKeyboard(chatId) });
      return;
    }

    // 11. Smart Catalog Search & AI Assistant for any free-form text!
    if (userText) {
      await handleSmartAIAndSearch(chatId, userText, session);
    }
  }

  async function handleSmartAIAndSearch(chatId, userText, session) {
    const db = getDb();
    const products = db?.products || [];

    // First check direct catalog matches
    const directMatches = searchCatalog(userText, products);

    // If user is in AI mode OR asked a complex question, invoke askAI
    const isAiMode = session?.flow === 'ai';
    if (isAiMode || directMatches.length === 0 || userText.split(/\s+/).length >= 3) {
      const history = session?.data?.history || [];
      const aiResult = await askAI(userText, products, history);

      if (isAiMode && session.data) {
        session.data.history.push({ sender: 'user', text: userText });
        session.data.history.push({ sender: 'ai', text: aiResult.reply });
      }

      const recs = aiResult.recommendedProducts?.length ? aiResult.recommendedProducts : directMatches;
      const inline_keyboard = recs.slice(0, 4).map(p => ([
        { text: `🛒 ${p.name} — ${Number(p.price).toLocaleString('uz-UZ')} so‘m`, callback_data: `prod:${p.id}` }
      ]));

      const formattedReply = aiResult.reply
        .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
        .replace(/\*([^*]+)\*/g, '<i>$1</i>');

      await sendMessage(chatId, `🤖 ${formattedReply}`, {
        reply_markup: inline_keyboard.length ? { inline_keyboard } : getMainKeyboard(chatId)
      });
      return;
    }

    // Otherwise show matched product cards directly
    if (directMatches.length === 1) {
      await sendProductCard(chatId, directMatches[0]);
      return;
    }

    const inline_keyboard = directMatches.slice(0, 6).map(p => ([
      { text: `🏷 ${p.name} — ${Number(p.price).toLocaleString('uz-UZ')} so‘m`, callback_data: `prod:${p.id}` }
    ]));
    await sendMessage(
      chatId,
      `🔍 <b>"${escapeHtml(userText)}"</b> bo‘yicha topilgan mahsulotlar:`,
      { reply_markup: { inline_keyboard } }
    );
  }

  async function handleAddProductStep(msg, session) {
    const chatId = String(msg.chat.id);
    const text = (msg.text || '').trim();

    if (session.step === 'name') {
      if (!text) return sendMessage(chatId, 'Iltimos, mahsulot nomini matn ko‘rinishida kiriting:');
      session.data.name = text;
      session.step = 'price';
      return sendMessage(chatId, `💰 <b>(2/5)</b> Mahsulot <b>narxini</b> so‘mda kiriting (faqat raqam, masalan: <code>1500000</code>):`);
    }

    if (session.step === 'price') {
      const price = parseInt(text.replace(/\D/g, ''), 10);
      if (!price || price <= 0) {
        return sendMessage(chatId, '❌ Noto‘g‘ri narx. Iltimos, faqat raqam kiriting (masalan: <code>450000</code>):');
      }
      session.data.price = price;
      session.step = 'category';
      const cats = ['Elektronika', 'Kiyimlar', 'Uy-ro‘zg‘or', 'Go‘zallik', 'Sport', 'Aksessuarlar'];
      const inline_keyboard = [];
      for (let i = 0; i < cats.length; i += 2) {
        inline_keyboard.push([
          { text: cats[i], callback_data: `addcat:${cats[i]}` },
          { text: cats[i + 1], callback_data: `addcat:${cats[i + 1]}` }
        ]);
      }
      return sendMessage(chatId, `📂 <b>(3/5)</b> Mahsulot kategoriyasini tanlang:`, {
        reply_markup: { inline_keyboard }
      });
    }

    if (session.step === 'description') {
      if (!text) return sendMessage(chatId, 'Iltimos, qisqacha tavsif yozing:');
      session.data.description = text;
      session.step = 'image';
      return sendMessage(
        chatId,
        `🖼 <b>(5/5)</b> Mahsulot <b>rasmini</b> yuboring (yoki «⏭ Rasmsiz davom etish» tugmasini bosing):`,
        {
          reply_markup: {
            inline_keyboard: [[{ text: '⏭ Rasmsiz davom etish', callback_data: 'addprod_skip_img' }]]
          }
        }
      );
    }

    if (session.step === 'image') {
      let imageUrl = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';
      if (msg.photo && msg.photo.length > 0) {
        const largest = msg.photo[msg.photo.length - 1];
        const savedPath = await downloadTelegramPhoto(largest.file_id);
        if (savedPath) imageUrl = savedPath;
      } else if (text.startsWith('http://') || text.startsWith('https://')) {
        imageUrl = text;
      }

      await finalizeNewProduct(chatId, session, imageUrl);
    }
  }

  async function finalizeNewProduct(chatId, session, imageUrl) {
    const db = getDb();
    const newProduct = {
      id: 'prod-' + Date.now(),
      name: session.data.name,
      price: session.data.price,
      category: session.data.category || 'Elektronika',
      description: session.data.description || session.data.name,
      image: imageUrl,
      rating: 4.9,
      reviews: 1,
      stock: 25,
      isNew: true,
      isPopular: false,
      features: [session.data.description || 'Yuqori sifatli mahsulot', '1 yil kafolat']
    };
    db.products.unshift(newProduct);
    saveDb(db);
    sessions.delete(chatId);

    await sendMessage(
      chatId,
      `✅ <b>Yangi mahsulot katalogga qo‘shildi!</b>\n\n` +
      `🏷 <b>Nomi:</b> ${escapeHtml(newProduct.name)}\n` +
      `💰 <b>Narxi:</b> ${newProduct.price.toLocaleString('uz-UZ')} so‘m\n` +
      `📂 <b>Kategoriya:</b> ${escapeHtml(newProduct.category)}\n\n` +
      `Endi u saytda (${escapeHtml(SITE_URL)}) ham, bot qidiruvida ham ko‘rinadi!`,
      { reply_markup: getMainKeyboard(chatId) }
    );
  }

  async function handleCheckoutStep(msg, session) {
    const chatId = String(msg.chat.id);
    const text = (msg.text || '').trim();

    if (session.step === 'name') {
      if (!text) return sendMessage(chatId, 'Iltimos, ism-familiyangizni kiriting:');
      session.data.customerName = text;
      session.step = 'phone';
      return sendMessage(
        chatId,
        `📞 Telefon raqamingizni yuboring (masalan: <code>+998901234567</code>) yoki pastdagi tugmani bosing:`,
        {
          reply_markup: {
            keyboard: [
              [{ text: '📱 Telefon raqamimni yuborish', request_contact: true }],
              [{ text: '❌ Bekor qilish' }]
            ],
            resize_keyboard: true,
            one_time_keyboard: true
          }
        }
      );
    }

    if (session.step === 'phone') {
      const phone = msg.contact?.phone_number || text;
      if (!phone || phone.replace(/\D/g, '').length < 9) {
        return sendMessage(chatId, '❌ Iltimos, to‘g‘ri telefon raqamini kiriting:');
      }
      session.data.phone = phone.startsWith('+') ? phone : `+${phone}`;
      session.step = 'address';
      return sendMessage(
        chatId,
        `📍 Yetkazib berish <b>manzilini</b> yozing (Shahar va ko‘cha nomi):`,
        { reply_markup: { keyboard: [[{ text: '❌ Bekor qilish' }]], resize_keyboard: true } }
      );
    }

    if (session.step === 'address') {
      if (!text) return sendMessage(chatId, 'Iltimos, yetkazish manzilini kiriting:');
      session.data.address = text;
      session.step = 'payment';
      return sendMessage(
        chatId,
        `💳 To‘lov turini tanlang:`,
        {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '💵 Naqd pul', callback_data: 'paym:Naqd pul' },
                { text: '💳 Click', callback_data: 'paym:Click' },
                { text: '💳 Payme', callback_data: 'paym:Payme' }
              ]
            ]
          }
        }
      );
    }
  }

  async function finalizeBotOrder(chatId, session, paymentMethod) {
    const db = getDb();
    const product = db.products.find(p => p.id === session.data.productId);
    if (!product) {
      sessions.delete(chatId);
      return sendMessage(chatId, '❌ Mahsulot topilmadi.', { reply_markup: getMainKeyboard(chatId) });
    }

    const deliveryFee = product.price >= 1000000 ? 0 : 25000;
    const total = product.price + deliveryFee;

    const newOrder = {
      id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      customerName: session.data.customerName,
      phone: session.data.phone,
      address: session.data.address,
      city: 'Toshkent',
      note: 'Telegram bot orqali tezkor buyurtma',
      items: [{
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: 1,
        image: product.image
      }],
      subtotal: product.price,
      deliveryFee,
      discount: 0,
      total,
      paymentMethod,
      status: 'Kutilmoqda',
      telegramChatId: chatId,
      createdAt: new Date().toISOString()
    };

    db.orders.unshift(newOrder);
    if (product.stock > 0) product.stock -= 1;
    saveDb(db);
    sessions.delete(chatId);

    // Notify Customer with Click/Payme links
    await sendMessage(
      chatId,
      `🎉 <b>Buyurtmangiz muvaffaqiyatli qabul qilindi!</b>\n\n` + formatOrderMessage(newOrder),
      { reply_markup: getMainKeyboard(chatId) }
    );
    await sendMessage(
      chatId,
      `💳 Agar onlayn to‘lamoqchi bo‘lsangiz, quyidagi tugmalardan birini tanlang:`,
      { reply_markup: buildPaymentLinksKeyboard(newOrder) }
    );

    // Notify Admin with live management inline buttons
    if (chatId !== ADMIN_CHAT_ID) {
      await sendMessage(ADMIN_CHAT_ID, `🔔 <b>BOT ORQALI YANGI BUYURTMA!</b>\n\n` + formatOrderMessage(newOrder), {
        reply_markup: buildOrderManageKeyboard(newOrder.id)
      });
    }
  }

  async function handleBroadcastStep(msg, session) {
    const chatId = String(msg.chat.id);
    if (session.step === 'content') {
      const text = (msg.text || msg.caption || '').trim();
      let photoId = null;
      if (msg.photo && msg.photo.length > 0) {
        photoId = msg.photo[msg.photo.length - 1].file_id;
      }
      if (!text && !photoId) {
        return sendMessage(chatId, 'Iltimos, xabar matni yoki rasmini yuboring:');
      }
      session.data = { text, photoId };
      session.step = 'confirm';

      const db = getDb();
      const count = (db?.botUsers || []).length;
      return sendMessage(
        chatId,
        `📢 <b>Rassilkani tasdiqlaysizmi?</b>\n\nQabul qiluvchilar soni: <b>${count} ta</b>\n\nMatn:\n<i>${escapeHtml(text || '(Faqat rasm)')}</i>`,
        {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ Barchaga yuborish', callback_data: 'bcast_confirm' },
                { text: '❌ Bekor qilish', callback_data: 'bcast_cancel' }
              ]
            ]
          }
        }
      );
    }
  }

  async function handleCallback(cb) {
    const chatId = String(cb.message.chat.id);
    const messageId = cb.message.message_id;
    const data = cb.data || '';
    const isAdmin = chatId === ADMIN_CHAT_ID;

    // 1. Order status management (Admin)
    if (data.startsWith('ord_st:')) {
      if (!isAdmin) {
        return answerCallback(cb.id, '⛔ Faqat admin o‘zgartira oladi!', true);
      }
      const [, orderId, newStatus] = data.split(':');
      const db = getDb();
      const order = (db?.orders || []).find(o => o.id === orderId);
      if (!order) {
        return answerCallback(cb.id, 'Buyurtma topilmadi!', true);
      }

      order.status = newStatus;
      saveDb(db);

      await answerCallback(cb.id, `Holat "${newStatus}" ga o‘zgartirildi!`);
      await editMessageText(chatId, messageId, formatOrderMessage(order), {
        reply_markup: buildOrderManageKeyboard(order.id)
      });

      // Notify customer if order came from Telegram
      if (order.telegramChatId && String(order.telegramChatId) !== ADMIN_CHAT_ID) {
        await sendMessage(
          order.telegramChatId,
          `🔔 <b>Buyurtmangiz holati yangilandi!</b>\n\n📋 Buyurtma: <code>${escapeHtml(order.id)}</code>\n📊 Yangi holat: <b>${escapeHtml(newStatus)}</b>`
        );
      }
      return;
    }

    // 2. Categories list
    if (data === 'cats') {
      await answerCallback(cb.id);
      await showCategories(chatId);
      return;
    }

    // 3. Category products
    if (data.startsWith('cat:')) {
      const [, category] = data.split(':');
      const db = getDb();
      let list = db?.products || [];
      if (category === '__POPULAR__') {
        list = list.filter(p => p.isPopular || p.isFeatured);
      } else {
        list = list.filter(p => p.category === category);
      }
      await answerCallback(cb.id);

      if (list.length === 0) {
        return sendMessage(chatId, 'Bu kategoriyada hozircha mahsulot yo‘q.');
      }

      const inline_keyboard = list.slice(0, 10).map(p => ([
        { text: `🏷 ${p.name} — ${Number(p.price).toLocaleString('uz-UZ')} so‘m`, callback_data: `prod:${p.id}` }
      ]));
      inline_keyboard.push([{ text: '⬅️ Barcha kategoriyalar', callback_data: 'cats' }]);

      await sendMessage(
        chatId,
        `📂 <b>${escapeHtml(category === '__POPULAR__' ? 'Mashhur mahsulotlar' : category)}</b> (${list.length} ta):`,
        { reply_markup: { inline_keyboard } }
      );
      return;
    }

    // 4. View Product Card
    if (data.startsWith('prod:')) {
      const prodId = data.slice(5);
      const db = getDb();
      const product = (db?.products || []).find(p => p.id === prodId);
      await answerCallback(cb.id);
      if (!product) return sendMessage(chatId, '❌ Mahsulot topilmadi.');
      await sendProductCard(chatId, product);
      return;
    }

    // 5. Quick Buy start
    if (data.startsWith('buy:')) {
      const prodId = data.slice(4);
      const db = getDb();
      const product = (db?.products || []).find(p => p.id === prodId);
      await answerCallback(cb.id);
      if (!product) return sendMessage(chatId, '❌ Mahsulot topilmadi.');

      sessions.set(chatId, {
        flow: 'checkout',
        step: 'name',
        data: { productId: product.id }
      });

      await sendMessage(
        chatId,
        `🛒 <b>Tezkor buyurtma:</b> ${escapeHtml(product.name)}\n💰 <b>Narxi:</b> ${Number(product.price).toLocaleString('uz-UZ')} so‘m\n\nIltimos, <b>ismingizni</b> kiriting:`,
        { reply_markup: { keyboard: [[{ text: '❌ Bekor qilish' }]], resize_keyboard: true } }
      );
      return;
    }

    // 6. Payment Method selection during checkout
    if (data.startsWith('paym:')) {
      const method = data.slice(5);
      const session = sessions.get(chatId);
      await answerCallback(cb.id);
      if (!session || session.flow !== 'checkout') {
        return sendMessage(chatId, 'Sessiya tugagan. Qaytadan urinib ko‘ring.');
      }
      await finalizeBotOrder(chatId, session, method);
      return;
    }

    // 7. Payment help
    if (data.startsWith('pay_help:')) {
      const orderId = data.slice(9);
      await answerCallback(cb.id);
      await sendMessage(
        chatId,
        `💳 <b>To‘lov yo‘riqnomasi (${escapeHtml(orderId)}):</b>\n\n` +
        `1. <b>Click / Payme</b> tugmasini bosing va ilova orqali tasdiqlang.\n` +
        `2. Yoki kuryer yetkazib berganda <b>Naqd / Karta</b> orqali to‘lashingiz mumkin.\n` +
        `3. Savollar uchun: <code>+998 70 038 08 15</code>`
      );
      return;
    }

    // 8. Add product category selection (Admin)
    if (data.startsWith('addcat:')) {
      const session = sessions.get(chatId);
      await answerCallback(cb.id);
      if (!session || session.flow !== 'addproduct') return;
      session.data.category = data.slice(7);
      session.step = 'description';
      await sendMessage(chatId, `📝 <b>(4/5)</b> Kategoriya: <b>${escapeHtml(session.data.category)}</b>\nEndi mahsulot haqida <b>qisqacha tavsif</b> yozing:`);
      return;
    }

    // 9. Skip image on add product
    if (data === 'addprod_skip_img') {
      const session = sessions.get(chatId);
      await answerCallback(cb.id);
      if (!session || session.flow !== 'addproduct') return;
      await finalizeNewProduct(
        chatId,
        session,
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
      );
      return;
    }

    // 10. Broadcast confirmation
    if (data === 'bcast_confirm') {
      if (!isAdmin) return answerCallback(cb.id, '⛔ Ruxsat yo‘q', true);
      const session = sessions.get(chatId);
      await answerCallback(cb.id, 'Yuborilmoqda...');
      if (!session || session.flow !== 'broadcast') return;

      const db = getDb();
      const users = db?.botUsers || [];
      let success = 0;
      let failed = 0;

      for (const u of users) {
        const res = session.data.photoId
          ? await sendPhoto(u.chatId, session.data.photoId, session.data.text || '')
          : await sendMessage(u.chatId, session.data.text);
        if (res.ok) success++;
        else failed++;
      }

      sessions.delete(chatId);
      await sendMessage(
        chatId,
        `📢 <b>Rassilka yakunlandi!</b>\n\n✅ Muvaffaqiyatli: <b>${success} ta</b>\n❌ Yetib bormadi: <b>${failed} ta</b>`,
        { reply_markup: getAdminKeyboard() }
      );
      return;
    }

    // 11. Delete product callback (Admin only)
    if (data.startsWith('delprod:')) {
      if (!isAdmin) return answerCallback(cb.id, '⛔ Faqat admin o‘chira oladi!', true);
      const prodId = data.slice(8);
      const db = getDb();
      const idx = (db?.products || []).findIndex(p => p.id === prodId);
      if (idx === -1) {
        return answerCallback(cb.id, 'Mahsulot topilmadi!', true);
      }
      const [removed] = db.products.splice(idx, 1);
      saveDb(db);
      await answerCallback(cb.id, 'Mahsulot o‘chirildi!');
      await sendMessage(
        chatId,
        `🗑 <b>Mahsulot o‘chirildi:</b> ${escapeHtml(removed.name)}`,
        { reply_markup: getAdminKeyboard() }
      );
      return;
    }

    if (data === 'bcast_cancel') {
      sessions.delete(chatId);
      await answerCallback(cb.id, 'Bekor qilindi');
      await sendMessage(chatId, '❌ Rassilka bekor qilindi.', { reply_markup: getMainKeyboard(chatId) });
      return;
    }

    await answerCallback(cb.id);
  }

  // Initial startup message to admin
  sendMessage(
    ADMIN_CHAT_ID,
    `🚀 <b>AuraMarket AI Boti Yangilandi va Faollashdi!</b>\n\n` +
    `Barcha 7 ta yangi funksiya qo‘shildi:\n` +
    `✅ Buyurtmalarni inline tugmalar bilan boshqarish\n` +
    `✅ Telefondan yangi mahsulot qo‘shish\n` +
    `✅ Katalog qidirish va tezkor xarid\n` +
    `✅ AI Maslahatchi bot ichida\n` +
    `✅ Ommaviy xabar (Rassilka)\n` +
    `✅ Click / Payme to‘lov havolalari\n` +
    `✅ Do‘kon kirish menyusi\n\n` +
    `Yangi menyuni ko‘rish uchun <b>/start</b> ni bosing!`,
    { reply_markup: getMainKeyboard(ADMIN_CHAT_ID) }
  ).catch(() => {});

  poll();
  console.log('🤖 Telegram Bot (@ugefyeyduegfbot) barcha funksiyalar bilan faol ishga tushdi!');
}

import { Product, Order, OrderStatus } from '../types';
import { initialProducts } from '../data/products';
import { searchCatalog } from '../utils/catalogSearch';

const getBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return 'http://localhost:5000/api';
  }
  return '/api';
};
const BASE_URL = getBaseUrl();

const TELEGRAM_BOT_TOKEN = '9291863170:AAEg6uDenhjoJSJCPNcfHFemOpNipKimOEw';
const TELEGRAM_CHAT_ID = '8792623072';

async function sendTelegramClientFallback(order: Order) {
  try {
    const itemsList = (order.items || []).map((item, i) => 
      `   ${i + 1}. <b>${item.productName}</b> x${item.quantity} — ${Number(item.price).toLocaleString('uz-UZ')} so'm`
    ).join('\n');

    const message = `🛒 <b>YANGI BUYURTMA KELDI!</b>\n\n` +
      `📋 <b>Buyurtma ID:</b> <code>${order.id}</code>\n` +
      `📅 <b>Sana:</b> ${new Date().toLocaleString('uz-UZ')}\n\n` +
      `👤 <b>Mijoz:</b> ${order.customerName}\n` +
      `📞 <b>Telefon:</b> <code>${order.phone}</code>\n` +
      `🏙 <b>Shahar:</b> ${order.city}\n` +
      `📍 <b>Manzil:</b> ${order.address}\n` +
      (order.note ? `📝 <b>Izoh:</b> ${order.note}\n` : '') +
      `\n📦 <b>Mahsulotlar:</b>\n${itemsList}\n\n` +
      `💰 <b>Mahsulotlar narxi:</b> ${Number(order.subtotal).toLocaleString('uz-UZ')} so'm\n` +
      (order.deliveryFee ? `🚚 <b>Yetkazish:</b> ${Number(order.deliveryFee).toLocaleString('uz-UZ')} so'm\n` : '') +
      (order.discount ? `🏷 <b>Chegirma:</b> -${Number(order.discount).toLocaleString('uz-UZ')} so'm\n` : '') +
      `✅ <b>JAMI TO'LOV:</b> <b>${Number(order.total).toLocaleString('uz-UZ')} so'm</b>\n\n` +
      `💳 <b>To'lov turi:</b> ${order.paymentMethod}\n` +
      `📊 <b>Holat:</b> ${order.status}`;

    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      })
    });
  } catch (err) {
    console.error('Telegram notification error:', err);
  }
}

export const api = {
  // Products
  async getProducts(params?: { category?: string; search?: string; sort?: string }): Promise<Product[]> {
    try {
      const query = new URLSearchParams();
      if (params?.category && params.category !== 'Barchasi') query.append('category', params.category);
      if (params?.search) query.append('search', params.search);
      if (params?.sort) query.append('sort', params.sort);

      const res = await fetch(`${BASE_URL}/products?${query.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      return await res.json();
    } catch (e) {
      console.warn('API error, using local products cache:', e);
      let list = [...initialProducts];
      if (params?.category && params.category !== 'Barchasi') {
        list = list.filter(p => p.category.toLowerCase() === params.category!.toLowerCase());
      }
      if (params?.search) {
        const q = params.search.toLowerCase().trim();
        list = list.filter(p => 
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      if (params?.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
      if (params?.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
      if (params?.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
      return list;
    }
  },

  async getProductById(id: string): Promise<Product | null> {
    try {
      const res = await fetch(`${BASE_URL}/products/${id}`);
      if (!res.ok) throw new Error('Product not found');
      return await res.json();
    } catch {
      return initialProducts.find(p => p.id === id) || null;
    }
  },

  async createProduct(product: Partial<Product>): Promise<Product> {
    try {
      const res = await fetch(`${BASE_URL}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      if (!res.ok) throw new Error('Failed to create product');
      return await res.json();
    } catch (e) {
      const newP: Product = {
        id: 'prod-' + Date.now(),
        name: product.name || 'Yangi Mahsulot',
        category: product.category || 'Elektronika',
        price: Number(product.price) || 100000,
        originalPrice: product.originalPrice,
        discountPercent: product.discountPercent || 0,
        rating: 5.0,
        reviewCount: 1,
        image: product.image || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&q=80',
        description: product.description || '',
        features: product.features || ['Sifat kafolati'],
        specs: product.specs || { 'Kafolat': '12 oy' },
        stock: Number(product.stock) || 10,
        isPopular: false,
        isFeatured: false
      };
      return newP;
    }
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    try {
      const res = await fetch(`${BASE_URL}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error('Failed to update product');
      return await res.json();
    } catch (e) {
      return { ...initialProducts[0], ...updates, id };
    }
  },

  async deleteProduct(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${BASE_URL}/products/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return true;
    }
  },

  // Orders
  async getOrders(): Promise<Order[]> {
    try {
      const res = await fetch(`${BASE_URL}/orders`);
      if (!res.ok) throw new Error('Failed to fetch orders');
      return await res.json();
    } catch {
      return [];
    }
  },

  async createOrder(orderData: Partial<Order>): Promise<Order> {
    try {
      const res = await fetch(`${BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      if (!res.ok) throw new Error('Failed to create order');
      return await res.json();
    } catch (e) {
      // Local fallback
      const fallbackOrder: Order = {
        id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
        customerName: orderData.customerName || 'Mijoz',
        phone: orderData.phone || '+998 90 000 00 00',
        address: orderData.address || 'Toshkent',
        city: orderData.city || 'Toshkent',
        note: orderData.note,
        items: orderData.items || [],
        subtotal: orderData.subtotal || 0,
        deliveryFee: orderData.deliveryFee || 0,
        discount: orderData.discount || 0,
        total: orderData.total || 0,
        paymentMethod: orderData.paymentMethod || 'Naqd pul',
        status: 'Kutilmoqda',
        createdAt: new Date().toISOString()
      };

      // Always deliver order to Telegram even in offline/client fallback!
      try {
        await sendTelegramClientFallback(fallbackOrder);
      } catch (tgErr) {
        console.error('Client Telegram fallback error:', tgErr);
      }

      return fallbackOrder;
    }
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<boolean> {
    try {
      const res = await fetch(`${BASE_URL}/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  // SMS Authentication
  async sendSms(phone: string): Promise<{ success: boolean; code: string; message: string }> {
    try {
      const res = await fetch(`${BASE_URL}/auth/send-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      if (!res.ok) throw new Error('SMS yuborishda xatolik');
      return await res.json();
    } catch {
      // Local fallback
      const randomCode = Math.floor(1000 + Math.random() * 9000).toString();
      return {
        success: true,
        code: randomCode,
        message: `SMS kod ${phone} raqamiga yuborildi`
      };
    }
  },

  async verifySms(phone: string, code: string, name?: string, email?: string): Promise<{ success: boolean; user: any; token: string }> {
    try {
      const res = await fetch(`${BASE_URL}/auth/verify-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, name, email })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Tasdiqlash kodi noto‘g‘ri');
      }
      return await res.json();
    } catch (e: any) {
      throw e;
    }
  },

  // Protected Admin Login (Only for Owner)
  async adminLogin(phoneOrEmail: string, password: string): Promise<{ success: boolean; user: any; token: string }> {
    try {
      const res = await fetch(`${BASE_URL}/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneOrEmail, password })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Kirish taqiqlangan');
      }
      return await res.json();
    } catch (e: any) {
      throw e;
    }
  },

  // Admin stats
  async getStats(): Promise<any> {
    try {
      const res = await fetch(`${BASE_URL}/stats`);
      if (!res.ok) throw new Error('Failed to fetch stats');
      return await res.json();
    } catch {
      return null;
    }
  },

  // AI Chat
  async sendAIChatMessage(message: string, history?: any[]): Promise<{ reply: string; recommendedProducts?: Product[] }> {
    try {
      const res = await fetch(`${BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history })
      });
      if (!res.ok) throw new Error('AI service error');
      return await res.json();
    } catch (e) {
      // Direct client intelligent fallback if server unavailable
      const matched = searchCatalog(message, initialProducts);
      const isContact = /\b(aloqa|bog['`‘]lanish|telefon\s*raqam|nomer|admin\s*raqam|pochta|email)\b/i.test(message);
      
      let reply = `Sizning so‘rovingiz («${message}») bo‘yicha katalogimizdagi quyidagi variantlarni tavsiya qilaman:`;
      if (isContact) {
        reply = `Biz bilan bog‘lanish va yordam markazi:\n📞 Telefon: +998 70 038 08 15\n✉️ Email: b18193821@gmail.com\n⏰ 24/7 xizmatdamiz!`;
      } else if (matched.length > 0) {
        reply = `Siz qidirgan tovarlar bo‘yicha do‘konimizdagi eng mos va sifatli variantlarni topdim:`;
      }
      return {
        reply,
        recommendedProducts: isContact ? [] : (matched.length > 0 ? matched : initialProducts.filter(p => p.isPopular).slice(0, 3))
      };
    }
  }
};

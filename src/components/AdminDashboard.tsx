import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Package, 
  ShoppingBag, 
  Users, 
  BarChart3, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  Search,
  DollarSign,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import { Product, Order, OrderStatus, CategoryType } from '../types';
import { formatPrice, formatDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  orders: Order[];
  onRefreshData: () => void;
}

const CATEGORIES: CategoryType[] = [
  'Elektronika',
  'Telefonlar',
  'Kompyuterlar',
  'Kiyim-kechak',
  'Aksessuarlar',
  'Uy jihozlari',
  'Sport mahsulotlari',
  'Kitoblar'
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  products,
  orders,
  onRefreshData
}) => {
  if (!isOpen) return null;

  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'analytics'>('analytics');
  const [productSearch, setProductSearch] = useState('');

  // Add / Edit Product Modal state
  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  // Form states for adding/editing product
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<CategoryType>('Elektronika');
  const [formPrice, setFormPrice] = useState('');
  const [formOriginalPrice, setFormOriginalPrice] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formStock, setFormStock] = useState('10');

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Elektronika');
    setFormPrice('');
    setFormOriginalPrice('');
    setFormImage('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80');
    setFormDescription('');
    setFormStock('10');
    setIsEditingModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormPrice(p.price.toString());
    setFormOriginalPrice(p.originalPrice ? p.originalPrice.toString() : '');
    setFormImage(p.image);
    setFormDescription(p.description);
    setFormStock(p.stock.toString());
    setIsEditingModalOpen(true);
  };

  // Save product (Create or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPrice.trim()) {
      showToast('Iltimos nom va narxni kiriting', 'error');
      return;
    }

    try {
      const payload: Partial<Product> = {
        name: formName,
        category: formCategory,
        price: Number(formPrice),
        originalPrice: formOriginalPrice ? Number(formOriginalPrice) : undefined,
        discountPercent: formOriginalPrice && Number(formOriginalPrice) > Number(formPrice)
          ? Math.round(((Number(formOriginalPrice) - Number(formPrice)) / Number(formOriginalPrice)) * 100)
          : 0,
        image: formImage || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&q=80',
        description: formDescription,
        stock: Number(formStock) || 10
      };

      if (editingProduct && editingProduct.id) {
        await api.updateProduct(editingProduct.id, payload);
        showToast('Mahsulot muvaffaqiyatli tahrirlandi!', 'success');
      } else {
        await api.createProduct(payload);
        showToast('Yangi mahsulot katalogga qo‘shildi!', 'success');
      }

      setIsEditingModalOpen(false);
      onRefreshData();
    } catch (err) {
      showToast('Xatolik yuz berdi', 'error');
    }
  };

  // Delete product
  const handleDeleteProduct = async (id: string, name: string) => {
    if (window.confirm(`Haqiqatan ham «${name}» mahsulotini o‘chirmoqchimisiz?`)) {
      try {
        await api.deleteProduct(id);
        showToast('Mahsulot o‘chirildi', 'info');
        onRefreshData();
      } catch {
        showToast('O‘chirishda xatolik', 'error');
      }
    }
  };

  // Update order status
  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await api.updateOrderStatus(orderId, newStatus);
      showToast(`Buyurtma holati «${newStatus}» ga o‘zgartirildi`, 'success');
      onRefreshData();
    } catch {
      showToast('Holatni o‘zgartirishda xatolik', 'error');
    }
  };

  // Filtered products list in admin
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Analytics calculations
  const totalRevenue = orders
    .filter(o => o.status !== 'Bekor qilindi')
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const totalOrders = orders.length;
  const totalProducts = products.length;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div 
        className="relative w-full max-w-6xl min-h-[85vh] rounded-3xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Navbar */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/25">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  AuraMarket Boshqaruv Markazi (Admin Dashboard)
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 text-[10px] font-extrabold uppercase border border-amber-500/20">
                  Himoyalangan
                </span>
              </div>
              <p className="text-xs text-slate-400">Mahsulotlar, buyurtmalar va to‘liq savdo statistikasi</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 bg-slate-50/50 dark:bg-slate-900/40">
          {[
            { id: 'analytics', label: 'Tahlil va Statistika', icon: BarChart3 },
            { id: 'products', label: `Mahsulotlar boshqaruvi (${products.length})`, icon: Package },
            { id: 'orders', label: `Buyurtmalar (${orders.length})`, icon: ShoppingBag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 py-3 px-5 text-xs sm:text-sm font-bold border-b-2 transition-all ${
                activeTab === id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content area */}
        <div className="flex-1 p-6 overflow-y-auto">
          
          {/* 1. ANALYTICS TAB */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              
              {/* Stat metric cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Umumiy Tushum</span>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                    {formatPrice(totalRevenue)}
                  </h3>
                  <span className="text-[11px] text-emerald-500 font-semibold mt-1 inline-block">
                    ↑ 18.5% oxirgi oylik o‘sish
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Buyurtmalar Soni</span>
                    <ShoppingBag className="w-4 h-4 text-brand-500" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                    {totalOrders} ta
                  </h3>
                  <span className="text-[11px] text-slate-400 mt-1 inline-block">
                    Hammasi real vaqtda yangilanadi
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Katalogdagi Mahsulotlar</span>
                    <Package className="w-4 h-4 text-purple-500" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                    {totalProducts} ta
                  </h3>
                  <span className="text-[11px] text-purple-500 font-semibold mt-1 inline-block">
                    8 ta toifa bo‘yicha
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>AI Shopping Samarasi</span>
                    <ShieldCheck className="w-4 h-4 text-amber-500" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                    94.2%
                  </h3>
                  <span className="text-[11px] text-amber-500 font-semibold mt-1 inline-block">
                    Mijozlar rozilik darajasi
                  </span>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kategoriyalar bo‘yicha mahsulotlar taqsimoti
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {CATEGORIES.map(cat => {
                    const count = products.filter(p => p.category === cat).length;
                    return (
                      <div key={cat} className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{cat}</span>
                          <span className="font-bold text-brand-600 dark:text-brand-400">{count} ta</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-brand-500 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, (count / 8) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* 2. PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              
              {/* Actions & Search */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Mahsulotlarni qidiring..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>

                <button
                  onClick={handleOpenCreate}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yangi mahsulot qo‘shish</span>
                </button>
              </div>

              {/* Products Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">Mahsulot</th>
                      <th className="p-3.5">Kategoriya</th>
                      <th className="p-3.5">Narx</th>
                      <th className="p-3.5">Ombor</th>
                      <th className="p-3.5">Reyting</th>
                      <th className="p-3.5 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredProducts.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <td className="p-3.5 flex items-center gap-3">
                          <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-slate-100 dark:bg-slate-800" />
                          <span className="font-bold text-slate-900 dark:text-white line-clamp-1 max-w-[200px]">
                            {p.name}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-600 dark:text-slate-300 font-medium">
                          {p.category}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                          {formatPrice(p.price)}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.stock > 5 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                          }`}>
                            {p.stock} dona
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-amber-500">
                          ★ {p.rating.toFixed(1)}
                        </td>
                        <td className="p-3.5 text-right space-x-1">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Tahrirlash"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="O‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* 3. ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">ID & Sana</th>
                      <th className="p-3.5">Mijoz</th>
                      <th className="p-3.5">Mahsulotlar</th>
                      <th className="p-3.5">Summa</th>
                      <th className="p-3.5">To‘lov</th>
                      <th className="p-3.5">Holat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {orders.map(order => (
                      <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <td className="p-3.5">
                          <span className="font-mono font-bold text-brand-600 dark:text-brand-400 block">
                            #{order.id}
                          </span>
                          <span className="text-[10px] text-slate-400">{formatDate(order.createdAt)}</span>
                        </td>
                        <td className="p-3.5">
                          <span className="font-bold text-slate-900 dark:text-white block">{order.customerName}</span>
                          <span className="text-[11px] text-slate-400 block">{order.phone}</span>
                          <span className="text-[10px] text-slate-500 truncate max-w-[160px] block">{order.city}, {order.address}</span>
                        </td>
                        <td className="p-3.5">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {order.items.reduce((s, it) => s + it.quantity, 0)} dona mahsulot
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                          {formatPrice(order.total)}
                        </td>
                        <td className="p-3.5 text-slate-600 dark:text-slate-300">
                          {order.paymentMethod}
                        </td>
                        <td className="p-3.5">
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                          >
                            <option value="Kutilmoqda">Kutilmoqda</option>
                            <option value="Tayyorlanmoqda">Tayyorlanmoqda</option>
                            <option value="Yetkazilmoqda">Yetkazilmoqda</option>
                            <option value="Yetkazib berildi">Yetkazib berildi</option>
                            <option value="Bekor qilindi">Bekor qilindi</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Modal for Add / Edit Product */}
        {isEditingModalOpen && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingProduct ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot qo‘shish'}
                </h3>
                <button
                  onClick={() => setIsEditingModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Mahsulot nomi *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Masalan: Samsung Galaxy S25"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Kategoriya</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as CategoryType)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Ombor soni</label>
                    <input
                      type="number"
                      value={formStock}
                      onChange={(e) => setFormStock(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Sotuv narxi (so‘m) *</label>
                    <input
                      type="number"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="1200000"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Asl narx (Chegirma uchun)</label>
                    <input
                      type="number"
                      value={formOriginalPrice}
                      onChange={(e) => setFormOriginalPrice(e.target.value)}
                      placeholder="1500000"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Rasm URL manzili</label>
                  <input
                    type="url"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Tavsif</label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Mahsulot haqida qisqacha ma’lumot..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold"
                  >
                    Saqlash
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

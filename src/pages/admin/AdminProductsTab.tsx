import { useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Category,
  GenderTarget,
  Product,
  ProductVariant,
  ScentFamily,
} from '../../../shared/types';
import { adminApi } from '../../lib/api';
import { formatPrice, GENDER_LABELS, SCENT_FAMILY_LABELS } from '../../lib/utils';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function createEmptyProductDraft(defaultCatId: string): Partial<Product> {
  return {
    nameAr: '',
    nameEn: '',
    tagline: '',
    description: '',
    categoryId: defaultCatId,
    concentration: 'Extrait de Parfum',
    scentFamily: 'oriental',
    gender: 'unisex',
    accentColor: '#335350',
    image: '/images/judi-majd.jpg',
    badge: '',
    featured: false,
    active: true,
    longevity: 92,
    sillage: 88,
    uniqueness: 92,
    bestTime: ['evening', 'occasions'],
    seasons: ['all'],
    pyramid: {
      top: ['برغموت', 'زعفران'],
      heart: ['ورد دمشقي', 'عنبر'],
      base: ['عود فاخر', 'مسك أبيض'],
    },
    variants: [
      { id: 'v_30', label: '30 مل', sizeMl: 30, price: 10000, stock: 20, sku: 'JD-NEW-30' },
      { id: 'v_50', label: '50 مل', sizeMl: 50, price: 13000, stock: 20, sku: 'JD-NEW-50' },
    ],
  };
}

export function AdminProductsTab({
  products,
  categories,
  currencySymbol,
  onRefresh,
  onNotify,
}: AdminProductsTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const filtered = products.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const matchesSearch =
      !search.trim() ||
      p.nameAr.toLowerCase().includes(search.toLowerCase()) ||
      p.nameEn.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file);
      setEditing({ ...editing, image: res.url });
      onNotify('تم رفع صورة المنتج بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await adminApi.updateProduct(editing.id, editing);
        onNotify(`تم تحديث "${editing.nameAr}" بنجاح`);
      } else {
        await adminApi.createProduct(editing);
        onNotify(`تمت إضافة "${editing.nameAr}" إلى المتجر`);
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    await adminApi.updateProduct(p.id, { active: !p.active });
    await onRefresh();
    onNotify(p.active ? `تم إخفاء ${p.nameAr} من المتجر` : `تم إظهار ${p.nameAr} في المتجر`);
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`هل أنت متأكد من حذف الصنف "${p.nameAr}" نهائياً؟`)) return;
    await adminApi.deleteProduct(p.id);
    await onRefresh();
    onNotify(`تم حذف "${p.nameAr}"`);
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    if (!editing) return;
    const next = [...(editing.variants || [])];
    next[idx] = { ...next[idx], ...patch };
    setEditing({ ...editing, variants: next });
  };

  const addVariant = () => {
    if (!editing) return;
    const next = [
      ...(editing.variants || []),
      {
        id: `var_${Date.now()}`,
        label: '100 مل',
        sizeMl: 100,
        price: 22000,
        stock: 15,
        sku: `JD-${Date.now().toString().slice(-4)}`,
      },
    ];
    setEditing({ ...editing, variants: next });
  };

  const removeVariant = (idx: number) => {
    if (!editing || (editing.variants?.length || 0) <= 1) return;
    setEditing({
      ...editing,
      variants: (editing.variants || []).filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB5B1]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن صنف..."
              className="w-full rounded-sm border border-white/15 bg-[#0B1917] py-2 pl-3 pr-9 text-xs text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-sm border border-white/15 bg-[#0B1917] px-3 py-2 text-xs text-[#F4ECE0]"
          >
            <option value="all">جميع التصنيفات</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameAr}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setEditing(createEmptyProductDraft(categories[0]?.id || 'cat_signature'))}
          className="btn-gold-luxury inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-bold"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة صنف جديد</span>
        </button>
      </div>

      {/* Mobile Product Cards (Native Touch Management) */}
      <div className="space-y-3 md:hidden">
        {filtered.map((p) => {
          const cat = categories.find((c) => c.id === p.categoryId);
          const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
          return (
            <div
              key={p.id}
              className="rounded-md border border-white/10 bg-[#0B1917]/90 p-3.5 text-xs"
            >
              <div className="flex items-start gap-3">
                <img
                  src={p.image}
                  alt={p.nameAr}
                  className="h-16 w-14 shrink-0 rounded-sm object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-editorial text-base font-bold text-[#F4ECE0]">
                      {p.nameAr}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] ${
                        p.active
                          ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-[#9FB5B1]'
                      }`}
                    >
                      {p.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{p.active ? 'ظاهر' : 'مخفي'}</span>
                    </button>
                  </div>
                  <div className="text-[11px] text-[#9FB5B1]">
                    {cat?.nameAr || 'عام'} • المخزون: {totalStock} • مبيعات: {p.salesCount}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-[#F2DA9B]">
                    {p.variants.map((v) => (
                      <span
                        key={v.id}
                        className="rounded-sm border border-[#D8B56C]/25 bg-black/25 px-2 py-0.5"
                      >
                        {v.label}: {formatPrice(v.price, currencySymbol)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(JSON.parse(JSON.stringify(p)))}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#D8B56C]/40 bg-[#D8B56C]/10 px-3 py-1.5 text-[11px] text-[#F2DA9B]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="inline-flex items-center gap-1 rounded-sm border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Products Table */}
      <div className="hidden overflow-x-auto rounded-md border border-white/10 bg-[#0B1917]/90 md:block">
        <table className="w-full min-w-[760px] text-right text-xs">
          <thead className="border-b border-white/10 bg-black/25 text-[#9FB5B1]">
            <tr>
              <th className="p-3.5">المنتج</th>
              <th className="p-3.5">التصنيف والنوع</th>
              <th className="p-3.5">الأحجام والأسعار</th>
              <th className="p-3.5">المخزون</th>
              <th className="p-3.5">المبيعات</th>
              <th className="p-3.5">الحالة</th>
              <th className="p-3.5 text-center">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image}
                        alt={p.nameAr}
                        className="h-12 w-12 rounded-sm object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-[#F4ECE0]">
                          <span>{p.nameAr}</span>
                          {p.featured && <Sparkles className="h-3.5 w-3.5 text-[#D8B56C]" />}
                        </div>
                        <div className="font-latin text-[11px] text-[#9FB5B1]">{p.nameEn}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="text-[#CDE0DC]">{cat?.nameAr || 'عام'}</div>
                    <div className="text-[11px] text-[#9FB5B1]">
                      {SCENT_FAMILY_LABELS[p.scentFamily]} • {GENDER_LABELS[p.gender]}
                    </div>
                  </td>
                  <td className="p-3.5">
                    {p.variants.map((v) => (
                      <div key={v.id} className="text-[#F2DA9B]">
                        {v.label}: {formatPrice(v.price, currencySymbol)}
                      </div>
                    ))}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`rounded-sm px-2 py-0.5 font-bold ${
                        totalStock <= 5
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {totalStock} عبوة
                    </span>
                  </td>
                  <td className="p-3.5 font-bold text-[#F4ECE0]">{p.salesCount}</td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-[11px] ${
                        p.active
                          ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-[#9FB5B1]'
                      }`}
                    >
                      {p.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{p.active ? 'ظاهر' : 'مخفي'}</span>
                    </button>
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(JSON.parse(JSON.stringify(p)))}
                        className="rounded-sm border border-[#D8B56C]/40 bg-[#D8B56C]/10 p-1.5 text-[#F2DA9B] hover:bg-[#D8B56C]/25"
                        aria-label="تعديل"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="rounded-sm border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/25"
                        aria-label="حذف"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-md border border-[#D8B56C]/35 bg-[#0A1816] p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-editorial text-2xl font-bold text-[#F4ECE0]">
                {editing.id ? `تعديل الصنف: ${editing.nameAr}` : 'إضافة صنف جديد لدار جودي'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">الاسم بالعربي *</label>
                  <input
                    required
                    value={editing.nameAr || ''}
                    onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })}
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">الاسم بالإنجليزي *</label>
                  <input
                    required
                    dir="ltr"
                    value={editing.nameEn || ''}
                    onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">التصنيف</label>
                  <select
                    value={editing.categoryId || ''}
                    onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                    className="w-full rounded-sm border border-white/15 bg-[#071110] px-3 py-2 text-[#F4ECE0]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">العائلة العطرية</label>
                  <select
                    value={editing.scentFamily || 'oriental'}
                    onChange={(e) =>
                      setEditing({ ...editing, scentFamily: e.target.value as ScentFamily })
                    }
                    className="w-full rounded-sm border border-white/15 bg-[#071110] px-3 py-2 text-[#F4ECE0]"
                  >
                    {(Object.keys(SCENT_FAMILY_LABELS) as ScentFamily[]).map((f) => (
                      <option key={f} value={f}>
                        {SCENT_FAMILY_LABELS[f]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">الفئة</label>
                  <select
                    value={editing.gender || 'unisex'}
                    onChange={(e) =>
                      setEditing({ ...editing, gender: e.target.value as GenderTarget })
                    }
                    className="w-full rounded-sm border border-white/15 bg-[#071110] px-3 py-2 text-[#F4ECE0]"
                  >
                    {(Object.keys(GENDER_LABELS) as GenderTarget[]).map((g) => (
                      <option key={g} value={g}>
                        {GENDER_LABELS[g]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">التركيز / الوصف المختصر</label>
                  <input
                    value={editing.concentration || ''}
                    onChange={(e) => setEditing({ ...editing, concentration: e.target.value })}
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">شارة التمييز (اختياري)</label>
                  <input
                    value={editing.badge || ''}
                    onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                    placeholder="الأكثر مبيعاً / إصدار محدود"
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#CDE0DC]">لون الهالة التفاعلية</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editing.accentColor || '#335350'}
                      onChange={(e) => setEditing({ ...editing, accentColor: e.target.value })}
                      className="h-9 w-12 cursor-pointer rounded-sm border border-white/15 bg-transparent"
                    />
                    <input
                      value={editing.accentColor || '#335350'}
                      onChange={(e) => setEditing({ ...editing, accentColor: e.target.value })}
                      className="flex-1 rounded-sm border border-white/15 bg-black/30 px-2 py-2 text-[#F4ECE0]"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Image Upload + URL */}
              <div className="rounded-sm border border-white/10 bg-black/25 p-3">
                <label className="mb-2 block text-[#F2DA9B]">صورة المنتج</label>
                <div className="flex flex-wrap items-center gap-3">
                  {editing.image && (
                    <img
                      src={editing.image}
                      alt="معاينة"
                      className="h-16 w-16 rounded-sm border border-[#D8B56C]/35 object-cover"
                    />
                  )}
                  <input
                    value={editing.image || ''}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    placeholder="/images/judi-majd.jpg أو رابط صورة"
                    dir="ltr"
                    className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#D8B56C]/45 bg-[#335350]/40 px-3 py-2 font-bold text-[#F2DA9B] hover:bg-[#335350]/70">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? 'جارٍ الرفع...' : 'رفع من جهازك'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[#CDE0DC]">العبارة التسويقية (Tagline)</label>
                <input
                  value={editing.tagline || ''}
                  onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                  className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[#CDE0DC]">الوصف الكامل للعطر</label>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                />
              </div>

              {/* Olfactory Pyramid */}
              <div className="grid grid-cols-1 gap-3 rounded-sm border border-white/10 bg-black/25 p-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[#F2DA9B]">الافتتاحية (مفصولة بفاصلة)</label>
                  <input
                    value={(editing.pyramid?.top || []).join('، ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        pyramid: {
                          top: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
                          heart: editing.pyramid?.heart || [],
                          base: editing.pyramid?.base || [],
                        },
                      })
                    }
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-2.5 py-2 text-[#F4ECE0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#F2DA9B]">قلب العطر</label>
                  <input
                    value={(editing.pyramid?.heart || []).join('، ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        pyramid: {
                          top: editing.pyramid?.top || [],
                          heart: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
                          base: editing.pyramid?.base || [],
                        },
                      })
                    }
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-2.5 py-2 text-[#F4ECE0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#F2DA9B]">القاعدة العطرية</label>
                  <input
                    value={(editing.pyramid?.base || []).join('، ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        pyramid: {
                          top: editing.pyramid?.top || [],
                          heart: editing.pyramid?.heart || [],
                          base: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-2.5 py-2 text-[#F4ECE0]"
                  />
                </div>
              </div>

              {/* Variants & Stock */}
              <div className="space-y-2.5 rounded-sm border border-white/10 bg-black/25 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#F2DA9B]">الأحجام والأسعار والمخزون</span>
                  <button
                    type="button"
                    onClick={addVariant}
                    className="inline-flex items-center gap-1 rounded-sm border border-[#D8B56C]/40 px-2.5 py-1 text-[11px] text-[#F2DA9B] hover:bg-[#D8B56C]/15"
                  >
                    <Plus className="h-3 w-3" />
                    <span>إضافة حجم</span>
                  </button>
                </div>

                {(editing.variants || []).map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-12 items-center gap-2">
                    <input
                      value={v.label}
                      onChange={(e) => updateVariant(idx, { label: e.target.value })}
                      placeholder="الحجم (50 مل)"
                      className="col-span-3 rounded-sm border border-white/15 bg-black/30 px-2 py-1.5 text-[#F4ECE0]"
                    />
                    <input
                      type="number"
                      value={v.price}
                      onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                      placeholder="السعر"
                      className="col-span-3 rounded-sm border border-white/15 bg-black/30 px-2 py-1.5 text-[#F4ECE0]"
                    />
                    <input
                      type="number"
                      value={v.compareAtPrice || ''}
                      onChange={(e) =>
                        updateVariant(idx, {
                          compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="السعر قبل الخصم"
                      className="col-span-3 rounded-sm border border-white/15 bg-black/30 px-2 py-1.5 text-[#F4ECE0]"
                    />
                    <input
                      type="number"
                      value={v.stock}
                      onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })}
                      placeholder="المخزون"
                      className="col-span-2 rounded-sm border border-white/15 bg-black/30 px-2 py-1.5 text-[#F4ECE0]"
                    />
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="col-span-1 flex justify-center text-rose-400 hover:text-rose-300"
                      aria-label="حذف الحجم"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Ratings & Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-[#CDE0DC]">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  <span>عرض في واجهة البطل (Featured)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-[#CDE0DC]">
                  <input
                    type="checkbox"
                    checked={editing.active !== false}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  />
                  <span>نشط وظاهر للعملاء</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-sm border border-white/15 px-5 py-2 text-[#CDE0DC]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-gold-luxury rounded-sm px-6 py-2 font-bold"
                >
                  {saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

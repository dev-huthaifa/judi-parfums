import { useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  Gift,
  MessageSquare,
  Plus,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Category,
  Coupon,
  CustomerReview,
  OfferBundle,
} from '../../../shared/types';
import { adminApi } from '../../lib/api';
import { formatPrice } from '../../lib/utils';

interface AdminMarketingTabProps {
  offers: OfferBundle[];
  coupons: Coupon[];
  categories: Category[];
  reviews: CustomerReview[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminMarketingTab({
  offers,
  coupons,
  categories,
  reviews,
  currencySymbol,
  onRefresh,
  onNotify,
}: AdminMarketingTabProps) {
  const [subTab, setSubTab] = useState<'offers' | 'coupons' | 'categories' | 'reviews'>('offers');

  // Offer Modal State
  const [editingOffer, setEditingOffer] = useState<Partial<OfferBundle> | null>(null);
  const [uploadingOfferImg, setUploadingOfferImg] = useState(false);

  // Coupon Quick Form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent' as 'percent' | 'fixed',
    value: 10,
    minOrder: 10000,
    maxUses: 100,
    description: '',
  });

  // Category Quick Form
  const [newCat, setNewCat] = useState({ nameAr: '', nameEn: '', description: '' });

  // Review reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const handleOfferUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingOffer) return;
    setUploadingOfferImg(true);
    try {
      const res = await adminApi.uploadImage(file);
      setEditingOffer({ ...editingOffer, image: res.url });
      onNotify('تم رفع صورة العرض بنجاح');
    } finally {
      setUploadingOfferImg(false);
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOffer) return;
    if (editingOffer.id) {
      await adminApi.updateOffer(editingOffer.id, editingOffer);
      onNotify('تم تحديث العرض بنجاح');
    } else {
      await adminApi.createOffer(editingOffer);
      onNotify('تمت إضافة العرض الجديد بنجاح');
    }
    setEditingOffer(null);
    await onRefresh();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    await adminApi.createCoupon(newCoupon);
    setNewCoupon({
      code: '',
      type: 'percent',
      value: 10,
      minOrder: 10000,
      maxUses: 100,
      description: '',
    });
    await onRefresh();
    onNotify('تم إنشاء كود الخصم الجديد');
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.nameAr.trim()) return;
    await adminApi.createCategory(newCat);
    setNewCat({ nameAr: '', nameEn: '', description: '' });
    await onRefresh();
    onNotify('تمت إضافة التصنيف الجديد');
  };

  const handleSaveReviewReply = async (rev: CustomerReview) => {
    const reply = replyDrafts[rev.id] ?? rev.adminReply ?? '';
    await adminApi.updateReview(rev.id, { adminReply: reply });
    await onRefresh();
    onNotify('تم حفظ رد دار جودي على التقييم');
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { key: 'offers' as const, label: `العروض والباقات (${offers.length})`, icon: Gift },
          { key: 'coupons' as const, label: `كوبونات الخصم (${coupons.length})`, icon: Tag },
          { key: 'categories' as const, label: `التصنيفات (${categories.length})`, icon: FolderKanban },
          { key: 'reviews' as const, label: `تقييمات العملاء (${reviews.length})`, icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-xs font-bold transition-all ${
                subTab === tab.key
                  ? 'border-[#D8B56C] bg-[#D8B56C] text-[#071110]'
                  : 'border-white/15 bg-[#0B1917] text-[#CDE0DC] hover:border-[#D8B56C]/50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* OFFERS TAB */}
      {subTab === 'offers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingOffer({
                  titleAr: '',
                  titleEn: 'Judi Offer',
                  subtitle: 'عرض حصري لفترة محدودة',
                  description: '',
                  badge: 'عرض خاص',
                  price: 17000,
                  originalPrice: 20000,
                  image: '/images/pink-day-bundle.jpg',
                  includedItems: ['عطر 50 مل من اختيارك', 'هدية فاخرة'],
                  accentColor: '#9B3A5E',
                  active: true,
                })
              }
              className="btn-gold-luxury inline-flex items-center gap-1.5 rounded-sm px-4 py-2 text-xs font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة عرض / باقة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col overflow-hidden rounded-md border border-white/10 bg-[#0B1917]"
              >
                <img src={offer.image} alt={offer.titleAr} className="h-40 w-full object-cover" />
                <div className="flex flex-1 flex-col justify-between p-4 text-xs">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#D8B56C]">{offer.badge}</span>
                      <span
                        className={`rounded-sm px-2 py-0.5 text-[10px] ${
                          offer.active
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-white/10 text-[#9FB5B1]'
                        }`}
                      >
                        {offer.active ? 'مفعّل' : 'موقوف'}
                      </span>
                    </div>
                    <h4 className="mt-1 font-editorial text-lg font-bold text-[#F4ECE0]">
                      {offer.titleAr}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-[#9FB5B1]">{offer.description}</p>
                    <div className="mt-2 font-bold text-[#F2DA9B]">
                      {formatPrice(offer.price, currencySymbol)}{' '}
                      <span className="mr-1 font-normal text-[#9FB5B1] line-through">
                        {formatPrice(offer.originalPrice, currencySymbol)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminApi.updateOffer(offer.id, { active: !offer.active });
                        await onRefresh();
                      }}
                      className="inline-flex items-center gap-1 text-[#CDE0DC] hover:text-[#F2DA9B]"
                    >
                      {offer.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{offer.active ? 'إيقاف' : 'تفعيل'}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingOffer(JSON.parse(JSON.stringify(offer)))}
                        className="rounded-sm border border-[#D8B56C]/40 p-1.5 text-[#F2DA9B]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('حذف العرض؟')) return;
                          await adminApi.deleteOffer(offer.id);
                          await onRefresh();
                          onNotify('تم حذف العرض');
                        }}
                        className="rounded-sm border border-rose-500/35 p-1.5 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Offer Modal */}
          {editingOffer && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
              <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md border border-[#D8B56C]/35 bg-[#0A1816] p-6">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <h4 className="font-editorial text-xl font-bold">
                    {editingOffer.id ? 'تعديل العرض' : 'إضافة عرض جديد'}
                  </h4>
                  <button type="button" onClick={() => setEditingOffer(null)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveOffer} className="space-y-3 text-xs">
                  <input
                    required
                    value={editingOffer.titleAr || ''}
                    onChange={(e) => setEditingOffer({ ...editingOffer, titleAr: e.target.value })}
                    placeholder="عنوان العرض بالعربي"
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                  <input
                    value={editingOffer.subtitle || ''}
                    onChange={(e) => setEditingOffer({ ...editingOffer, subtitle: e.target.value })}
                    placeholder="العنوان الفرعي"
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                  <textarea
                    rows={2}
                    value={editingOffer.description || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, description: e.target.value })
                    }
                    placeholder="تفاصيل العرض"
                    className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      required
                      value={editingOffer.price || 0}
                      onChange={(e) =>
                        setEditingOffer({ ...editingOffer, price: Number(e.target.value) })
                      }
                      placeholder="سعر العرض"
                      className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                    />
                    <input
                      type="number"
                      value={editingOffer.originalPrice || 0}
                      onChange={(e) =>
                        setEditingOffer({ ...editingOffer, originalPrice: Number(e.target.value) })
                      }
                      placeholder="السعر الأصلي"
                      className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                    />
                    <input
                      value={editingOffer.badge || ''}
                      onChange={(e) => setEditingOffer({ ...editingOffer, badge: e.target.value })}
                      placeholder="الشارة (اليوم الوردي)"
                      className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      dir="ltr"
                      value={editingOffer.image || ''}
                      onChange={(e) => setEditingOffer({ ...editingOffer, image: e.target.value })}
                      placeholder="/images/pink-day-bundle.jpg"
                      className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-[#D8B56C]/45 bg-[#335350]/40 px-3 py-2 text-[#F2DA9B]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingOfferImg ? '...' : 'رفع'}</span>
                      <input type="file" accept="image/*" onChange={handleOfferUpload} className="hidden" />
                    </label>
                  </div>
                  <div>
                    <label className="mb-1 block text-[#9FB5B1]">محتويات الباقة (سطر لكل عنصر)</label>
                    <textarea
                      rows={3}
                      value={(editingOffer.includedItems || []).join('\n')}
                      onChange={(e) =>
                        setEditingOffer({
                          ...editingOffer,
                          includedItems: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setEditingOffer(null)}
                      className="rounded-sm border border-white/15 px-4 py-2"
                    >
                      إلغاء
                    </button>
                    <button type="submit" className="btn-gold-luxury rounded-sm px-5 py-2 font-bold">
                      حفظ العرض
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* COUPONS TAB */}
      {subTab === 'coupons' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCoupon}
            className="grid grid-cols-1 gap-3 rounded-md border border-white/10 bg-[#0B1917] p-4 text-xs sm:grid-cols-6"
          >
            <input
              required
              dir="ltr"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              placeholder="الكود (EID20)"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 uppercase text-[#F4ECE0]"
            />
            <select
              value={newCoupon.type}
              onChange={(e) =>
                setNewCoupon({ ...newCoupon, type: e.target.value as 'percent' | 'fixed' })
              }
              className="rounded-sm border border-white/15 bg-[#071110] px-3 py-2 text-[#F4ECE0]"
            >
              <option value="percent">نسبة مئوية (%)</option>
              <option value="fixed">مبلغ ثابت ({currencySymbol})</option>
            </select>
            <input
              type="number"
              required
              value={newCoupon.value}
              onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
              placeholder="قيمة الخصم"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <input
              type="number"
              value={newCoupon.minOrder}
              onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: Number(e.target.value) })}
              placeholder="الحد الأدنى للطلب"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <input
              value={newCoupon.description}
              onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
              placeholder="وصف مختصر"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <button type="submit" className="btn-gold-luxury rounded-sm px-4 py-2 font-bold">
              إنشاء كوبون
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-md border border-[#D8B56C]/25 bg-[#0B1917] p-4 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-latin text-lg font-bold tracking-widest text-[#F2DA9B]">
                      {c.code}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminApi.updateCoupon(c.id, { active: !c.active });
                        await onRefresh();
                      }}
                      className={`rounded-sm px-2 py-0.5 text-[11px] ${
                        c.active
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/10 text-[#9FB5B1]'
                      }`}
                    >
                      {c.active ? 'فعّال' : 'معطّل'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[#CDE0DC]">{c.description}</p>
                  <div className="mt-2 text-[#9FB5B1]">
                    الخصم:{' '}
                    <strong className="text-[#F4ECE0]">
                      {c.type === 'percent' ? `${c.value}%` : formatPrice(c.value, currencySymbol)}
                    </strong>{' '}
                    • الاستخدام: {c.usedCount}/{c.maxUses}
                  </div>
                </div>
                <div className="mt-3 flex justify-end border-t border-white/10 pt-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.deleteCoupon(c.id);
                      await onRefresh();
                      onNotify(`تم حذف الكوبون ${c.code}`);
                    }}
                    className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {subTab === 'categories' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCategory}
            className="grid grid-cols-1 gap-3 rounded-md border border-white/10 bg-[#0B1917] p-4 text-xs sm:grid-cols-4"
          >
            <input
              required
              value={newCat.nameAr}
              onChange={(e) => setNewCat({ ...newCat, nameAr: e.target.value })}
              placeholder="اسم التصنيف بالعربي"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <input
              dir="ltr"
              value={newCat.nameEn}
              onChange={(e) => setNewCat({ ...newCat, nameEn: e.target.value })}
              placeholder="English Name"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <input
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              placeholder="وصف التصنيف"
              className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
            <button type="submit" className="btn-gold-luxury rounded-sm px-4 py-2 font-bold">
              إضافة تصنيف
            </button>
          </form>

          <div className="space-y-2.5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/10 bg-[#0B1917] p-4 text-xs"
              >
                <div>
                  <div className="font-bold text-[#F4ECE0]">
                    {cat.nameAr}{' '}
                    <span className="font-latin mr-2 text-[#D8B56C]">{cat.nameEn}</span>
                  </div>
                  <div className="mt-0.5 text-[#9FB5B1]">{cat.description}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateCategory(cat.id, { active: !cat.active });
                      await onRefresh();
                    }}
                    className={`rounded-sm border px-2.5 py-1 ${
                      cat.active
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/15 text-[#9FB5B1]'
                    }`}
                  >
                    {cat.active ? 'ظاهر' : 'مخفي'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`حذف التصنيف "${cat.nameAr}"؟`)) return;
                      await adminApi.deleteCategory(cat.id);
                      await onRefresh();
                      onNotify('تم حذف التصنيف');
                    }}
                    className="rounded-sm border border-rose-500/35 p-1.5 text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {subTab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="space-y-3 rounded-md border border-white/10 bg-[#0B1917] p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#F4ECE0]">{rev.authorName}</span>
                  <span className="mx-1.5 text-[#9FB5B1]">({rev.city})</span>
                  <span className="rounded-sm bg-[#335350]/35 px-2 py-0.5 text-[#F2DA9B]">
                    {rev.productName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-0.5 text-[#D8B56C]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateReview(rev.id, { approved: !rev.approved });
                      await onRefresh();
                    }}
                    className={`rounded-sm border px-2.5 py-1 ${
                      rev.approved
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {rev.approved ? 'منشور' : 'مخفي'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.deleteReview(rev.id);
                      await onRefresh();
                      onNotify('تم حذف التقييم');
                    }}
                    className="text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="text-[#CDE0DC]">&ldquo;{rev.comment}&rdquo;</p>

              <div className="flex gap-2">
                <input
                  value={replyDrafts[rev.id] ?? rev.adminReply ?? ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                  placeholder="اكتب رد دار جودي الرسمي على العميل..."
                  className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-1.5 text-[#F4ECE0]"
                />
                <button
                  type="button"
                  onClick={() => handleSaveReviewReply(rev)}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#D8B56C]/50 bg-[#D8B56C]/15 px-3 py-1.5 font-bold text-[#F2DA9B]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>حفظ الرد</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

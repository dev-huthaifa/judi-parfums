import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { Product, StoreSettings } from '../../../shared/types';
import { adminApi } from '../../lib/api';

interface AdminSettingsTabProps {
  settings: StoreSettings;
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminSettingsTab({
  settings,
  products,
  onRefresh,
  onNotify,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<StoreSettings>({ ...settings });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      await onRefresh();
      onNotify('تم حفظ إعدادات المتجر وتحديث الواجهة الحية فوراً');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('هل تريد استعادة البيانات الافتراضية الكاملة لمتجر جودي؟')) return;
    await adminApi.resetSeed();
    await onRefresh();
    onNotify('تمت استعادة البيانات الافتراضية بنجاح');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      {/* Brand & Hero Identity */}
      <div className="space-y-4 rounded-md border border-white/10 bg-[#0B1917] p-5">
        <h3 className="font-editorial text-xl font-bold text-[#F2DA9B]">
          هوية الدار والواجهة الرئيسية (Hero & Banner)
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[#CDE0DC]">اسم المتجر بالعربي</label>
            <input
              value={form.brandNameAr}
              onChange={(e) => setForm({ ...form, brandNameAr: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">اسم المتجر بالإنجليزي</label>
            <input
              dir="ltr"
              value={form.brandNameEn}
              onChange={(e) => setForm({ ...form, brandNameEn: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">الشعار اللفظي (Slogan)</label>
            <input
              value={form.sloganAr}
              onChange={(e) => setForm({ ...form, sloganAr: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[#CDE0DC]">عنوان الواجهة الرئيسية (Hero Title)</label>
          <input
            value={form.heroTitleAr}
            onChange={(e) => setForm({ ...form, heroTitleAr: e.target.value })}
            className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[#CDE0DC]">النص التعريفي للواجهة الرئيسية</label>
          <textarea
            rows={2}
            value={form.heroSubtitleAr}
            onChange={(e) => setForm({ ...form, heroSubtitleAr: e.target.value })}
            className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[#CDE0DC]">العطر الرئيسي المعروض في الـ Hero</label>
            <select
              value={form.heroFeaturedProductId}
              onChange={(e) => setForm({ ...form, heroFeaturedProductId: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-[#071110] px-3 py-2 text-[#F4ECE0]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameAr} ({p.nameEn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">شريط الإعلانات العلوي</label>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.announcementActive}
                onChange={(e) => setForm({ ...form, announcementActive: e.target.checked })}
              />
              <input
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Contact, Shipping & Free Gift Rules */}
      <div className="space-y-4 rounded-md border border-white/10 bg-[#0B1917] p-5">
        <h3 className="font-editorial text-xl font-bold text-[#F2DA9B]">
          التواصل، التوصيل والهدايا التلقائية
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[#CDE0DC]">واتساب جودي الرئيسي</label>
            <input
              dir="ltr"
              value={form.whatsappPrimary}
              onChange={(e) => setForm({ ...form, whatsappPrimary: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">واتساب جودي الثانوي</label>
            <input
              dir="ltr"
              value={form.whatsappSecondary}
              onChange={(e) => setForm({ ...form, whatsappSecondary: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">حساب إنستقرام</label>
            <input
              dir="ltr"
              value={form.instagramHandle}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[#CDE0DC]">العملة</label>
            <input
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">رسوم التوصيل</label>
            <input
              type="number"
              value={form.shippingFee}
              onChange={(e) => setForm({ ...form, shippingFee: Number(e.target.value) })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">حد التوصيل المجاني</label>
            <input
              type="number"
              value={form.freeShippingThreshold}
              onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">حد هدية المسك المجانية</label>
            <input
              type="number"
              value={form.freeGiftThreshold}
              onChange={(e) => setForm({ ...form, freeGiftThreshold: Number(e.target.value) })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[#CDE0DC]">رسالة الهدية التلقائية في السلة</label>
          <input
            value={form.freeGiftDescription}
            onChange={(e) => setForm({ ...form, freeGiftDescription: e.target.value })}
            className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
          />
        </div>
      </div>

      {/* Security & Maintenance */}
      <div className="space-y-4 rounded-md border border-white/10 bg-[#0B1917] p-5">
        <h3 className="font-editorial text-xl font-bold text-[#F2DA9B]">أمان لوحة الإدارة</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[#CDE0DC]">اسم مستخدم الإدارة</label>
            <input
              dir="ltr"
              value={form.adminUsername}
              onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[#CDE0DC]">كلمة مرور الإدارة</label>
            <input
              dir="ltr"
              type="password"
              value={form.adminPassword}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              className="w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-[#F4ECE0]"
            />
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-sm border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-rose-300 hover:bg-rose-500/20"
        >
          <RotateCcw className="h-4 w-4" />
          <span>استعادة بيانات جودي الافتراضية</span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="btn-gold-luxury inline-flex items-center gap-2 rounded-sm px-7 py-2.5 text-sm font-bold"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'جارٍ الحفظ...' : 'حفظ جميع الإعدادات'}</span>
        </button>
      </div>
    </form>
  );
}

import { Scale, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product, ProductVariant } from '../../shared/types';
import { formatPrice, GENDER_LABELS, SCENT_FAMILY_LABELS } from '../lib/utils';

interface CompareModalProps {
  isOpen: boolean;
  products: Product[];
  currencySymbol: string;
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

export function CompareModal({
  isOpen,
  products,
  currencySymbol,
  onClose,
  onRemove,
  onClear,
  onAddToCart,
}: CompareModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مقارنة عطور جودي"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="safe-pb max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-t-2xl border-t border-[#D8B56C]/35 bg-[#0A1816] p-5 shadow-2xl sm:max-h-[90vh] sm:rounded-md sm:border sm:p-6"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-[#D8B56C]" />
            <h3 className="font-editorial text-2xl font-bold text-[#F4ECE0]">
              مقارنة العطور جنباً إلى جنب
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-sm border border-white/15 px-3 py-1.5 text-xs text-[#9FB5B1] hover:border-rose-400/50 hover:text-rose-300"
              >
                مسح الكل
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 text-[#F4ECE0] hover:border-[#D8B56C]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#9FB5B1]">
            اضغط على أيقونة الميزان في بطاقة أي عطر لإضافته إلى المقارنة (حتى 3 عطور).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="w-36 p-3 text-xs font-medium text-[#9FB5B1]">المعيار</th>
                  {products.map((p) => (
                    <th key={p.id} className="p-3 align-top">
                      <div className="relative rounded-sm border border-white/10 bg-[#071110] p-3">
                        <button
                          type="button"
                          onClick={() => onRemove(p.id)}
                          aria-label={`إزالة ${p.nameAr}`}
                          className="absolute left-2 top-2 text-[#9FB5B1] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <img
                          src={p.image}
                          alt={p.nameAr}
                          className="mx-auto mb-2 h-28 w-28 rounded-sm object-cover"
                        />
                        <div className="font-editorial text-lg font-bold text-[#F4ECE0]">
                          {p.nameAr}
                        </div>
                        <div className="font-latin text-[11px] text-[#D8B56C]">{p.nameEn}</div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-xs">
                <tr>
                  <td className="p-3 text-[#9FB5B1]">العائلة العطرية</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 font-medium text-[#F4ECE0]">
                      {SCENT_FAMILY_LABELS[p.scentFamily]} • {GENDER_LABELS[p.gender]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">الأسعار والأحجام</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-[#F2DA9B]">
                      {p.variants.map((v) => (
                        <div key={v.id}>
                          {v.label}: <strong>{formatPrice(v.price, currencySymbol)}</strong>
                        </div>
                      ))}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">الثبات / الفوحان</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-[#CDE0DC]">
                      الثبات: <strong className="text-[#F2DA9B]">{p.longevity}%</strong> — الفوحان:{' '}
                      <strong className="text-[#F2DA9B]">{p.sillage}%</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">الافتتاحية</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-[#CDE0DC]">
                      {p.pyramid.top.join('، ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">قلب العطر</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-[#CDE0DC]">
                      {p.pyramid.heart.join('، ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">القاعدة العطرية</td>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-[#CDE0DC]">
                      {p.pyramid.base.join('، ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 text-[#9FB5B1]">إجراء سريع</td>
                  {products.map((p) => {
                    const v = p.variants[p.variants.length - 1] || p.variants[0];
                    return (
                      <td key={p.id} className="p-3">
                        <button
                          type="button"
                          onClick={() => v && onAddToCart(p, v)}
                          className="btn-gold-luxury inline-flex items-center gap-1.5 rounded-sm px-4 py-2 text-xs font-bold"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>أضف {v?.label}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

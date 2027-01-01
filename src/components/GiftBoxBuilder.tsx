import { useMemo, useState } from 'react';
import { Check, Gift, Sparkles, ShoppingBag } from 'lucide-react';
import type { OrderItem, Product } from '../../shared/types';
import { formatPrice } from '../lib/utils';
import { assetUrl } from '../lib/assets';

interface GiftBoxBuilderProps {
  products: Product[];
  currencySymbol: string;
  onAddCustomGift: (item: OrderItem) => void;
}

const BOX_STYLES = [
  {
    id: 'royal-box',
    name: 'صندوق جودي المخملي الملكي',
    desc: 'صندوق فاخر باللون الزمردي مع بطانة مخملية وختم ذهبي',
    price: 2000,
  },
  {
    id: 'signature-bag',
    name: 'حقيبة جودي الفاخرة مع تغليف حريري',
    desc: 'حقيبة جودي الرسمية مع ورق معطّر وبطاقة إهداء فاخرة',
    price: 0,
  },
];

const RIBBON_OPTIONS = [
  { id: 'gold', name: 'ذهبي ملكي', color: '#D8B56C' },
  { id: 'emerald', name: 'زمردي جودي', color: '#335350' },
  { id: 'rose', name: 'وردي مخملي', color: '#B4567B' },
  { id: 'ivory', name: 'عاجي كلاسيكي', color: '#EFE5D5' },
];

export function GiftBoxBuilder({
  products,
  currencySymbol,
  onAddCustomGift,
}: GiftBoxBuilderProps) {
  const perfumeOptions = useMemo(
    () => products.filter((p) => p.scentFamily !== 'bakhoor' && p.scentFamily !== 'musk'),
    [products]
  );
  const pairingOptions = useMemo(
    () => products.filter((p) => p.scentFamily === 'bakhoor' || p.scentFamily === 'musk'),
    [products]
  );

  const [selectedPerfumeId, setSelectedPerfumeId] = useState<string>(
    perfumeOptions[0]?.id || products[0]?.id || ''
  );
  const [selectedPairingId, setSelectedPairingId] = useState<string>(
    pairingOptions[0]?.id || ''
  );
  const [boxStyleId, setBoxStyleId] = useState<string>(BOX_STYLES[0].id);
  const [ribbonId, setRibbonId] = useState<string>(RIBBON_OPTIONS[0].id);
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [cardMessage, setCardMessage] = useState('لأنك تستحقين رائحة فريدة لا تُنسى... كل عام وأنتِ بخير');
  const [added, setAdded] = useState(false);

  const perfume =
    perfumeOptions.find((p) => p.id === selectedPerfumeId) || perfumeOptions[0] || products[0];
  const pairing = pairingOptions.find((p) => p.id === selectedPairingId) || null;
  const box = BOX_STYLES.find((b) => b.id === boxStyleId) || BOX_STYLES[0];
  const ribbon = RIBBON_OPTIONS.find((r) => r.id === ribbonId) || RIBBON_OPTIONS[0];

  if (!perfume) return null;

  const perfumeVariant = perfume.variants[perfume.variants.length - 1] || perfume.variants[0];
  const pairingVariant = pairing
    ? pairing.variants[0]
    : null;

  const rawTotal = (perfumeVariant?.price || 0) + (pairingVariant?.price || 0) + box.price;
  // Automatic luxury bundle discount when pairing a perfume with bakhoor or musk!
  const bundleSavings = pairing ? 2000 : 0;
  const finalPrice = Math.max(0, rawTotal - bundleSavings);

  const handleAddGift = () => {
    const extras = pairing ? [`${pairing.nameAr} (${pairingVariant?.label || ''})`] : [];
    const customItem: OrderItem = {
      id: `gift_${Date.now().toString(36)}`,
      isCustomGift: true,
      productId: perfume.id,
      nameAr: pairing
        ? `هدية جودي المصمّمة: ${perfume.nameAr} + ${pairing.nameAr}`
        : `هدية جودي المصمّمة: ${perfume.nameAr}`,
      nameEn: 'Custom Judi Gift Box',
      variantLabel: `${perfumeVariant?.label || '50 مل'} • ${box.name}`,
      unitPrice: finalPrice,
      quantity: 1,
      image: perfume.image,
      giftMeta: {
        boxStyle: box.name,
        ribbonColor: ribbon.name,
        cardMessage: cardMessage.trim(),
        recipientName: recipientName.trim(),
        senderName: senderName.trim(),
        extras,
      },
    };
    onAddCustomGift(customItem);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <section id="gift-atelier" className="relative py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <div className="mb-2 inline-flex items-center gap-2 text-xs text-[#D8B56C]">
            <Gift className="h-4 w-4" />
            <span>استوديو الإهداء الفاخر</span>
          </div>
          <h2 className="font-editorial text-3xl font-bold text-[#F4ECE0] sm:text-4xl">
            صمّم هديتك الملكية من جودي
          </h2>
          <p className="mt-2 text-sm text-[#9FB5B1]">
            نسّق صندوق الهدايا بنفسك، أضف بخوراً أو مسكاً واحصل على خصم باقة فوري، واكتب إهداءك
            ليظهر مباشرة على بطاقة جودي المذهّبة.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Configurator Controls */}
          <div className="space-y-6 rounded-md border border-[#D8B56C]/20 bg-[#0B1917]/90 p-6 lg:col-span-7">
            {/* Step 1: Select Main Perfume */}
            <div>
              <div className="mb-2.5 text-sm font-bold text-[#F4ECE0]">
                1. اختر العطر الرئيسي (50 مل)
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {perfumeOptions.slice(0, 6).map((p) => {
                  const v = p.variants[p.variants.length - 1] || p.variants[0];
                  const active = p.id === perfume.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPerfumeId(p.id)}
                      className={`flex items-center gap-2.5 rounded-sm border p-2.5 text-right transition-all ${
                        active
                          ? 'border-[#D8B56C] bg-[#D8B56C]/15'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <img
                        src={p.image}
                        alt={p.nameAr}
                        className="h-11 w-11 shrink-0 rounded-sm object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#F4ECE0]">{p.nameAr}</div>
                        <div className="text-[11px] text-[#D8B56C]">
                          {formatPrice(v?.price || 0, currencySymbol)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Optional Bakhoor/Musk Pairing */}
            {pairingOptions.length > 0 && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="text-sm font-bold text-[#F4ECE0]">
                    2. أضف رفيق العطر (بخور أو مسك)
                  </div>
                  <span className="rounded-sm border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                    خصم باقة فوري 2,000 {currencySymbol}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPairingId('')}
                    className={`rounded-sm border p-3 text-right text-xs transition-all ${
                      selectedPairingId === ''
                        ? 'border-[#D8B56C] bg-[#D8B56C]/15 text-[#F2DA9B]'
                        : 'border-white/10 bg-white/[0.02] text-[#9FB5B1]'
                    }`}
                  >
                    <div className="font-bold">العطر وحده</div>
                    <div className="mt-0.5 opacity-80">بدون إضافة ثانية</div>
                  </button>
                  {pairingOptions.map((item) => {
                    const v = item.variants[0];
                    const active = item.id === selectedPairingId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPairingId(item.id)}
                        className={`flex items-center gap-2.5 rounded-sm border p-2.5 text-right transition-all ${
                          active
                            ? 'border-[#D8B56C] bg-[#D8B56C]/15'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          className="h-10 w-10 shrink-0 rounded-sm object-cover"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#F4ECE0]">
                            {item.nameAr}
                          </div>
                          <div className="text-[11px] text-[#D8B56C]">
                            +{formatPrice(v?.price || 0, currencySymbol)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Packaging & Ribbon */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-sm font-bold text-[#F4ECE0]">
                  3. نوع التغليف الفاخر
                </div>
                <div className="space-y-2">
                  {BOX_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setBoxStyleId(style.id)}
                      className={`w-full rounded-sm border p-3 text-right transition-all ${
                        style.id === boxStyleId
                          ? 'border-[#D8B56C] bg-[#D8B56C]/15'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[#F4ECE0]">
                        <span>{style.name}</span>
                        <span className="text-[#D8B56C]">
                          {style.price === 0 ? 'مجاناً' : `+${formatPrice(style.price, currencySymbol)}`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9FB5B1]">{style.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-sm font-bold text-[#F4ECE0]">
                  4. لون الشريط الحريري
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {RIBBON_OPTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRibbonId(r.id)}
                      className={`flex items-center gap-2 rounded-sm border px-3 py-2.5 text-xs transition-all ${
                        r.id === ribbonId
                          ? 'border-[#D8B56C] bg-[#D8B56C]/15 text-[#F2DA9B]'
                          : 'border-white/10 bg-white/[0.02] text-[#9FB5B1]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: r.color }}
                      />
                      <span>{r.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 4: Calligraphic Gift Message */}
            <div className="space-y-3 border-t border-white/10 pt-5">
              <label htmlFor="gift-card-message" className="block text-sm font-bold text-[#F4ECE0]">
                5. نص بطاقة الإهداء المذهّبة
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  id="gift-recipient-name"
                  name="recipientName"
                  aria-label="اسم المُهدى إليه"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="إلى: (اسم المُهدى إليه)"
                  className="rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                />
                <input
                  id="gift-sender-name"
                  name="senderName"
                  aria-label="اسم المُرسل"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="من: (اسمك)"
                  className="rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                />
              </div>
              <textarea
                id="gift-card-message"
                name="cardMessage"
                rows={2}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="اكتب رسالتك الخاصة هنا..."
                className="w-full rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
              />
            </div>
          </div>

          {/* Live Embossed Gift Card & Summary Preview */}
          <div className="flex flex-col justify-between rounded-md border border-[#D8B56C]/30 bg-gradient-to-b from-[#132926] via-[#0B1A18] to-[#071110] p-6 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center justify-between text-xs text-[#D8B56C]">
                <span>معاينة حية لهديتك</span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: ribbon.color }}
                  />
                  شريط {ribbon.name}
                </span>
              </div>

              {/* Embossed Ivory Gift Card Preview */}
              <div
                className="relative overflow-hidden rounded-sm border-2 bg-[#F5EFE4] p-6 text-center text-[#1B3330] shadow-xl"
                style={{ borderColor: ribbon.color }}
              >
                {/* Decorative Ribbon Accent */}
                <div
                  className="absolute inset-x-0 top-0 h-2"
                  style={{ backgroundColor: ribbon.color }}
                />

                <img
                  src={assetUrl('/brand/logo-emerald.png')}
                  alt="شعار جودي"
                  className="mx-auto h-12 w-auto object-contain opacity-90"
                />

                <div className="mt-3 text-xs text-[#335350]/80">
                  {recipientName ? `إلى الغالي / ${recipientName}` : 'إلى من يليق بهم التميز'}
                </div>

                <p className="font-calligraphy my-4 min-h-[60px] text-xl leading-relaxed text-[#142624]">
                  {cardMessage || 'رائحة فريدة لا تُنسى'}
                </p>

                <div className="border-t border-[#335350]/20 pt-2.5 text-xs font-medium text-[#335350]">
                  {senderName ? `بكل محبة — ${senderName}` : 'مع أطيب الأمنيات من دار جودي'}
                </div>
              </div>

              {/* Included items recap */}
              <div className="mt-5 space-y-2.5 rounded-sm border border-white/10 bg-black/25 p-4 text-xs">
                <div className="flex items-center justify-between text-[#CDE0DC]">
                  <span>
                    {perfume.nameAr} ({perfumeVariant?.label})
                  </span>
                  <span className="font-bold text-[#F4ECE0]">
                    {formatPrice(perfumeVariant?.price || 0, currencySymbol)}
                  </span>
                </div>
                {pairing && pairingVariant && (
                  <div className="flex items-center justify-between text-[#CDE0DC]">
                    <span>
                      {pairing.nameAr} ({pairingVariant.label})
                    </span>
                    <span className="font-bold text-[#F4ECE0]">
                      {formatPrice(pairingVariant.price, currencySymbol)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#CDE0DC]">
                  <span>{box.name}</span>
                  <span className="font-bold text-[#F4ECE0]">
                    {box.price === 0 ? 'مجاني' : formatPrice(box.price, currencySymbol)}
                  </span>
                </div>
                {bundleSavings > 0 && (
                  <div className="flex items-center justify-between text-emerald-400">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      خصم تنسيق الباقة الفاخرة
                    </span>
                    <span className="font-bold">-{formatPrice(bundleSavings, currencySymbol)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="mb-4 flex items-baseline justify-between">
                <span className="text-sm text-[#9FB5B1]">إجمالي الهدية المصمّمة</span>
                <div className="text-left">
                  <div className="text-2xl font-bold text-[#F2DA9B]">
                    {formatPrice(finalPrice, currencySymbol)}
                  </div>
                  {bundleSavings > 0 && (
                    <div className="text-xs text-[#9FB5B1] line-through">
                      {formatPrice(rawTotal, currencySymbol)}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddGift}
                className="btn-gold-luxury flex w-full items-center justify-center gap-2 rounded-sm py-3.5 text-sm font-bold"
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>تمت إضافة الهدية المصمّمة للسلة</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>أضف الهدية المصمّمة إلى السلة</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

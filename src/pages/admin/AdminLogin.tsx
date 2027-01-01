import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, ShieldCheck, User } from 'lucide-react';
import { adminApi, setAdminToken } from '../../lib/api';
import { assetUrl } from '../../lib/assets';

interface AdminLoginProps {
  onSuccess: () => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('judi2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(username, password);
      setAdminToken(res.token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#071110] px-4 py-12">
      <div className="w-full max-w-md rounded-md border border-[#D8B56C]/30 bg-gradient-to-b from-[#112422] via-[#0A1816] to-[#071110] p-8 shadow-2xl">
        <div className="text-center">
          <img
            src={assetUrl('/brand/logo-white.png')}
            alt="JUDI"
            className="mx-auto h-16 w-auto object-contain"
          />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-sm border border-[#D8B56C]/30 bg-[#335350]/25 px-3 py-1 text-xs text-[#F2DA9B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>نظام الإدارة الكاملة لدار جودي</span>
          </div>
          <h1 className="mt-3 font-editorial text-2xl font-bold text-[#F4ECE0]">
            تسجيل دخول الإدارة
          </h1>
          <p className="mt-1 text-xs text-[#9FB5B1]">
            إدارة المنتجات، المخزون، الطلبات، العروض، الكوبونات وإعدادات المتجر
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#CDE0DC]">اسم المستخدم</label>
            <div className="relative">
              <User className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB5B1]" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-sm border border-white/15 bg-black/30 py-2.5 pl-3 pr-9 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#CDE0DC]">كلمة المرور</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB5B1]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-sm border border-white/15 bg-black/30 py-2.5 pl-3 pr-9 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-sm border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold-luxury w-full rounded-sm py-3 text-sm font-bold disabled:opacity-60"
          >
            {loading ? 'جارٍ التحقق...' : 'دخول إلى لوحة الإدارة'}
          </button>
        </form>

        <div className="mt-5 rounded-sm border border-white/10 bg-black/25 p-3 text-center text-[11px] text-[#9FB5B1]">
          بيانات الدخول الافتراضية:{' '}
          <strong className="text-[#F2DA9B]" dir="ltr">
            admin
          </strong>{' '}
          /{' '}
          <strong className="text-[#F2DA9B]" dir="ltr">
            judi2026
          </strong>{' '}
          (يمكنك تغييرها من الإعدادات)
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#CDE0DC] hover:text-[#F2DA9B]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة إلى واجهة المتجر</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

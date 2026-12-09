'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Microscope } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await login(username, password);
    setLoading(false);

    if (res.success) {
      const rawNext =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next') || '/'
          : '/';
      const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
      router.replace(safeNext);
    } else {
      setError(res.error || 'فشل تسجيل الدخول');
    }
  };

  return (
    <div className="min-h-dvh bg-slate-900 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 text-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="inline-flex w-16 h-16 rounded-2xl bg-teal-500 text-white items-center justify-center font-bold shadow-xl shadow-teal-500/20">
          <Microscope className="w-8 h-8" strokeWidth={2} />
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-white keep-white tracking-tight">
          El-Obour Hospital Laboratory
        </h2>
        <p className="text-sm text-teal-400 font-arabic font-semibold">
          معمل مستشفي العبور للتحاليل الطبية — نظام إدارة المعامل LabWise
        </p>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800 py-6 px-5 sm:py-8 sm:px-10 shadow-2xl rounded-2xl border border-slate-700/80 space-y-6">
          <div className="flex items-center justify-center gap-2 text-xs text-teal-300 bg-teal-950/50 border border-teal-800/60 rounded-xl py-2 px-3 font-arabic">
            <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>نظام المعمل محمي — يرجى تسجيل الدخول بحسابك للمتابعة</span>
          </div>

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-500 text-red-300 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Username / اسم المستخدم
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                className="w-full min-h-[44px] px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-base sm:text-sm text-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Password / كلمة المرور
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-base sm:text-sm text-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold rounded-lg text-sm shadow-lg transition cursor-pointer"
            >
              {loading ? 'جاري التحقق...' : 'تسجيل الدخول (Sign In)'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-700/80 text-center text-[11px] text-slate-400 font-arabic">
            لتغيير كلمة المرور أو إدارة حسابات الموظفين، انتقل إلى الإعدادات ← الأمان وكلمات المرور بعد تسجيل الدخول بحساب المدير.
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 mt-6">
          LabWise LIS • Protected Local &amp; Tailscale Network
        </div>
      </div>
    </div>
  );
}

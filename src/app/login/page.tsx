'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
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
      const safeNext =
        rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\')
          ? rawNext
          : '/';
      router.replace(safeNext);
    } else {
      setError(res.error || 'فشل تسجيل الدخول');
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F4F4] flex flex-col items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 text-[#0F0F0F]">
      <div className="w-full max-w-[940px] bg-white rounded-[28px] border border-[#EEEEEE] shadow-vora-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Cobalt Brand Panel */}
        <div className="md:col-span-5 bg-[#2953E8] text-white p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-[#09268A]/45 pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[16px] overflow-hidden ring-2 ring-white/25 shadow-lg shrink-0 bg-[#1B42CC]">
                <img
                  src="/labwise-logo.png"
                  alt="LabWise LIS"
                  className="w-full h-full object-cover block"
                />
              </div>
              <span className="font-vora-display text-3xl text-white keep-white tracking-tight">
                LabWise.
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <h1 dir="rtl" className="text-xl sm:text-2xl font-bold text-white keep-white leading-snug font-arabic">
                معمل مستشفى العبور للتحاليل الطبية
              </h1>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                El-Obour Hospital Laboratory Information System — Automated Analyzer Bridge, Thermal Barcodes &amp; Verified Clinical Reports.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center gap-2 text-xs text-white/90 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#54D969] shrink-0" aria-hidden="true" />
            <span>Local Network Protected • Encrypted Session</span>
          </div>
        </div>

        {/* Right Clean White Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-6 bg-white">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold text-[#0F0F0F] tracking-tight">
              Sign In
            </h2>
            <p dir="rtl" className="text-xs sm:text-sm text-[#858585] font-arabic">
              نظام المعمل محمي — يرجى تسجيل الدخول بحسابك للمتابعة
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#2953E8] bg-[#EEF2FF] rounded-2xl py-2.5 px-4 font-arabic font-medium">
            <Lock className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>تسجيل دخول آمن لإدارة الفحوصات والنتائج المخبرية</span>
          </div>

          {error && (
            <div className="p-3.5 bg-[#FFEBEB] text-[#FF4C41] rounded-2xl text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-[#404040] mb-1.5">
                Username / اسم المستخدم
              </label>
              <input
                id="login-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                className="w-full min-h-[48px] px-4 py-2.5 bg-white border border-[#EAEAEA] rounded-2xl text-base sm:text-sm text-[#0F0F0F] placeholder-[#666666] focus-visible:ring-2 focus-visible:ring-[#2953E8]/40 focus-visible:border-[#2953E8] focus-visible:outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#404040] mb-1.5">
                Password / كلمة المرور
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[48px] px-4 py-2.5 bg-white border border-[#EAEAEA] rounded-2xl text-base sm:text-sm text-[#0F0F0F] placeholder-[#666666] focus-visible:ring-2 focus-visible:ring-[#2953E8]/40 focus-visible:border-[#2953E8] focus-visible:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[50px] py-3 bg-[#2953E8] hover:bg-[#1F43C3] disabled:opacity-50 text-white font-semibold rounded-[18px] text-sm shadow-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2953E8]/60 focus-visible:ring-offset-2 transition-colors cursor-pointer mt-2"
            >
              {loading ? 'جاري التحقق...' : 'تسجيل الدخول (Sign In)'}
            </button>
          </form>

          <div dir="rtl" className="pt-4 border-t border-[#F0F0F0] text-center text-[11px] text-[#9B9B9B] font-arabic">
            لتغيير كلمة المرور أو إدارة حسابات الموظفين، انتقل إلى الإعدادات ← الأمان وكلمات المرور بعد تسجيل الدخول بحساب المدير.
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-[#9B9B9B] mt-6">
        LabWise LIS • El-Obour Hospital Laboratory
      </div>
    </div>
  );
}

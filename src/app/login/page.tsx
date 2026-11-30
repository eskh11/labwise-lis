'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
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
      router.push('/');
    } else {
      setError(res.error || 'Authentication failed');
    }
  };

  const handleQuickLogin = async (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setLoading(true);
    const res = await login(user, pass);
    setLoading(false);
    if (res.success) {
      router.push('/');
    }
  };

  return (
    <div className="min-h-dvh bg-slate-900 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 text-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="inline-flex w-16 h-16 rounded-2xl bg-teal-500 text-white items-center justify-center font-bold text-3xl shadow-xl shadow-teal-500/20">
          🔬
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
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin or doctor"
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
              {loading ? 'Authenticating...' : 'Sign In (تسجيل الدخول)'}
            </button>
          </form>

          {/* Quick Demo Login Cards */}
          <div className="pt-4 border-t border-slate-700/80 space-y-3">
            <div className="text-center text-xs text-slate-400 font-semibold uppercase tracking-wider">
              ⚡ Quick 1-Click Role Login
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                className="p-2.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-left transition"
              >
                <div className="font-bold text-teal-400 flex items-center gap-1">
                  <span>🛡️</span> Admin
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 font-arabic">مدير النظام بالكامل</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('doctor', 'doctor123')}
                className="p-2.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-left transition"
              >
                <div className="font-bold text-emerald-400 flex items-center gap-1">
                  <span>🩺</span> Pathologist
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 font-arabic">اعتماد النتائج والتقارير</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('tech', 'tech123')}
                className="p-2.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-left transition"
              >
                <div className="font-bold text-sky-400 flex items-center gap-1">
                  <span>🔬</span> Technologist
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 font-arabic">إدخال النتائج والأجهزة</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('reception', 'rec123')}
                className="p-2.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-left transition"
              >
                <div className="font-bold text-amber-400 flex items-center gap-1">
                  <span>📋</span> Receptionist
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 font-arabic">الاستقبال والخزينة</div>
              </button>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 mt-6">
          LabWise LIS • Fully Self-Hosted • Zero External Dependencies
        </div>
      </div>
    </div>
  );
}

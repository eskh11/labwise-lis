'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ManagedUser {
  id: string;
  username: string;
  fullName: string;
  fullNameAr?: string | null;
  role: 'admin' | 'doctor' | 'technician' | 'receptionist';
  isActive: boolean;
  usesDefaultPassword: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام (Admin)',
  doctor: 'استشاري تحاليل (Doctor)',
  technician: 'أخصائي معمل (Tech)',
  receptionist: 'استقبال وخزينة (Reception)',
};

export default function SecuritySettingsPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Change own password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingOwn, setChangingOwn] = useState(false);
  const [ownMsg, setOwnMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin user management state
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  // Add new user state
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newFullNameAr, setNewFullNameAr] = useState('');
  const [newRole, setNewRole] = useState<'technician' | 'receptionist' | 'doctor' | 'admin'>('technician');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  const loadUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/users', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [isAdmin]);

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnMsg(null);

    if (newPassword.length < 6) {
      setOwnMsg({ type: 'err', text: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setOwnMsg({ type: 'err', text: 'كلمة المرور الجديدة وتأكيدها غير متطابقين' });
      return;
    }

    setChangingOwn(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setOwnMsg({ type: 'ok', text: data.message || 'تم تحديث كلمة المرور بنجاح' });
        loadUsers();
      } else {
        setOwnMsg({ type: 'err', text: data.error || 'تعذر تغيير كلمة المرور' });
      }
    } catch (e: any) {
      setOwnMsg({ type: 'err', text: e?.message || 'خطأ في الاتصال بالخادم' });
    } finally {
      setChangingOwn(false);
    }
  };

  const handleResetUserPassword = async (userId: string) => {
    setAdminMsg(null);
    if (resetPasswordValue.length < 6) {
      setAdminMsg({ type: 'err', text: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' });
      return;
    }
    setSavingUserId(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: resetPasswordValue }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
        setResetTargetId(null);
        setResetPasswordValue('');
        setAdminMsg({ type: 'ok', text: `تم تغيير كلمة مرور المستخدم (${data.user.username}) بنجاح، وسيُطلب منه الدخول بالكلمة الجديدة.` });
      } else {
        setAdminMsg({ type: 'err', text: data.error || 'فشل تحديث كلمة المرور' });
      }
    } catch (e: any) {
      setAdminMsg({ type: 'err', text: e?.message || 'خطأ في الاتصال' });
    } finally {
      setSavingUserId(null);
    }
  };

  const handleToggleActive = async (target: ManagedUser) => {
    setAdminMsg(null);
    setSavingUserId(target.id);
    try {
      const res = await fetch(`/api/users/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u.id === target.id ? data.user : u)));
        setAdminMsg({
          type: 'ok',
          text: data.user.isActive
            ? `تم تفعيل حساب ${target.username}`
            : `تم تعطيل حساب ${target.username} وإيقاف جلساته`,
        });
      } else {
        setAdminMsg({ type: 'err', text: data.error || 'تعذر تغيير حالة الحساب' });
      }
    } catch (e: any) {
      setAdminMsg({ type: 'err', text: e?.message || 'خطأ في الاتصال' });
    } finally {
      setSavingUserId(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setCreatingUser(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newUsername,
          fullName: newFullName,
          fullNameAr: newFullNameAr,
          role: newRole,
          password: newUserPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers((prev) => [...prev, data.user]);
        setNewUsername('');
        setNewFullName('');
        setNewFullNameAr('');
        setNewUserPassword('');
        setShowAddUser(false);
        setAdminMsg({ type: 'ok', text: `تم إنشاء حساب (${data.user.username}) بنجاح` });
      } else {
        setAdminMsg({ type: 'err', text: data.error || 'تعذر إنشاء الحساب' });
      }
    } catch (e: any) {
      setAdminMsg({ type: 'err', text: e?.message || 'خطأ في الاتصال' });
    } finally {
      setCreatingUser(false);
    }
  };

  const defaultUsersCount = users.filter((u) => u.usesDefaultPassword).length;

  return (
    <div className="space-y-6">
      {/* Section 1: Change Current User Password */}
      <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
              <span>تغيير كلمة المرور لحسابك الحالي ({user?.username || '...'})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              عند تغيير كلمة المرور يتم تسجيل الخروج تلقائياً من أي أجهزة أخرى تستخدم نفس الحساب.
            </p>
          </div>
        </div>

        {ownMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold border ${
              ownMsg.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {ownMsg.text}
          </div>
        )}

        <form onSubmit={handleChangeOwnPassword} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              كلمة المرور الحالية
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              كلمة المرور الجديدة (6+ أحرف)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              تأكيد كلمة المرور الجديدة
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="••••••••"
            />
          </div>
          <div className="md:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              disabled={changingOwn}
              className="min-h-[42px] sm:min-h-[38px] px-5 py-2 brand-blue-pill hover:brightness-105 disabled:opacity-50 text-white keep-white text-xs font-bold rounded-pill shadow-brand-blue transition cursor-pointer whitespace-nowrap"
            >
              {changingOwn ? 'جاري التحديث...' : 'حفظ كلمة المرور الجديدة'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 2: Admin Staff Account & Password Management */}
      {isAdmin && (
        <div className="bg-white p-5 sm:p-6 rounded-[20px] border border-[#F0F0F0] shadow-vora-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F0F0F0] pb-3">
            <div>
              <h3 className="font-bold text-base text-[#0F0F0F] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2953E8] shrink-0" strokeWidth={2} />
                <span>إدارة حسابات المعمل وكلمات المرور (Admin)</span>
              </h3>
              <p className="text-xs text-[#858585] mt-0.5">
                تحكم في حسابات الاستقبال والأطباء والفنيين — غيّر كلمات المرور الافتراضية أو عطّل أي حساب فوراً.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser((prev) => !prev)}
              className="min-h-[40px] sm:min-h-[36px] px-4 py-1.5 brand-blue-pill hover:brightness-105 text-white keep-white text-xs font-bold rounded-pill shadow-brand-blue transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {showAddUser ? 'إغلاق نموذج الإضافة' : '+ إضافة حساب موظف جديد'}
            </button>
          </div>

          {defaultUsersCount > 0 && (
            <div className="p-4 bg-[#09268A] text-white rounded-2xl text-xs font-semibold flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#29D1E8] shrink-0 mt-0.5" strokeWidth={2.2} />
              <div>
                يوجد <strong>{defaultUsersCount}</strong> حساب ما زال يستخدم كلمة المرور الافتراضية (مثل admin123 / tech123). يرجى تغييرها فوراً قبل تشغيل الجهاز التاني على الشبكة.
              </div>
            </div>
          )}

          {adminMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border ${
                adminMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {adminMsg.text}
            </div>
          )}

          {showAddUser && (
            <form onSubmit={handleCreateUser} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">اسم المستخدم (بالإنجليزي) *</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g. ahmed_tech"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم بالإنجليزي *</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Ahmed Hassan"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم بالعربي</label>
                <input
                  type="text"
                  dir="rtl"
                  value={newFullNameAr}
                  onChange={(e) => setNewFullNameAr(e.target.value)}
                  placeholder="أحمد حسن"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white font-arabic"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الصلاحية (Role) *</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                >
                  <option value="receptionist">استقبال وخزينة (Receptionist)</option>
                  <option value="technician">أخصائي معمل (Technician)</option>
                  <option value="doctor">استشاري تحاليل (Doctor)</option>
                  <option value="admin">مدير النظام (Admin)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">كلمة المرور (6+ أحرف) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="w-full min-h-[38px] py-2 px-4 brand-blue-pill hover:brightness-105 text-white keep-white text-xs font-bold rounded-pill shadow-brand-blue transition cursor-pointer whitespace-nowrap"
                >
                  {creatingUser ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
                </button>
              </div>
            </form>
          )}

          {loadingUsers ? (
            <div className="py-6 text-center text-xs text-slate-500">جاري تحميل الحسابات...</div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {users.map((u) => (
                <div key={u.id} className="p-3.5 bg-white hover:bg-slate-50/70 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {u.fullNameAr || u.fullName}
                        </span>
                        <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          @{u.username}
                        </span>
                        <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                        {!u.isActive && (
                          <span className="text-[11px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                            موقوف
                          </span>
                        )}
                        {u.usesDefaultPassword && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="w-3 h-3 shrink-0 text-blue-600" strokeWidth={2.2} />
                            <span>باسورد افتراضي</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">{u.fullName}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetId(resetTargetId === u.id ? null : u.id);
                          setResetPasswordValue('');
                        }}
                        className="h-8 px-3.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-pill text-xs font-bold transition cursor-pointer whitespace-nowrap"
                      >
                        تغيير كلمة المرور
                      </button>
                      {u.id !== user?.id && (
                        <button
                          type="button"
                          disabled={savingUserId === u.id}
                          onClick={() => handleToggleActive(u)}
                          className={`h-8 px-3.5 rounded-pill text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                            u.isActive
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {u.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                        </button>
                      )}
                    </div>
                  </div>

                  {resetTargetId === u.id && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                      <input
                        type="password"
                        minLength={6}
                        value={resetPasswordValue}
                        onChange={(e) => setResetPasswordValue(e.target.value)}
                        placeholder={`كلمة المرور الجديدة لحساب ${u.username} (6+ أحرف)`}
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-pill bg-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingUserId === u.id}
                          onClick={() => handleResetUserPassword(u.id)}
                          className="h-8 px-4 brand-blue-pill hover:brightness-105 text-white keep-white text-xs font-bold rounded-pill shadow-brand-blue transition cursor-pointer whitespace-nowrap"
                        >
                          {savingUserId === u.id ? 'جاري الحفظ...' : 'حفظ'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTargetId(null);
                            setResetPasswordValue('');
                          }}
                          className="h-8 px-3.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-pill whitespace-nowrap cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Cloud,
  LogIn,
  LogOut,
  Search,
  Shield,
  UserPlus,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { UserRole } from '../domain/types';

const ROLES: { value: UserRole; label: string; scope: string }[] = [
  { value: 'platform_admin', label: 'Platform Admin', scope: 'Akses penuh tata kelola, otonomi agent & persetujuan kritis' },
  { value: 'org_owner', label: 'Organization Owner', scope: 'Pemilik organisasi, manajemen anggota & persetujuan kritis' },
  { value: 'org_admin', label: 'Organization Admin', scope: 'Kelola anggota & proyek organisasi (tanpa deploy kritis)' },
  { value: 'member', label: 'Member', scope: 'Susun aplikasi & gunakan AI Agent dalam batas izin' },
  { value: 'individual', label: 'Individual User', scope: 'Ruang kerja pribadi terisolasi' },
];

export const WorkspaceSettingsView: React.FC = () => {
  const {
    firebaseUser,
    cloudStatus,
    signInWithGoogle,
    signOutUser,
    currentUserName,
    currentUserEmail,
    currentRole,
    setCurrentRole,
    activeWorkspace,
    addWorkspaceMember,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    auditLogs,
    setActiveTab,
    busyAction,
  } = usePlatform();

  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<UserRole>('member');
  const [auditSearch, setAuditSearch] = useState('');

  const filteredLogs = auditLogs.filter((l) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.actorName.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      l.targetType.toLowerCase().includes(q)
    );
  });

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    addWorkspaceMember(memberName, memberEmail, memberRole);
    setMemberName('');
    setMemberEmail('');
  };

  return (
    <div className="space-y-6">
      <section className="pb-5 border-b border-slate-200 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Akun, RBAC, Notifikasi &amp; Audit Log
        </h1>
        <p className="text-sm text-slate-600">
          Kelola autentikasi Firebase, kontrol peran berbasis RBAC, anggota organisasi, notifikasi persetujuan, dan jejak audit sistem (PRD §12).
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Auth + RBAC + Organization Members */}
        <div className="lg:col-span-6 space-y-6">
          {/* Firebase Auth & Sync Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-blue-700" />
                  Autentikasi &amp; Sinkronisasi Cloud Firebase
                </h2>
                <p className="text-xs text-slate-600">{cloudStatus}</p>
              </div>
              {firebaseUser ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyAction === 'auth'}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap disabled:opacity-60"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Masuk dengan Google
                </button>
              )}
            </div>
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
              <p>
                Pengguna aktif: <strong className="text-slate-900">{currentUserName}</strong> ({currentUserEmail})
              </p>
              <p>
                Isolasi data: Setiap proyek, workspace, dan log audit dipisahkan berdasarkan kepemilikan UID terverifikasi di Firestore.
              </p>
            </div>
          </section>

          {/* RBAC Role Control */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-700" />
                Role-Based Access Control (RBAC)
              </h2>
              <p className="text-xs text-slate-500">
                Uji pembatasan hak akses antar peran (misalnya persetujuan proposal kritis dan penambahan anggota organisasi).
              </p>
            </div>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    currentRole === r.value
                      ? 'border-blue-700 bg-blue-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="rbac-role"
                    value={r.value}
                    checked={currentRole === r.value}
                    onChange={() => setCurrentRole(r.value)}
                    className="mt-0.5 text-blue-700"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900">{r.label}</p>
                    <p className="text-slate-600">{r.scope}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Organization Members */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Anggota Workspace · {activeWorkspace.name}
              </h2>
              <p className="text-xs text-slate-500">
                <span className="font-mono tabular-nums">{activeWorkspace.members.length}</span> anggota terdaftar.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {activeWorkspace.members.map((mem) => (
                <div key={mem.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{mem.name}</p>
                    <p className="text-slate-500">{mem.email}</p>
                  </div>
                  <span className="font-mono text-slate-700">{mem.role}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddMember} className="p-4 bg-slate-50/70 border-t border-slate-200 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Undang Anggota Baru</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  aria-label="Nama anggota baru"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="email"
                  aria-label="Email anggota baru"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="email@organisasi.id"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <select
                  aria-label="Peran anggota baru"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as UserRole)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="member">member</option>
                  <option value="org_admin">org_admin</option>
                  <option value="org_owner">org_owner</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Tambah Anggota
              </button>
            </form>
          </section>
        </div>

        {/* Right 6 Cols: Notifications + Searchable Audit Log */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-600" />
                <h2 className="text-base font-semibold text-slate-900">Pusat Notifikasi</h2>
              </div>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai semua dibaca
              </button>
            </div>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-5 py-3.5 space-y-1 ${n.read ? 'bg-white' : 'bg-blue-50/40'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">{n.title}</span>
                    <span className="font-mono tabular-nums text-slate-400">{n.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setActiveTab(n.actionTab);
                      }}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      Buka halaman terkait
                    </button>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs text-slate-500 hover:text-slate-800"
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Audit Log Sistem ({filteredLogs.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Rekam jejak aktivitas pengguna, persetujuan, perubahan modul, dan eksekusi AI Agent.
                </p>
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Cari catatan audit log"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter audit log..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {filteredLogs.map((log) => (
                <div key={log.id} className="px-5 py-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {log.actorName}{' '}
                      <span className="font-normal text-slate-500">({log.actorType})</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="font-medium text-slate-800">{log.action}</p>
                  <p className="text-slate-600">{log.details}</p>
                  <p className="text-slate-400 font-mono">
                    {log.targetType}/{log.targetId} · risiko: {log.riskLevel}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

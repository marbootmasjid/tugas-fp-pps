"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Bell,
  Home,
  Lock,
  Megaphone,
  Menu,
  Shield,
  Tags,
  Users,
  X,
} from "lucide-react";
import type { UserRecord } from "@/types/uc6";

export type SessionMode = "ADMIN" | "MANAGER" | "NONE";

interface AppShellProps {
  sessionMode: SessionMode;
  activeUser: UserRecord | null;
  authLoading: boolean;
  onSwitchSession: (mode: SessionMode) => void;
  children: ReactNode;
}

const ADMIN_NAV = [
  { label: "Dasbor", icon: Home, active: false },
  { label: "Manajemen Pengguna", icon: Users, active: false },
  { label: "Data Master", icon: Tags, active: true },
  { label: "Log Aktivitas Global", icon: Shield, active: false },
];

const DISABLED_TOOLTIP = "Dinonaktifkan — Fokus Final Project hanya pada Modul 7 UC 6 (Hapus Label)";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AppShell({
  sessionMode,
  activeUser,
  authLoading,
  onSwitchSession,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const displayName = activeUser?.name ?? "Tanpa Sesi (401)";
  const displayRole = activeUser?.role ?? "UNAUTHENTICATED";

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo — matches prototype Content Hub */}
      <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-9 h-9 rounded-lg bg-primary-600 flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold text-white truncate">Content Hub</h1>
          <p className="text-xs text-slate-400">Manajemen Konten</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          if (item.active) {
            return (
              <div
                key={item.label}
                aria-current="page"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-primary-600/20 text-white border-l-3 border-primary-500"
              >
                <Icon className="w-5 h-5 shrink-0 text-primary-400" />
                <span className="truncate">{item.label}</span>
              </div>
            );
          }

          return (
            <button
              key={item.label}
              type="button"
              disabled
              title={DISABLED_TOOLTIP}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 opacity-60 cursor-not-allowed"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              <Lock className="w-3.5 h-3.5 shrink-0 text-slate-600" />
            </button>
          );
        })}
      </nav>

      {/* Role Switcher (matches prototype Dev: Ganti Role slot, wired to real /api/v1/auth/login) */}
      <div className="px-3 py-3 border-t border-white/10">
        <div className="flex items-center justify-between gap-1.5 mb-2 px-2">
          <span className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
            Demo: Ganti Sesi
          </span>
          {authLoading && <span className="text-[10px] text-primary-400">memuat...</span>}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { mode: "ADMIN", label: "Admin" },
              { mode: "MANAGER", label: "Manager" },
              { mode: "NONE", label: "No Token" },
            ] as { mode: SessionMode; label: string }[]
          ).map(({ mode, label }) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSwitchSession(mode)}
              className={`text-xs py-1.5 rounded-md font-medium transition-colors ${
                sessionMode === mode
                  ? "bg-primary-600 text-white"
                  : "text-slate-400 hover:bg-white/10 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* User Profile Footer (disabled navigation) */}
      <div className="px-3 py-4 border-t border-white/10">
        <div
          title={DISABLED_TOOLTIP}
          aria-disabled="true"
          className="flex items-center gap-3 px-2 py-1.5 rounded-lg opacity-80 cursor-not-allowed"
        >
          <div className="w-8 h-8 rounded-full bg-primary-600/30 border border-primary-400/40 text-primary-100 text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(displayName)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <span className="inline-block mt-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              {displayRole}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-sidebar-bg transform transition-transform duration-300 lg:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:fixed lg:inset-y-0 bg-sidebar-bg">
        {sidebarContent}
      </aside>

      {/* Main Column */}
      <div className="lg:pl-[260px] flex flex-col min-h-screen">
        {/* Topbar — matches prototype sticky white blurred header */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-gray-200">
          <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Left: Hamburger + Breadcrumbs */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
              <nav className="hidden sm:flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
                <span
                  title={DISABLED_TOOLTIP}
                  className="text-slate-400 cursor-not-allowed"
                >
                  Dasbor Admin
                </span>
                <span className="text-gray-300">/</span>
                <span className="font-medium text-slate-800">Data Master</span>
              </nav>
              <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                FP · UC 6 (SOA)
              </span>
            </div>

            {/* Right: Disabled Notification Bell + Disabled User Menu */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled
                title={DISABLED_TOOLTIP}
                aria-label="Notifikasi (dinonaktifkan)"
                className="relative p-2 rounded-lg opacity-50 cursor-not-allowed"
              >
                <Bell className="w-5 h-5 text-gray-500" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-slate-400 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  3
                </span>
              </button>

              <button
                type="button"
                disabled
                title={DISABLED_TOOLTIP}
                className="flex items-center gap-2 p-1.5 rounded-lg opacity-65 cursor-not-allowed"
              >
                <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold flex items-center justify-center">
                  {getInitials(displayName)}
                </div>
                <span className="hidden sm:block text-sm font-medium text-slate-700">
                  {displayName}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

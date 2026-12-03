"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Bell,
  Home,
  Megaphone,
  Menu,
  Shield,
  Tags,
  Users,
  X,
} from "lucide-react";
import type { UserRecord } from "@/types/uc6";

export type SessionMode = "ADMIN" | "MANAGER" | "NONE";
export type ActivePage = "master" | "logs";

interface AppShellProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  sessionMode: SessionMode;
  activeUser: UserRecord | null;
  authLoading: boolean;
  onSwitchSession: (mode: SessionMode) => void;
  children: ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  CREATOR: "Creator",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AppShell({
  activePage,
  onSelectPage,
  sessionMode,
  activeUser,
  authLoading,
  onSwitchSession,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const displayName = activeUser?.name ?? "Tamu";
  const displayRole = activeUser ? (ROLE_LABELS[activeUser.role] ?? activeUser.role) : "Guest";
  const currentBreadcrumb = activePage === "master" ? "Data Master" : "Log Aktivitas Global";

  const navItems: Array<{
    label: string;
    icon: typeof Home;
    page?: ActivePage;
  }> = [
    { label: "Dasbor", icon: Home },
    { label: "Manajemen Pengguna", icon: Users },
    { label: "Data Master", icon: Tags, page: "master" },
    { label: "Log Aktivitas Global", icon: Shield, page: "logs" },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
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
        {navItems.map((item) => {
          const Icon = item.icon;
          const isEnabled = Boolean(item.page);
          const isActive = item.page === activePage;

          if (!isEnabled) {
            return (
              <button
                key={item.label}
                type="button"
                disabled
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 opacity-50 cursor-not-allowed"
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.page) onSelectPage(item.page);
                setSidebarOpen(false);
              }}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-primary-600/20 text-white border-l-3 border-primary-500"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-primary-400" : ""}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Role Switcher */}
      <div className="px-3 py-3 border-t border-white/10">
        <div className="flex items-center justify-between gap-1.5 mb-2 px-2">
          <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
            Ganti Role
          </span>
          {authLoading && <span className="text-[10px] text-primary-400">...</span>}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { mode: "ADMIN", label: "Admin" },
              { mode: "MANAGER", label: "Manager" },
              { mode: "NONE", label: "Tamu" },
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

      {/* User Profile Footer */}
      <div className="px-3 py-4 border-t border-white/10">
        <div
          aria-disabled="true"
          className="flex items-center gap-3 px-2 py-1.5 rounded-lg opacity-85 cursor-not-allowed"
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
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-gray-200">
          <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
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
                <span className="text-slate-400 cursor-not-allowed">Dasbor Admin</span>
                <span className="text-gray-300">/</span>
                <span className="font-medium text-slate-800">{currentBreadcrumb}</span>
              </nav>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled
                aria-label="Notifikasi"
                className="relative p-2 rounded-lg opacity-50 cursor-not-allowed"
              >
                <Bell className="w-5 h-5 text-gray-500" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500/70 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  3
                </span>
              </button>

              <button
                type="button"
                disabled
                className="flex items-center gap-2 p-1.5 rounded-lg opacity-70 cursor-not-allowed"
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

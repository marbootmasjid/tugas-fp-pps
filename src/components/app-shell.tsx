"use client";

import { useState, type ReactNode } from "react";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Shield,
  Tags,
  Users,
  X,
} from "lucide-react";
import type { UserRecord } from "@/types/uc6";

export type ActivePage = "master" | "logs";

interface AppShellProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  activeUser: UserRecord | null;
  children: ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  CREATOR: "Creator",
};

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ label: string; icon: typeof LayoutDashboard; page?: ActivePage }>;
}> = [
  {
    heading: "Utama",
    items: [{ label: "Dasbor", icon: LayoutDashboard }],
  },
  {
    heading: "Administrasi",
    items: [
      { label: "Manajemen Pengguna", icon: Users },
      { label: "Data Master", icon: Tags, page: "master" },
      { label: "Log Aktivitas Global", icon: Shield, page: "logs" },
    ],
  },
];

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
  activeUser,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const displayName = activeUser?.name ?? "Rayhan Admin";
  const displayRole = activeUser ? (ROLE_LABELS[activeUser.role] ?? activeUser.role) : "Admin";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Megaphone className="h-4 w-4" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-bold tracking-tight text-slate-900">
            Content Hub
          </span>
          <span className="truncate text-[11px] text-slate-400">Manajemen Konten</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu navigasi"
          className="ml-auto rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Menu navigasi" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.heading}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.page === activePage;

                if (!item.page) {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 opacity-60"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-slate-300" />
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
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                      isActive
                        ? "bg-blue-50 font-semibold text-blue-700"
                        : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? "text-blue-600" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer / User Identity */}
      <div className="mt-auto border-t border-slate-200 bg-slate-50/50 p-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/15">
              {getInitials(displayName)}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold text-slate-800">{displayName}</span>
              <span className="mt-0.5 inline-flex items-center self-start rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-inset ring-blue-600/10">
                {displayRole}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled
            aria-label="Keluar"
            className="cursor-not-allowed rounded-md p-1.5 text-slate-400 opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[2px] transition-opacity lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-800 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-auto lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar (clean, no breadcrumb) */}
        <header className="sticky top-0 z-20 h-16 border-b border-slate-200 bg-white/85 backdrop-blur-md">
          <div className="flex h-full items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka menu navigasi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-bold tracking-tight text-slate-800">Content Hub</span>
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                disabled
                aria-label="Notifikasi"
                className="relative cursor-not-allowed rounded-lg p-2 opacity-55"
              >
                <Bell className="h-5 w-5 text-slate-500" />
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500/75 text-[10px] font-bold text-white">
                  3
                </span>
              </button>

              <button
                type="button"
                disabled
                className="flex cursor-not-allowed items-center gap-2 rounded-lg p-1.5 opacity-75"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/15">
                  {getInitials(displayName)}
                </div>
                <span className="hidden text-sm font-medium text-slate-700 sm:block">
                  {displayName}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

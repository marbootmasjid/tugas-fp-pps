"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Search,
  Shield,
  Tags,
  Trash2,
  XCircle,
} from "lucide-react";
import AppShell, { type ActivePage } from "@/components/app-shell";
import DeleteLabelModal, { type DeleteErrorState } from "@/components/delete-label-modal";
import type { AuditLogItem, BlockingTask, MasterLabelItem, UserRecord } from "@/types/uc6";

interface ToastMessage {
  type: "success" | "error";
  text: string;
}

const ACTION_LABELS: Record<string, string> = {
  DELETE: "Hapus Label",
  SEED_INIT: "Inisialisasi Sistem",
};

function formatAuditDetail(log: AuditLogItem): string {
  const payload = log.payload ?? {};
  if (log.action === "DELETE" && typeof payload.labelName === "string") {
    return `Menghapus label "${payload.labelName}" secara permanen.`;
  }
  if (typeof payload.message === "string") {
    return payload.message;
  }
  return `Aksi ${log.action} pada modul ${log.module}.`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminWorkspacePage() {
  const [activePage, setActivePage] = useState<ActivePage>("master");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<UserRecord | null>(null);

  const [labels, setLabels] = useState<MasterLabelItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [search, setSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedLabel, setSelectedLabel] = useState<MasterLabelItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<DeleteErrorState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, text });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [labelsRes, logsRes] = await Promise.all([
        fetch("/api/v1/labels"),
        fetch("/api/v1/audit-logs?limit=25"),
      ]);
      const labelsJson = await labelsRes.json();
      const logsJson = await logsRes.json();

      if (!labelsRes.ok || !labelsJson.success) {
        throw new Error(labelsJson.error?.message || "Gagal memuat data label.");
      }
      setLabels(labelsJson.data);

      if (logsRes.ok && logsJson.success) {
        setAuditLogs(logsJson.data);
      }
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let cancelled = false;

    async function initSession() {
      try {
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "admin@kantor.id" }),
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success) {
          setAccessToken(json.data.accessToken);
          setActiveUser(json.data.user);
        }
      } catch {
        if (!cancelled) {
          showToast("error", "Gagal menginisialisasi sesi admin.");
        }
      }
    }

    void initSession();
    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [fetchData, showToast]);

  function openDeleteDialog(label: MasterLabelItem) {
    setDeleteError(null);
    setSelectedLabel(label);
  }

  function closeDeleteDialog() {
    if (isDeleting) return;
    setSelectedLabel(null);
    setDeleteError(null);
  }

  async function handleConfirmDelete(label: MasterLabelItem) {
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const headers: Record<string, string> = {};
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch(`/api/v1/admin/master-labels/${encodeURIComponent(label.id)}`, {
        method: "DELETE",
        headers,
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        const blockingTasks = json.error?.details?.blockingTasks as BlockingTask[] | undefined;
        setDeleteError({
          statusCode: res.status,
          code: json.error?.code || "REQUEST_FAILED",
          message: json.error?.message || "Penghapusan label gagal diproses.",
          blockingTasks,
        });
        showToast("error", json.error?.message || "Gagal menghapus label.");
        return;
      }

      setSelectedLabel(null);
      showToast("success", `Label "${label.name}" berhasil dihapus.`);
      await fetchData();
    } catch {
      setDeleteError({
        statusCode: 500,
        code: "NETWORK_ERROR",
        message: "Tidak dapat terhubung ke server.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  // ponytail: instant client-side filter on fetched labels avoids debounce timers & refresh button
  const filteredLabels = labels.filter((label) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      label.name.toLowerCase().includes(q) ||
      (label.description ?? "").toLowerCase().includes(q)
    );
  });

  const filteredLogs = auditLogs.filter((log) => {
    if (!logSearch.trim()) return true;
    const q = logSearch.toLowerCase();
    return (
      log.actorName.toLowerCase().includes(q) ||
      (ACTION_LABELS[log.action] || log.action).toLowerCase().includes(q) ||
      formatAuditDetail(log).toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      activePage={activePage}
      onSelectPage={(page) => {
        setActivePage(page);
        if (page === "logs") {
          void fetchData();
        }
      }}
      activeUser={activeUser}
    >
      <div className="space-y-6">
        {activePage === "master" ? (
          <>
            {/* Data Master Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Data Master</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Kelola label dan kategori konten.
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-600/45 px-4 py-2 text-sm font-medium text-white"
              >
                <Plus className="h-4 w-4" />
                Tambah Label
              </button>
            </div>

            {/* Search Bar */}
            <div className="flex items-center justify-between gap-4">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama atau deskripsi label..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              {!loading && (
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                  {filteredLabels.length} label
                </span>
              )}
            </div>

            {/* Master Labels Table */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">Memuat data label...</div>
              ) : filteredLabels.length === 0 ? (
                <div className="space-y-2 p-12 text-center">
                  <Tags className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-700">Belum ada label</p>
                  <p className="text-xs text-slate-500">
                    Tidak ada kategori label yang sesuai saat ini.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3 text-left">Warna</th>
                        <th className="px-5 py-3 text-left">Nama Label</th>
                        <th className="px-5 py-3 text-left">Deskripsi</th>
                        <th className="px-5 py-3 text-left">Penggunaan</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLabels.map((label) => (
                        <tr key={label.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <span
                              className="inline-block h-6 w-6 rounded-full border-2 border-white align-middle shadow-sm"
                              style={{ backgroundColor: label.colorHex }}
                            />
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900">{label.name}</td>
                          <td className="px-5 py-3.5 text-slate-500">{label.description || "—"}</td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                label.activeTaskCount > 0
                                  ? "bg-amber-50 text-amber-700 ring-amber-600/20"
                                  : "bg-slate-100 text-slate-600 ring-slate-500/15"
                              }`}
                            >
                              {label.activeTaskCount > 0
                                ? `${label.activeTaskCount} tugas aktif`
                                : "Tidak digunakan"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                disabled
                                aria-label={`Edit ${label.name}`}
                                className="cursor-not-allowed rounded-lg p-2 opacity-35"
                              >
                                <Pencil className="h-4 w-4 text-slate-500" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteDialog(label)}
                                className="rounded-lg p-2 transition-colors hover:bg-red-50"
                                title="Hapus"
                                aria-label={`Hapus ${label.name}`}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            {/* Global Activity Logs View */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Log Aktivitas Global
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Rekam jejak seluruh aktivitas sistem.
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-400"
              >
                <Download className="h-4 w-4" />
                Export
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Cari pengguna atau aktivitas..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              {!loading && (
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                  {filteredLogs.length} aktivitas
                </span>
              )}
            </div>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Memuat log aktivitas...
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="space-y-2 p-12 text-center">
                  <Shield className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-700">Tidak ada log</p>
                  <p className="text-xs text-slate-500">
                    Belum ada aktivitas yang cocok dengan pencarian.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3 text-left">Waktu</th>
                        <th className="px-5 py-3 text-left">Pengguna</th>
                        <th className="px-5 py-3 text-left">Aksi</th>
                        <th className="px-5 py-3 text-left">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                            {formatDateTime(log.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                            {log.actorName}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                log.action === "DELETE"
                                  ? "bg-red-50 text-red-700 ring-red-600/15"
                                  : "bg-slate-100 text-slate-700 ring-slate-500/15"
                              }`}
                            >
                              {ACTION_LABELS[log.action] || log.action}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{formatAuditDetail(log)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Floating Toast (no layout shift) */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            toast.type === "success"
              ? "border-emerald-200 bg-white text-emerald-800"
              : "border-red-200 bg-white text-red-800"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <DeleteLabelModal
        label={selectedLabel}
        isDeleting={isDeleting}
        errorState={deleteError}
        onClose={closeDeleteDialog}
        onConfirm={(label) => void handleConfirmDelete(label)}
      />
    </AppShell>
  );
}

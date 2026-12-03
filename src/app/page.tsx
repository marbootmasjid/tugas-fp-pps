"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Tags,
  Trash2,
  XCircle,
} from "lucide-react";
import AppShell, { type ActivePage, type SessionMode } from "@/components/app-shell";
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
  const [sessionMode, setSessionMode] = useState<SessionMode>("ADMIN");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<UserRecord | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [labels, setLabels] = useState<MasterLabelItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [search, setSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedLabel, setSelectedLabel] = useState<MasterLabelItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<DeleteErrorState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const sessionSeqRef = useRef(0);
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

  const switchSession = useCallback(
    async (mode: SessionMode) => {
      const seq = ++sessionSeqRef.current;
      setSessionMode(mode);
      if (mode === "NONE") {
        setAccessToken(null);
        setActiveUser(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      try {
        const email = mode === "ADMIN" ? "admin@kantor.id" : "manager@kantor.id";
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const json = await res.json();
        if (seq !== sessionSeqRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error?.message || "Gagal memuat sesi pengguna.");
        }
        setAccessToken(json.data.accessToken);
        setActiveUser(json.data.user);
      } catch (err) {
        if (seq !== sessionSeqRef.current) return;
        showToast("error", err instanceof Error ? err.message : "Gagal memuat sesi pengguna.");
      } finally {
        if (seq === sessionSeqRef.current) {
          setAuthLoading(false);
        }
      }
    },
    [showToast]
  );

  const fetchData = useCallback(
    async (keyword = "") => {
      setLoading(true);
      try {
        const qs = keyword.trim() ? `?search=${encodeURIComponent(keyword.trim())}` : "";
        const [labelsRes, logsRes] = await Promise.all([
          fetch(`/api/v1/labels${qs}`),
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
    },
    [showToast]
  );

  useEffect(() => {
    void switchSession("ADMIN");
    void fetchData();
  }, [switchSession, fetchData]);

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
      await fetchData(search);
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
          void fetchData(search);
        }
      }}
      sessionMode={sessionMode}
      activeUser={activeUser}
      authLoading={authLoading}
      onSwitchSession={(mode) => void switchSession(mode)}
    >
      <div className="space-y-6">
        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-sm ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {activePage === "master" ? (
          <>
            {/* Data Master Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Data Master</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Kelola label dan kategori konten.
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600/45 px-4 py-2 text-sm font-medium text-white cursor-not-allowed shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tambah Label
              </button>
            </div>

            {/* Search & Refresh */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void fetchData(search);
                }}
                className="relative flex-1"
              >
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama atau deskripsi label..."
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </form>
              <button
                type="button"
                onClick={() => void fetchData(search)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                Segarkan
              </button>
            </div>

            {/* Master Labels Table */}
            <section className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">Memuat data label...</div>
              ) : labels.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Tags className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">Belum ada label</p>
                  <p className="text-xs text-slate-500">
                    Tidak ada kategori label yang tersedia saat ini.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50/50">
                        <th className="text-left px-5 py-3 font-medium text-slate-500">Warna</th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">
                          Nama Label
                        </th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">
                          Deskripsi
                        </th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">
                          Penggunaan
                        </th>
                        <th className="text-right px-5 py-3 font-medium text-slate-500">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {labels.map((label) => (
                        <tr key={label.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-5 py-3">
                            <span
                              className="w-6 h-6 rounded-full inline-block border-2 border-white shadow-sm align-middle"
                              style={{ backgroundColor: label.colorHex }}
                            />
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-800">{label.name}</td>
                          <td className="px-5 py-3 text-slate-500">{label.description || "—"}</td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                label.activeTaskCount > 0
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {label.activeTaskCount > 0
                                ? `${label.activeTaskCount} tugas aktif`
                                : "Tidak digunakan"}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                disabled
                                aria-label={`Edit ${label.name}`}
                                className="p-2 rounded-lg opacity-35 cursor-not-allowed"
                              >
                                <Pencil className="w-4 h-4 text-slate-500" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteDialog(label)}
                                className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                                title="Hapus"
                                aria-label={`Hapus ${label.name}`}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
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
            {/* Global Activity Logs View — accessed via sidebar menu */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Log Aktivitas Global</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Rekam jejak seluruh aktivitas sistem.
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed shrink-0"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Cari pengguna atau aktivitas..."
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchData(search)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-gray-50 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                Segarkan
              </button>
            </div>

            <section className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Memuat log aktivitas...
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Shield className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">Tidak ada log</p>
                  <p className="text-xs text-slate-500">
                    Belum ada aktivitas yang cocok dengan pencarian.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50/50">
                        <th className="text-left px-5 py-3 font-medium text-slate-500">Waktu</th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">
                          Pengguna
                        </th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">Aksi</th>
                        <th className="text-left px-5 py-3 font-medium text-slate-500">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                            {formatDateTime(log.createdAt)}
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                            {log.actorName}
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                log.action === "DELETE"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {ACTION_LABELS[log.action] || log.action}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-600">{formatAuditDetail(log)}</td>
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

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Search,
  ShieldCheck,
  Tags,
  Trash2,
  XCircle,
} from "lucide-react";
import DeleteLabelModal, { type DeleteErrorState } from "@/components/delete-label-modal";
import type { AuditLogItem, BlockingTask, MasterLabelItem, UserRecord } from "@/types/uc6";

type SessionMode = "ADMIN" | "MANAGER" | "NONE";

interface ToastMessage {
  type: "success" | "error";
  text: string;
}

export default function MasterLabelUC6Page() {
  const [sessionMode, setSessionMode] = useState<SessionMode>("ADMIN");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<UserRecord | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [labels, setLabels] = useState<MasterLabelItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedLabel, setSelectedLabel] = useState<MasterLabelItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<DeleteErrorState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const sessionSeqRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, text });
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 5000);
  }, []);

  const switchSession = useCallback(
    async (mode: SessionMode) => {
      const seq = ++sessionSeqRef.current;
      setSessionMode(mode);
      if (mode === "NONE") {
        setAuthLoading(false);
        setAccessToken(null);
        setActiveUser(null);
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
          throw new Error(json.error?.message || "Gagal login demo.");
        }
        setAccessToken(json.data.accessToken);
        setActiveUser(json.data.user);
      } catch (err) {
        if (seq !== sessionSeqRef.current) return;
        showToast("error", err instanceof Error ? err.message : "Gagal mengatur sesi demo.");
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
          fetch("/api/v1/audit-logs?limit=10"),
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
        showToast("error", `HTTP ${res.status}: ${json.error?.message || "Gagal menghapus label."}`);
        return;
      }

      setSelectedLabel(null);
      showToast(
        "success",
        `${json.message} (Audit Log ID: ${json.data.auditLogId})`
      );
      await fetchData(search);
    } catch {
      setDeleteError({
        statusCode: 500,
        code: "NETWORK_ERROR",
        message: "Tidak dapat terhubung ke server API.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Modul 7 · Use Case 6 (4-Layer SOA)
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">
            Data Master Kategori / Label
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Client-side demo penghapusan label permanen melalui{" "}
            <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              DELETE /api/v1/admin/master-labels/:labelId
            </code>
          </p>
        </div>

        {/* Session Role Switcher for Demo */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Sesi Demo ({authLoading ? "memuat..." : activeUser ? `${activeUser.name} · ${activeUser.role}` : "Tanpa Token"})
          </p>
          <div className="flex items-center gap-1.5">
            {(["ADMIN", "MANAGER", "NONE"] as SessionMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => void switchSession(mode)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  sessionMode === mode
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {mode === "NONE" ? "Tanpa Token (401)" : mode === "MANAGER" ? "Manager (403)" : "Admin (200/409)"}
              </button>
            ))}
          </div>
        </div>
      </header>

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
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </form>
        <button
          type="button"
          onClick={() => void fetchData(search)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Segarkan
        </button>
      </div>

      {/* Master Labels Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat data label...</div>
        ) : labels.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Tags className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">Tidak ada label ditemukan</p>
            <p className="text-xs text-slate-500">
              Jalankan <code>npm run seed</code> untuk mengisi ulang data demo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                  <th className="text-left px-5 py-3 font-medium">Label</th>
                  <th className="text-left px-5 py-3 font-medium">Deskripsi</th>
                  <th className="text-left px-5 py-3 font-medium">Relasi Tugas Aktif</th>
                  <th className="text-right px-5 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {labels.map((label) => (
                  <tr key={label.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border-2 border-white shadow-sm"
                          style={{ backgroundColor: label.colorHex }}
                        />
                        <div>
                          <p className="font-medium text-slate-900">{label.name}</p>
                          <p className="text-xs font-mono text-slate-400">{label.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{label.description || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          label.activeTaskCount > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {label.activeTaskCount > 0
                          ? `${label.activeTaskCount} tugas aktif (terkunci)`
                          : "0 tugas aktif (aman dihapus)"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openDeleteDialog(label)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Log Panel (Proof of AuditLogService / FR-LOG-01) */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-800">
              Riwayat Audit Log Terbaru (<code>Activity_Logs</code>)
            </h2>
          </div>
          <span className="text-xs text-slate-500">{auditLogs.length} entri terakhir</span>
        </div>

        <div className="divide-y divide-slate-100">
          {auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <div className="space-y-0.5">
                <p className="text-slate-800">
                  <span className="inline-block rounded bg-slate-900 text-white font-mono px-1.5 py-0.5 mr-2">
                    {log.action}
                  </span>
                  <strong>{log.actorName}</strong> · modul <code>{log.module}</code>
                </p>
                <p className="font-mono text-[11px] text-slate-500 break-all">
                  {JSON.stringify(log.payload)}
                </p>
              </div>
              <div className="text-slate-400 font-mono shrink-0 text-right">
                <p>{log.id}</p>
                <p>{new Date(log.createdAt).toLocaleString("id-ID")}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <DeleteLabelModal
        label={selectedLabel}
        isDeleting={isDeleting}
        errorState={deleteError}
        onClose={closeDeleteDialog}
        onConfirm={(label) => void handleConfirmDelete(label)}
      />
    </main>
  );
}

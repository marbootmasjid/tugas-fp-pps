"use client";

import { AlertTriangle, ShieldAlert, Trash2, X } from "lucide-react";
import type { BlockingTask, MasterLabelItem } from "@/types/uc6";

export interface DeleteErrorState {
  statusCode: number;
  code: string;
  message: string;
  blockingTasks?: BlockingTask[];
}

interface DeleteLabelModalProps {
  label: MasterLabelItem | null;
  isDeleting: boolean;
  errorState: DeleteErrorState | null;
  onClose: () => void;
  onConfirm: (label: MasterLabelItem) => void;
}

export default function DeleteLabelModal({
  label,
  isDeleting,
  errorState,
  onClose,
  onConfirm,
}: DeleteLabelModalProps) {
  if (!label) return null;

  const isConflict = errorState?.statusCode === 409;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg ${
                isConflict ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600"
              }`}
            >
              {isConflict ? <ShieldAlert className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              {isConflict ? "Label Tidak Dapat Dihapus" : "Hapus Label"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span
              className="w-5 h-5 rounded-full shrink-0 border-2 border-white shadow-sm"
              style={{ backgroundColor: label.colorHex }}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{label.name}</p>
              {label.description && (
                <p className="text-xs text-slate-500 truncate">{label.description}</p>
              )}
            </div>
          </div>

          {!errorState && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>
                Apakah Anda yakin ingin menghapus label{" "}
                <strong>&quot;{label.name}&quot;</strong>? Tindakan ini bersifat permanen dan tidak
                dapat dibatalkan.
              </p>
            </div>
          )}

          {errorState && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 space-y-3">
              <p className="text-sm text-red-800">{errorState.message}</p>

              {errorState.blockingTasks && errorState.blockingTasks.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-slate-700">
                    Tugas aktif yang masih menggunakan label ini:
                  </p>
                  <ul className="divide-y divide-red-100 rounded-lg border border-red-200 bg-white">
                    {errorState.blockingTasks.map((task) => (
                      <li
                        key={task.id}
                        className="px-3 py-2.5 text-xs flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">{task.title}</p>
                          <p className="text-slate-500 mt-0.5">Penanggung jawab: {task.assigneeName}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                          {task.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-slate-600">
                    Lepaskan label dari tugas terkait terlebih dahulu sebelum menghapus.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {isConflict ? "Tutup" : "Batal"}
          </button>
          {!isConflict && (
            <button
              type="button"
              onClick={() => onConfirm(label)}
              disabled={isDeleting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isDeleting ? "Menghapus..." : "Hapus Permanen"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

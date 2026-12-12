'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import TimeSelect from '@/components/dashboard/TimeSelect';
import {
  BUILTIN_VARS,
  MessageTemplateRecord,
  STATUS_LABELS,
  ApplicantStatus,
  extractCustomVars,
  formatJam,
  labelForVar,
  renderTemplate,
  sampleVars,
  waMarkupToHtml,
} from '@/lib/messageTemplate';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

/** Panjang aman untuk URL wa.me; lebih dari ini sebagian browser mulai memotong. */
const SAFE_LENGTH = 1000;

interface MessageBuilderProps {
  template: MessageTemplateRecord;
  /** Dipanggil setiap data berubah di server supaya halaman induk memuat ulang daftar. */
  onChanged: (selectId?: number) => void;
  /** Hapus dilarang kalau ini template terakhir untuk statusnya. */
  canDelete: boolean;
}

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

export default function MessageBuilder({ template, onChanged, canDelete }: MessageBuilderProps) {
  const [name, setName] = useState(template.name);
  const [status, setStatus] = useState<ApplicantStatus>(template.status);
  const [body, setBody] = useState(template.body);
  const [isDefault, setIsDefault] = useState(template.is_default);
  const [defaultTime, setDefaultTime] = useState(template.default_time || '09:00');

  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // State di-init dari props sekali saja; halaman induk memberi key={template.id}
  // sehingga pindah template otomatis me-remount komponen ini dengan nilai baru.

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);

  const customVars = useMemo(() => extractCustomVars(body), [body]);

  // Preview memakai data pelamar contoh; jam mengikuti setelan template.
  const previewText = useMemo(
    () => renderTemplate(body, { ...sampleVars(), jam: formatJam(defaultTime || '09:00') }),
    [body, defaultTime],
  );

  /** Sisipkan teks di posisi kursor, lalu kembalikan fokus ke sana. */
  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) { setBody((prev) => prev + snippet); return; }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = body.slice(0, start) + snippet + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  /** Bungkus teks terpilih dengan penanda WhatsApp (*tebal*, _miring_). */
  const wrapSelection = (marker: string) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) { insertAtCursor(marker + marker); return; }

    const selected = body.slice(start, end);
    const next = body.slice(0, start) + marker + selected + marker + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, end + marker.length * 2);
    });
  };

  const handleSave = async () => {
    if (!name.trim() || !body.trim()) {
      setToast({ message: 'Nama template dan isi pesan tidak boleh kosong.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/message-templates/${template.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          status,
          body,
          is_default: isDefault,
          default_time: status === 'interviewing' ? defaultTime : null,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setToast({ message: 'Template berhasil disimpan.', type: 'success' });
        onChanged(template.id);
      } else {
        setToast({ message: json.message || 'Gagal menyimpan template.', type: 'error' });
      }
    } catch {
      setToast({ message: 'Koneksi gagal. Periksa jaringan Anda.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/message-templates/${template.id}/duplicate`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setToast({ message: 'Template diduplikat.', type: 'success' });
        onChanged(json.data.id);
      } else {
        setToast({ message: json.message || 'Gagal menduplikat template.', type: 'error' });
      }
    } catch {
      setToast({ message: 'Koneksi gagal. Periksa jaringan Anda.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Hapus template "${template.name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/message-templates/${template.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        onChanged();
      } else {
        setToast({ message: json.message || 'Gagal menghapus template.', type: 'error' });
      }
    } catch {
      setToast({ message: 'Koneksi gagal. Periksa jaringan Anda.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Aksi */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          onClick={handleDuplicate}
          disabled={busy || saving}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-on-surface-variant bg-surface-container-low border border-outline-variant/30 hover:bg-surface-container-high transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[16px]">content_copy</span>
          Duplikat
        </button>
        <button
          onClick={handleDelete}
          disabled={busy || saving || !canDelete}
          title={canDelete ? '' : 'Template terakhir untuk status ini tidak bisa dihapus'}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-error bg-error/5 border border-error/20 hover:bg-error/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span>
          Hapus
        </button>
        <button
          onClick={handleSave}
          disabled={saving || busy}
          className="signature-texture-cta flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-on-primary disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[16px]">{saving ? 'progress_activity' : 'save'}</span>
          {saving ? 'Menyimpan…' : 'Simpan'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
        {/* === Kolom kiri: editor === */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="mb-name">Nama template</label>
              <input
                type="text"
                value={name}
                id="mb-name"
                onChange={(e) => setName(e.target.value)}
                maxLength={200}
                className="input-modern"
                placeholder="mis. Undangan Interview"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="mb-status">Dipakai untuk status</label>
              <select
                value={status}
                id="mb-status"
                onChange={(e) => setStatus(e.target.value as ApplicantStatus)}
                className="input-modern"
              >
                {(Object.keys(STATUS_LABELS) as ApplicantStatus[]).map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Chip variabel + tombol format */}
          <div className="rounded-xl border border-outline-variant/25 bg-surface-container-low p-3 space-y-2.5">
            <p className="text-[10px] font-bold text-outline-variant uppercase tracking-widest">
              Klik untuk menyisipkan di posisi kursor
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BUILTIN_VARS.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => insertAtCursor(`{${v.key}}`)}
                  title={v.label}
                  className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-container text-[11px] font-bold font-mono border border-primary/15 hover:bg-primary/15 transition-colors"
                >
                  {`{${v.key}}`}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 pt-1 border-t border-outline-variant/20">
              <button
                type="button"
                onClick={() => wrapSelection('*')}
                title="Tebal — *teks*"
                className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-on-surface font-bold text-xs hover:bg-surface-container-high transition-colors"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('_')}
                title="Miring — _teks_"
                className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-on-surface italic text-xs hover:bg-surface-container-high transition-colors"
              >
                I
              </button>
              <span className="text-[10px] text-on-surface-variant ml-1">
                WhatsApp hanya mengenal teks polos, *tebal*, dan _miring_.
              </span>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="mb-body">Isi pesan</label>
            <textarea
              ref={textareaRef}
              value={body}
              id="mb-body"
              onChange={(e) => setBody(e.target.value)}
              rows={24}
              spellCheck={false}
              className="input-modern font-mono text-[12px] leading-relaxed min-h-[28rem]"
              placeholder="Tulis pesan yang akan dikirim ke kandidat…"
            />
            <div className="flex items-center justify-between mt-1.5 px-0.5">
              <span className={`text-[10px] font-semibold ${previewText.length > SAFE_LENGTH ? 'text-error' : 'text-on-surface-variant'}`}>
                {previewText.length} karakter
              </span>
              {previewText.length > SAFE_LENGTH && (
                <span className="text-[10px] font-semibold text-error">
                  Pesan sangat panjang — sebagian browser bisa memotong tautan WhatsApp.
                </span>
              )}
            </div>
          </div>

          {customVars.length > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-primary/5 border border-primary/15">
              <span className="material-symbols-outlined text-[18px] text-primary mt-px">info</span>
              <p className="text-[11px] text-on-surface leading-relaxed">
                Variabel tambahan terdeteksi:{' '}
                {customVars.map((v) => (
                  <code key={v} className="font-mono font-bold text-primary">{`{${v}} `}</code>
                ))}
                <br />
                <span className="text-on-surface-variant">
                  Kotak isiannya ({customVars.map(labelForVar).join(', ')}) akan muncul saat Anda mengirim pesan.
                </span>
              </p>
            </div>
          )}

          {status === 'interviewing' && (
            <div className="sm:max-w-[50%]">
              <label className="field-label" htmlFor="mb-time">Jam default</label>
              <TimeSelect id="mb-time" value={defaultTime} onChange={setDefaultTime} aria-label="Jam default" />
              <p className="text-[10px] text-on-surface-variant mt-1.5 px-0.5">
                Mengisi awal kotak Jam saat mengirim. Tanggal selalu dipilih manual per pelamar.
              </p>
            </div>
          )}

          <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/25 cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="text-xs font-semibold text-on-surface">
              Jadikan template utama untuk status {STATUS_LABELS[status]}
            </span>
          </label>
        </div>

        {/* === Kolom kanan: preview === */}
        <div className="space-y-2 lg:sticky lg:top-4">
          <p className="text-[10px] font-bold text-outline-variant uppercase tracking-widest px-0.5">
            Pratinjau di WhatsApp
          </p>
          <div className="rounded-2xl p-4 bg-[#efeae2] border border-outline-variant/25 min-h-[320px]">
            <div className="relative max-w-[92%] ml-auto rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 shadow-sm">
              <div
                className="text-[13px] leading-[1.45] text-[#111b21] whitespace-pre-wrap break-words"
                dangerouslySetInnerHTML={{ __html: waMarkupToHtml(previewText) }}
              />
              <div className="flex items-center justify-end gap-1 mt-1">
                <span className="text-[10px] text-[#667781]">
                  {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="material-symbols-outlined text-[14px] text-[#53bdeb]">done_all</span>
              </div>
            </div>
          </div>
          <p className="text-[10px] text-on-surface-variant px-0.5 leading-relaxed">
            Contoh memakai data pelamar fiktif dan jadwal default template ini.
          </p>
        </div>
      </div>

      {toast && (
        <div className={`px-4 py-2.5 rounded-xl text-[11px] font-bold flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-success/10 text-success border border-success/20'
            : 'bg-error/10 text-error border border-error/20'
        }`}>
          <span className="material-symbols-outlined text-[16px]">
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}

'use client';

import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import TimeSelect from '@/components/dashboard/TimeSelect';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { useConfirm } from '@/components/ui/ConfirmProvider';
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
  const confirm = useConfirm();

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // State di-init dari props sekali saja; halaman induk memberi key={template.id}
  // sehingga pindah template otomatis me-remount komponen ini dengan nilai baru.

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
      toast.error('Nama template dan isi pesan tidak boleh kosong.');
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
        toast.success('Template disimpan.');
        onChanged(template.id);
      } else {
        toast.error(json.message || 'Gagal menyimpan template.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan Anda.');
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
        toast.success('Template diduplikat.');
        onChanged(json.data.id);
      } else {
        toast.error(json.message || 'Gagal menduplikat template.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!(await confirm({ title: `Hapus template "${template.name}"?`, message: 'Template ini tidak lagi muncul saat mengirim pesan ke kandidat.', confirmLabel: 'Hapus', tone: 'danger' }))) return;
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/message-templates/${template.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        toast.success('Template dihapus.');
        onChanged();
      } else {
        toast.error(json.message || 'Gagal menghapus template.');
      }
    } catch {
      toast.error('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Aksi — desktop di atas; di HP di urutan terakhir & menempel di atas bottom nav
          selama editor terlihat, supaya Simpan selalu terjangkau. */}
      <div className="flex flex-wrap items-center justify-end gap-2 max-md:order-last max-md:sticky max-md:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.5rem)] max-md:z-20 max-md:rounded-2xl max-md:bg-white/95 max-md:p-2 max-md:shadow-float-hover max-md:backdrop-blur">
        <Button variant="secondary" icon="content_copy" onClick={handleDuplicate} disabled={busy || saving}>Duplikat</Button>
        <Button
          variant="secondary"
          icon="delete"
          onClick={handleDelete}
          disabled={busy || saving || !canDelete}
          title={canDelete ? '' : 'Template terakhir untuk status ini tidak bisa dihapus'}
          className="text-error hover:border-error/40 hover:text-error"
        >
          Hapus
        </Button>
        <Button icon="save" onClick={handleSave} loading={saving} disabled={busy} className="max-md:flex-1">Simpan</Button>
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
                className="input-modern min-h-11"
                placeholder="mis. Undangan Interview"
              />
            </div>
            <div>
              <span className="field-label">Dipakai untuk status</span>
              <Select
                ariaLabel="Dipakai untuk status"
                value={status}
                onChange={(v) => setStatus(v as ApplicantStatus)}
                options={(Object.keys(STATUS_LABELS) as ApplicantStatus[]).map((st) => ({ value: st, label: STATUS_LABELS[st] }))}
              />
            </div>
          </div>

          {/* Chip variabel + tombol format */}
          <div className="rounded-xl border border-outline-variant/50 p-3 space-y-2.5">
            <p className="type-overline text-on-surface-variant">
              Klik untuk menyisipkan di posisi kursor
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BUILTIN_VARS.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => insertAtCursor(`{${v.key}}`)}
                  title={v.label}
                  className="min-h-9 px-2.5 rounded-lg bg-primary/8 text-primary type-meta font-bold font-mono ring-1 ring-inset ring-primary/20 hover:bg-primary/15 active:scale-95 transition-all"
                >
                  {`{${v.key}}`}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-outline-variant/30">
              <button
                type="button"
                onClick={() => wrapSelection('*')}
                title="Tebal — *teks*"
                className="w-10 h-10 rounded-lg bg-white border border-outline-variant/50 text-on-surface font-bold type-body hover:border-primary/50 hover:text-primary transition-colors"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('_')}
                title="Miring — _teks_"
                className="w-10 h-10 rounded-lg bg-white border border-outline-variant/50 text-on-surface italic type-body hover:border-primary/50 hover:text-primary transition-colors"
              >
                I
              </button>
              <span className="type-meta text-on-surface-variant ml-1">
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
              className="input-modern font-mono leading-relaxed min-h-[24rem] md:min-h-[28rem]"
              placeholder="Tulis pesan yang akan dikirim ke kandidat…"
            />
            <div className="flex items-center justify-between mt-1.5 px-0.5">
              <span className={`type-meta font-semibold ${previewText.length > SAFE_LENGTH ? 'text-error' : 'text-on-surface-variant'}`}>
                {previewText.length} karakter
              </span>
              {previewText.length > SAFE_LENGTH && (
                <span className="type-meta font-semibold text-error">
                  Pesan sangat panjang — sebagian browser bisa memotong tautan WhatsApp.
                </span>
              )}
            </div>
          </div>

          {customVars.length > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-primary/5 border border-primary/15">
              <span className="material-symbols-outlined text-[18px] text-primary mt-px">info</span>
              <p className="type-meta text-on-surface">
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
              <p className="type-meta text-on-surface-variant mt-1.5 px-0.5">
                Mengisi awal kotak Jam saat mengirim. Tanggal selalu dipilih manual per pelamar.
              </p>
            </div>
          )}

          <label className="flex min-h-12 items-center gap-3 px-3.5 rounded-xl border border-outline-variant/50 cursor-pointer hover:border-primary/40">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="type-body font-semibold text-on-surface">
              Jadikan template utama untuk status {STATUS_LABELS[status]}
            </span>
          </label>
        </div>

        {/* === Kolom kanan: preview === */}
        <div className="space-y-2 lg:sticky lg:top-4">
          <p className="type-overline text-on-surface-variant px-0.5">
            Pratinjau di WhatsApp
          </p>
          <div className="rounded-2xl p-4 bg-[#efeae2] border border-outline-variant/25 min-h-[320px]">
            <div className="relative max-w-[92%] ml-auto rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 shadow-sm">
              <div
                className="type-meta leading-[1.45] text-[#111b21] whitespace-pre-wrap break-words"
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
          <p className="type-meta text-on-surface-variant px-0.5">
            Contoh memakai data pelamar fiktif dan jadwal default template ini.
          </p>
        </div>
      </div>

    </div>
  );
}

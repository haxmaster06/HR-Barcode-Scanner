'use client';

import { useMemo, useState } from 'react';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import DateSelect from '@/components/dashboard/DateSelect';
import TimeSelect from '@/components/dashboard/TimeSelect';
import {
  ApplicantStatus,
  MessageTemplateRecord,
  STATUS_LABELS,
  extractCustomVars,
  findUnfilled,
  formatHari,
  formatJam,
  formatTanggal,
  labelForVar,
  parseDateInput,
  renderTemplate,
  toSqlDateTime,
  waLink,
  waMarkupToHtml,
} from '@/lib/messageTemplate';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100';

export interface MessageModalApplicant {
  id: number;
  name: string;
  phone: string;
  position_target?: string;
  campaign?: { title: string; location?: string };
}

interface ApplicantMessageModalProps {
  applicant: MessageModalApplicant;
  status: ApplicantStatus;
  templates: MessageTemplateRecord[];
  onClose: () => void;
  onSuccess: (status: ApplicantStatus, interviewAt: string | null) => void;
}

export default function ApplicantMessageModal({
  applicant,
  status,
  templates,
  onClose,
  onSuccess,
}: ApplicantMessageModalProps) {
  const available = useMemo(
    () => templates.filter((t) => t.status === status),
    [templates, status],
  );

  const [templateId, setTemplateId] = useState<number | null>(
    () => (available.find((t) => t.is_default) ?? available[0])?.id ?? null,
  );
  const template = useMemo(
    () => available.find((t) => t.id === templateId) ?? null,
    [available, templateId],
  );

  // Sengaja kosong: tanggal interview harus dipilih sadar, bukan diwarisi tebakan.
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState(() => template?.default_time || '09:00');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  // Null = ikuti template. Terisi = HR menyunting sendiri pesan untuk pengiriman ini.
  const [override, setOverride] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customVars = useMemo(() => (template ? extractCustomVars(template.body) : []), [template]);

  /** Ganti template: ikut jadwal default miliknya dan buang editan manual. */
  const applyTemplate = (next: MessageTemplateRecord) => {
    setTemplateId(next.id);
    setDateInput('');
    setTimeInput(next.default_time || '09:00');
    setCustomValues({});
    setOverride(null);
  };


  const pickedDate = useMemo(() => parseDateInput(dateInput), [dateInput]);

  const composed = useMemo(() => {
    if (!template) return '';
    return renderTemplate(template.body, {
      nama: applicant.name,
      posisi: applicant.position_target || applicant.campaign?.title || '',
      // Tanpa tanggal terpilih, {hari}/{tanggal} dibiarkan utuh — lebih jujur
      // daripada menampilkan tanggal yang tidak pernah dipilih siapa pun.
      hari: pickedDate ? formatHari(pickedDate) : undefined,
      tanggal: pickedDate ? formatTanggal(pickedDate) : undefined,
      jam: formatJam(timeInput),
      lokasi: applicant.campaign?.location || '',
      ...customValues,
    });
  }, [template, pickedDate, timeInput, customValues, applicant]);

  const text = override ?? composed;

  const needsDate = status === 'interviewing' && !pickedDate;
  const unfilled = useMemo(() => {
    const all = findUnfilled(text);
    // {hari}/{tanggal} yang kosong sudah dijelaskan peringatan tanggal di atas;
    // menyebutnya lagi hanya menggandakan pesan yang sama.
    return needsDate ? all.filter((v) => v !== 'hari' && v !== 'tanggal') : all;
  }, [text, needsDate]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    const interviewAt = pickedDate ? toSqlDateTime(dateInput, timeInput) : null;
    const token = localStorage.getItem('admin_token') || localStorage.getItem('token') || '';

    try {
      const res = await fetch(`${API}/api/applicants/${applicant.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status, interview_at: interviewAt }),
      });

      if (!res.ok) {
        setError('Gagal mengubah status. Coba lagi.');
        return;
      }

      if (applicant.phone && text.trim()) {
        window.open(waLink(applicant.phone, text), '_blank');
      }
      onSuccess(status, interviewAt);
    } catch {
      setError('Koneksi gagal. Periksa jaringan Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open
      onClose={onClose}
      size="xl"
      title={`Kirim pesan · ${STATUS_LABELS[status]}`}
      description={`${applicant.name} · ${applicant.position_target || applicant.campaign?.title || 'Posisi tidak tercatat'}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting} className="flex-1 md:flex-none">Batal</Button>
          <Button
            icon={applicant.phone ? 'send' : 'check'}
            loading={submitting}
            disabled={needsDate}
            onClick={handleSubmit}
            className="flex-[2] md:ml-auto md:flex-none"
          >
            {applicant.phone ? 'Ubah status & buka WhatsApp' : 'Ubah status'}
          </Button>
        </>
      }
    >
        <div className="space-y-4">
          {status === 'rejected' && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-error/5 border border-error/20">
              <span className="material-symbols-outlined text-[18px] text-error mt-px">warning</span>
              <p className="type-meta text-on-surface">
                Dokumen KTP <strong>{applicant.name}</strong> akan dihapus permanen dari sistem setelah status diubah ke Ditolak.
              </p>
            </div>
          )}

          {!template ? (
            <p className="type-meta text-on-surface-variant px-4 py-5 rounded-xl border border-dashed border-outline-variant/40">
              Belum ada template pesan untuk status {STATUS_LABELS[status]}. Buat dulu di menu Template Pesan.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Isian */}
              <div className="space-y-3">
                {available.length > 1 && (
                  <div>
                    <span className="field-label">Template</span>
                    <Select
                      ariaLabel="Template"
                      value={String(templateId ?? '')}
                      onChange={(v) => {
                        const next = available.find((t) => t.id === Number(v));
                        if (next) applyTemplate(next);
                      }}
                      options={available.map((t) => ({ value: String(t.id), label: `${t.name}${t.is_default ? ' (utama)' : ''}` }))}
                    />
                  </div>
                )}

                {status === 'interviewing' && (
                  <div className="space-y-3">
                    <div>
                      <label className="field-label" htmlFor="amm-date">Tanggal interview</label>
                      <DateSelect
                        id="amm-date"
                        value={dateInput}
                        onChange={(v) => { setDateInput(v); setOverride(null); }}
                      />
                      {pickedDate && (
                        <p className="type-meta mt-1.5 px-0.5 font-semibold text-primary">
                          {formatHari(pickedDate)}, {formatTanggal(pickedDate)}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="field-label" htmlFor="amm-time">Jam</label>
                      <TimeSelect
                        id="amm-time"
                        value={timeInput}
                        onChange={(v) => { setTimeInput(v); setOverride(null); }}
                        aria-label="Jam interview"
                      />
                    </div>
                  </div>
                )}

                {needsDate && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300/70">
                    <span className="material-symbols-outlined text-[18px] text-amber-800 mt-px">event</span>
                    <p className="type-meta text-on-surface">
                      Pilih tanggal interview dulu sebelum mengirim.
                    </p>
                  </div>
                )}

                {customVars.length > 0 && (
                  <div className="space-y-2.5 p-3 rounded-xl border border-outline-variant/50">
                    <p className="type-overline text-on-surface-variant">
                      Isian template
                    </p>
                    {customVars.map((key) => (
                      <div key={key}>
                        <label className="field-label" htmlFor={`amm-cv-${key}`}>{labelForVar(key)}</label>
                        <input
                          type="text"
                          id={`amm-cv-${key}`}
                          value={customValues[key] ?? ''}
                          onChange={(e) => {
                            setCustomValues((prev) => ({ ...prev, [key]: e.target.value }));
                            setOverride(null);
                          }}
                          className="input-modern"
                          placeholder={`Isi ${labelForVar(key).toLowerCase()}…`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {!applicant.phone && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-error/5 border border-error/20">
                    <span className="material-symbols-outlined text-[18px] text-error mt-px">phone_disabled</span>
                    <p className="type-meta text-on-surface">
                      Pelamar ini tidak punya nomor telepon. Status tetap bisa diubah, tapi pesan tidak bisa dikirim.
                    </p>
                  </div>
                )}

                {unfilled.length > 0 && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300/70">
                    <span className="material-symbols-outlined text-[18px] text-amber-800 mt-px">error</span>
                    <p className="type-meta text-on-surface">
                      Masih ada isian kosong: {unfilled.map((v) => `{${v}}`).join(', ')}. Pesan akan terkirim apa adanya.
                    </p>
                  </div>
                )}
              </div>

              {/* Pratinjau, bisa diedit langsung */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <p className="type-overline text-on-surface-variant">
                    Pesan yang dikirim
                  </p>
                  {override !== null && (
                    <button
                      onClick={() => setOverride(null)}
                      className="type-meta font-bold text-primary underline-offset-2 hover:underline"
                    >
                      Pulihkan dari template
                    </button>
                  )}
                </div>

                <div className="rounded-2xl p-3 bg-[#efeae2] border border-outline-variant/25">
                  <div className="max-w-[94%] ml-auto rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 shadow-sm">
                    <div
                      className="text-[12px] leading-[1.45] text-[#111b21] whitespace-pre-wrap break-words"
                      dangerouslySetInnerHTML={{ __html: waMarkupToHtml(text) }}
                    />
                  </div>
                </div>

                <textarea
                  value={text}
                  onChange={(e) => setOverride(e.target.value)}
                  rows={12}
                  spellCheck={false}
                  className="input-modern font-mono leading-relaxed"
                  aria-label="Sunting pesan sebelum dikirim"
                />
                <p className="type-meta text-on-surface-variant px-0.5">
                  Perubahan di sini hanya berlaku untuk pengiriman ini, template tersimpan tidak ikut berubah.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-error/10 text-error border border-error/20 type-meta font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">error</span>
              {error}
            </div>
          )}
        </div>
    </Sheet>
  );
}

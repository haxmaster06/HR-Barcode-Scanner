'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { sanitizeRichText } from '@/lib/sanitizeHtml';

interface Step4Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- bentuk form dinamis dari useMultiStepForm
  formData: any;
  setStep: (step: number) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  campaign?: any;
}

interface Question {
  id: number;
  question: string;
  type: string;
  parent_id: number | null;
  logic_rules: { trigger_value: string | string[] } | null;
}

const GENDER: Record<string, string> = { male: 'Laki-laki', female: 'Perempuan' };
const EXPERIENCE: Record<string, string> = {
  'fresh-graduate': 'Fresh graduate',
  '0-2': '0–2 tahun',
  '3-5': '3–5 tahun',
  '6-10': '6–10 tahun',
  '11-15': '11–15 tahun',
  '15+': 'Lebih dari 15 tahun',
};

const formatDate = (d?: string) => {
  if (!d) return '';
  const date = new Date(d);
  return isNaN(date.getTime()) ? d : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};

function Section({ title, step, onEdit, children, delay }: { title: string; step: number; onEdit: (s: number) => void; children: ReactNode; delay: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-white shadow-float"
    >
      <div className="flex items-center justify-between gap-3 border-b border-outline-variant/30 px-5 py-3">
        <h3 className="type-title text-on-surface">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="flex min-h-11 items-center gap-1 rounded-xl px-3 type-meta font-bold text-primary ring-1 ring-inset ring-primary/30 active:scale-95"
        >
          <span className="material-symbols-outlined text-[18px]">edit</span>
          Ubah
        </button>
      </div>
      <div className="px-5 py-2">{children}</div>
    </motion.section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-outline-variant/20 py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 type-meta text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 break-words type-body font-semibold text-on-surface sm:text-right">
        {value || <span className="font-normal italic text-outline">Tidak diisi</span>}
      </dd>
    </div>
  );
}

function FileRow({ label, file, required }: { label: string; file?: { name: string } | null; required?: boolean }) {
  return (
    <li className="flex min-h-12 items-center gap-3 border-b border-outline-variant/20 last:border-0">
      <span className={clsx('material-symbols-outlined text-[22px]', file ? 'text-success' : required ? 'text-error' : 'text-outline')}>
        {file ? 'check_circle' : required ? 'error' : 'remove'}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block type-body font-semibold text-on-surface">{label}</span>
        <span className={clsx('block truncate type-meta', !file && required ? 'font-semibold text-error' : 'text-on-surface-variant')}>
          {file?.name || (required ? 'Wajib diunggah' : 'Tidak dilampirkan')}
        </span>
      </span>
    </li>
  );
}

export default function Step4({ formData, setStep, campaign }: Step4Props) {
  const dynamicQuestions: Question[] = campaign?.questions || [];

  const isQuestionVisible = (q: Question): boolean => {
    if (!q.parent_id) return true;
    const parent = dynamicQuestions.find((p) => p.id === q.parent_id);
    if (!parent || !isQuestionVisible(parent)) return false;
    const parentAnswer = formData.dynamic_answers?.[parent.id];
    const trigger = q.logic_rules?.trigger_value;
    if (!parentAnswer || !trigger) return false;
    if (Array.isArray(parentAnswer)) return parentAnswer.includes(trigger as string);
    return String(parentAnswer).toLowerCase() === String(trigger).toLowerCase();
  };
  const visibleQuestions = dynamicQuestions.filter(isQuestionVisible);

  const answer = (q: Question): ReactNode => {
    const value = formData.dynamic_answers?.[q.id];
    const file = formData.files?.[q.id];
    if (q.type === 'file') return file ? file.name : null;
    if (!value || (Array.isArray(value) && value.length === 0)) return null;
    if (Array.isArray(value)) return value.join(', ');
    if (q.type === 'textarea') {
      return <div className="prose max-w-none select-none font-normal prose-p:my-0.5" dangerouslySetInnerHTML={{ __html: sanitizeRichText(String(value)) }} />;
    }
    return String(value);
  };

  // Isian wajib yang belum lengkap → tahap tempat memperbaikinya.
  const missing = [
    ...(!formData.name || !formData.gender || !formData.phone || !formData.address || !formData.birth_place || !formData.birth_date ? [{ label: 'Data pribadi', step: 1 }] : []),
    ...(!formData.education_level_id || !formData.graduation_major || !formData.experience_years ? [{ label: 'Pendidikan & pengalaman', step: 2 }] : []),
    ...(!formData.photo_ktp || !formData.photo_self ? [{ label: 'Foto KTP & foto diri', step: 2 }] : []),
  ];
  const certs = Array.isArray(formData.document_sertifikat) ? formData.document_sertifikat : [];

  return (
    <div className="mx-auto grid grid-cols-1 w-full gap-5 lg:grid-cols-3 lg:items-start">
      {/* Status kesiapan — paling atas di HP, kolom kanan di desktop */}
      <motion.aside
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className={clsx('rounded-2xl p-5 shadow-float lg:sticky lg:top-24 lg:order-last', missing.length ? 'bg-white ring-2 ring-error/30' : 'bg-white ring-2 ring-success/30')}
      >
        {missing.length ? (
          <>
            <p className="flex items-center gap-2 type-heading text-error">
              <span className="material-symbols-outlined">error</span>
              Masih ada yang kurang
            </p>
            <ul className="mt-3 space-y-2">
              {missing.map((m) => (
                <li key={m.label}>
                  <button type="button" onClick={() => setStep(m.step)} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 type-body font-semibold text-on-surface ring-1 ring-inset ring-outline-variant/60 hover:ring-primary/50">
                    {m.label}
                    <span className="material-symbols-outlined text-primary">chevron_right</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 type-heading text-success">
              <span className="material-symbols-outlined">verified</span>
              Siap dikirim
            </p>
            <p className="mt-2 type-meta text-on-surface-variant">
              Periksa sekali lagi — setelah dikirim, data tidak bisa diubah. Tim HR akan menghubungi Anda lewat WhatsApp.
            </p>
          </>
        )}
        <p className="mt-4 border-t border-outline-variant/30 pt-3 type-meta text-on-surface-variant">
          Dengan menekan <strong className="font-semibold text-on-surface">Kirim lamaran</strong>, Anda menyatakan data yang diisi benar.
        </p>
      </motion.aside>

      <div className="space-y-5 lg:col-span-2">
        <Section title="Data pribadi" step={1} onEdit={setStep} delay={0.05}>
          <dl>
            <Row label="Nama lengkap" value={formData.name} />
            <Row label="Jenis kelamin" value={GENDER[formData.gender]} />
            <Row label="WhatsApp" value={formData.phone} />
            <Row label="Email" value={formData.email} />
            <Row label="Tempat, tanggal lahir" value={formData.birth_place || formData.birth_date ? `${formData.birth_place || '—'}, ${formatDate(formData.birth_date) || '—'}` : null} />
            <Row label="Alamat" value={formData.address} />
            {formData.portfolio_url && <Row label="Portofolio" value={formData.portfolio_url} />}
            {formData.github_url && <Row label="GitHub" value={formData.github_url} />}
            <Row label="Posisi dilamar" value={campaign?.title} />
          </dl>
        </Section>

        <Section title="Pendidikan & pengalaman" step={2} onEdit={setStep} delay={0.1}>
          <dl>
            <Row label="Pendidikan terakhir" value={formData.education} />
            <Row label="Jurusan & institusi" value={formData.graduation_major} />
            <Row label="Pengalaman kerja" value={EXPERIENCE[formData.experience_years] ?? formData.experience_years} />
            {formData.current_job_title && <Row label="Jabatan terakhir" value={formData.current_job_title} />}
          </dl>
        </Section>

        <Section title="Foto & dokumen" step={2} onEdit={setStep} delay={0.15}>
          <ul>
            <FileRow label="Foto diri" file={formData.photo_self} required />
            <FileRow label="Foto KTP" file={formData.photo_ktp} required />
            <FileRow label="CV / Resume" file={formData.document_cv} />
            <FileRow label="Ijazah" file={formData.document_ijazah} />
            <FileRow label="Transkrip nilai" file={formData.document_transcript} />
            <FileRow label="File portofolio" file={formData.document_portfolio} />
            <FileRow label="Sertifikat" file={certs.length ? { name: `${certs.length} file terlampir` } : null} />
          </ul>
        </Section>

        <Section title="Jawaban kuesioner" step={3} onEdit={setStep} delay={0.2}>
          {visibleQuestions.length ? (
            <dl>
              {visibleQuestions.map((q, i) => (
                <div key={q.id} className="border-b border-outline-variant/20 py-3 last:border-0">
                  <dt className="type-meta text-on-surface-variant">{i + 1}. {q.question}</dt>
                  <dd className="mt-1 type-body font-semibold text-on-surface">{answer(q) ?? <span className="font-normal italic text-outline">Tidak dijawab</span>}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="py-3 type-body italic text-outline">Tidak ada pertanyaan tambahan.</p>
          )}
        </Section>
      </div>
    </div>
  );
}

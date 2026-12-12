'use client';

import Sheet from '@/components/ui/Sheet';
import EmptyState from '@/components/ui/EmptyState';
import { sanitizeRichText } from '@/lib/sanitizeHtml';
import type { Applicant } from './types';

type Answer = NonNullable<Applicant['answers']>[number];
interface AnswerNode extends Answer {
  children: AnswerNode[];
}

/** Susun jawaban datar menjadi pohon berdasarkan question.parent_id (pertanyaan lanjutan). */
function buildTree(answers: Answer[]): AnswerNode[] {
  const nodes = new Map<number, AnswerNode>();
  answers.forEach((ans) => ans.question && nodes.set(ans.question.id, { ...ans, children: [] }));
  const roots: AnswerNode[] = [];
  answers.forEach((ans) => {
    const node = ans.question && nodes.get(ans.question.id);
    if (!node) return;
    const parent = ans.question?.parent_id ? nodes.get(ans.question.parent_id) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  return roots;
}

const TYPE_LABEL: Record<string, string> = { multiple_choice: 'Pilihan', textarea: 'Esai', text: 'Isian', number: 'Angka', file: 'Berkas', date: 'Tanggal', checkbox: 'Centang' };

function AnswerItem({ node, label }: { node: AnswerNode; label: string }) {
  return (
    <li className="hbm-reveal">
      <p className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary">
        {label}
        {node.question?.type && (
          <span className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-on-surface-variant ring-1 ring-outline-variant/50">
            {TYPE_LABEL[node.question.type] ?? node.question.type}
          </span>
        )}
      </p>
      <h4 className="text-[15px] font-bold leading-snug text-on-surface">{node.question?.question}</h4>
      <div className="mt-2 rounded-xl border border-outline-variant/50 px-4 py-3 text-sm leading-relaxed text-on-surface">
        {node.answer ? (
          node.question?.type === 'textarea' ? (
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeRichText(node.answer) }} />
          ) : (
            node.answer
          )
        ) : (
          <span className="italic text-outline">Tidak dijawab.</span>
        )}
      </div>
      {node.score > 0 && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-success">
          <span className="material-symbols-outlined text-[16px]">add_circle</span>
          {node.score} poin
        </p>
      )}
      {node.children.length > 0 && (
        <ol className="mt-4 space-y-5 border-l-2 border-primary/20 pl-4">
          {node.children.map((child) => (
            <AnswerItem key={child.id} node={child} label="↳ Pertanyaan lanjutan" />
          ))}
        </ol>
      )}
    </li>
  );
}

export default function AnswersSheet({ applicant, open, onClose }: { applicant: Applicant; open: boolean; onClose: () => void }) {
  const answers = applicant.answers || [];
  const roots = buildTree(answers);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="xl"
      title="Jawaban kuesioner"
      description={
        roots.length > 0
          ? `${applicant.name} · ${roots.length} pertanyaan utama${answers.length > roots.length ? ` · ${answers.length - roots.length} lanjutan` : ''}`
          : applicant.name
      }
    >
      {roots.length > 0 ? (
        <ol className="space-y-6">
          {roots.map((node, i) => (
            <AnswerItem key={node.id} node={node} label={`Pertanyaan ${i + 1}`} />
          ))}
        </ol>
      ) : (
        <EmptyState icon="quiz" title="Belum ada jawaban" description="Kampanye ini tidak memiliki kuesioner tambahan, atau pelamar belum menjawab." />
      )}
    </Sheet>
  );
}

/**
 * Self-check logika template pesan.
 *
 *   node --test --experimental-strip-types src/lib/messageTemplate.test.ts
 *
 * Sengaja memakai test runner bawaan Node, tanpa menambah dependency.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  extractCustomVars,
  findUnfilled,
  formatHari,
  formatJam,
  formatTanggal,
  labelForVar,
  normalizePhone,
  parseDateInput,
  renderTemplate,
  splitTime,
  toSqlDateTime,
  waLink,
  waMarkupToHtml,
} from './messageTemplate.ts';

const TEMPLATE = [
  'Halo {nama},',
  '',
  'Terima kasih telah melamar posisi {posisi}.',
  '',
  'Kami ingin mengundang Anda untuk sesi interview',
  '{hari} {tanggal}',
  'Pukul {jam} WIB',
  'Tempat {lokasi}',
].join('\n');

test('render mengisi semua variabel bawaan', () => {
  const out = renderTemplate(TEMPLATE, {
    nama: 'Edi Widiantoro',
    posisi: 'Driver',
    hari: 'Senin',
    tanggal: '21 September 2026',
    jam: '09.00',
    lokasi: 'Kantor HBM',
  });

  assert.match(out, /^Halo Edi Widiantoro,/);
  assert.ok(out.includes('posisi Driver.'));
  assert.ok(out.includes('Senin 21 September 2026'));
  assert.ok(out.includes('Pukul 09.00 WIB'));
  assert.equal(findUnfilled(out).length, 0);
});

test('variabel yang belum terisi dibiarkan utuh, bukan dikosongkan', () => {
  const out = renderTemplate('Halo {nama}, tempat {lokasi}', { nama: 'Edi' });
  assert.equal(out, 'Halo Edi, tempat {lokasi}');
  assert.deepEqual(findUnfilled(out), ['lokasi']);

  // String kosong diperlakukan sama dengan belum terisi.
  assert.equal(renderTemplate('di {lokasi}', { lokasi: '' }), 'di {lokasi}');
});

test('extractCustomVars hanya mengembalikan variabel non-bawaan, unik, urut kemunculan', () => {
  const body = 'Halo {nama}, ditemui {nama_pewawancara} di {ruangan}. Tanya {nama_pewawancara} ya. {jam}';
  assert.deepEqual(extractCustomVars(body), ['nama_pewawancara', 'ruangan']);
  assert.deepEqual(extractCustomVars(TEMPLATE), []);
});

test('labelForVar membuat label yang enak dibaca', () => {
  assert.equal(labelForVar('nama_pewawancara'), 'Nama pewawancara');
  assert.equal(labelForVar('ruangan'), 'Ruangan');
});

test('format tanggal Indonesia sesuai contoh HR', () => {
  const d = parseDateInput('2026-09-21')!;
  assert.equal(formatHari(d), 'Senin');
  assert.equal(formatTanggal(d), '21 September 2026');
  assert.equal(formatJam('09:00'), '09.00');
});

test('parseDateInput tidak bergeser sehari karena zona waktu', () => {
  const d = parseDateInput('2026-01-01');
  assert.ok(d);
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 0);
  assert.equal(d.getDate(), 1);
});

test('parseDateInput menolak tanggal kosong alih-alih mengarang 1 Januari 1900', () => {
  assert.equal(parseDateInput(''), null);
  assert.equal(parseDateInput('2026-09'), null);
});

test('tanpa tanggal terpilih, {hari} dan {tanggal} tetap utuh di pesan', () => {
  const out = renderTemplate(TEMPLATE, { nama: 'Edi', posisi: 'Driver', jam: '09.00' });
  assert.ok(out.includes('{hari} {tanggal}'));
  assert.deepEqual(findUnfilled(out).sort(), ['hari', 'lokasi', 'tanggal']);
});

test('toSqlDateTime menghasilkan format yang diterima kolom interview_at', () => {
  assert.equal(toSqlDateTime('2026-09-28', '09:00'), '2026-09-28 09:00:00');
});

test('normalizePhone menangani semua format nomor yang dipakai pelamar', () => {
  assert.equal(normalizePhone('081234567890'), '6281234567890');
  assert.equal(normalizePhone('6281234567890'), '6281234567890');
  assert.equal(normalizePhone('+62 812-3456-7890'), '6281234567890');
  // Kasus yang dirusak versi lama: 0062... pernah jadi 62062...
  assert.equal(normalizePhone('006281234567890'), '6281234567890');
  assert.equal(normalizePhone('(0812) 3456 7890'), '6281234567890');
});

test('waLink meng-encode teks termasuk baris baru', () => {
  const url = waLink('081234567890', 'Halo\nDunia & co');
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url.includes('%0A'));
  assert.ok(url.includes('%26'));
});

test('waMarkupToHtml meng-escape HTML sebelum menerapkan markup WhatsApp', () => {
  const html = waMarkupToHtml('<script>alert(1)</script> *tebal* _miring_ ~coret~');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('<strong>tebal</strong>'));
  assert.ok(html.includes('<em>miring</em>'));
  assert.ok(html.includes('<del>coret</del>'));
});

test('waMarkupToHtml tidak menebalkan bintang yang berdiri sendiri', () => {
  assert.equal(waMarkupToHtml('2 * 3 = 6'), '2 * 3 = 6');
});

test('splitTime selalu menghasilkan jam 24 jam yang valid', () => {
  assert.deepEqual(splitTime('09:00'), { hour: '09', minute: '00' });
  assert.deepEqual(splitTime('13:30'), { hour: '13', minute: '30' });
  assert.deepEqual(splitTime('00:00'), { hour: '00', minute: '00' });
  assert.deepEqual(splitTime('23:55'), { hour: '23', minute: '55' });
  // Menit di luar kelipatan 5 dibulatkan ke bawah, bukan dibuang.
  assert.deepEqual(splitTime('09:07'), { hour: '09', minute: '05' });
  assert.deepEqual(splitTime('7:5'), { hour: '07', minute: '05' });
  // Nilai rusak jatuh ke default yang aman, bukan NaN.
  assert.deepEqual(splitTime(''), { hour: '09', minute: '00' });
  assert.deepEqual(splitTime('25:99'), { hour: '09', minute: '00' });
  assert.deepEqual(splitTime('pagi'), { hour: '09', minute: '00' });
});

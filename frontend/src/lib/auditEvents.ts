/** Label & warna semantik event: info=primary, proses=amber, berhasil=hijau, gagal=merah. */
export const EVENTS: Record<string, { label: string; className: string; icon: string }> = {
  qr_scan: { label: 'Scan QR', className: 'bg-primary/8 text-primary ring-primary/20', icon: 'qr_code_scanner' },
  campaign_view: { label: 'Dilihat', className: 'bg-primary/8 text-primary ring-primary/20', icon: 'visibility' },
  form_start: { label: 'Mulai isi form', className: 'bg-amber-50 text-amber-800 ring-amber-300/60', icon: 'edit_note' },
  submission_success: { label: 'Berhasil kirim', className: 'bg-success/8 text-success ring-success/25', icon: 'check_circle' },
  submission_failed: { label: 'Gagal kirim', className: 'bg-error/8 text-error ring-error/20', icon: 'error' },
  file_upload_error: { label: 'Upload gagal', className: 'bg-error/8 text-error ring-error/20', icon: 'cloud_off' },
};

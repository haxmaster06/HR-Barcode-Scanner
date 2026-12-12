import StatusScreen, { StatusLink } from '@/components/application/StatusScreen';

export default function NotFound() {
  return (
    <StatusScreen
      icon="travel_explore"
      title="Halaman tidak ditemukan"
      actions={<StatusLink href="https://hbmcorp.co.id">Ke website HBM Corporation</StatusLink>}
    >
      Lowongan mungkin sudah ditutup, atau tautannya salah. Jika menurut Anda ini keliru, hubungi tim HR yang membagikan tautan.
    </StatusScreen>
  );
}

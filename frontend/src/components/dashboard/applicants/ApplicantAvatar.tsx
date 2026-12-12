import clsx from 'clsx';
import { initials, type Applicant } from './types';

/** Foto diri bila ada, selain itu inisial — membantu HR mengenali pelamar sekilas. */
export default function ApplicantAvatar({ applicant, size = 'md', className }: { applicant: Applicant; size?: 'md' | 'lg'; className?: string }) {
  const photo = applicant.file_urls?.photo_self;
  const dims = size === 'lg' ? 'h-20 w-20 rounded-2xl text-2xl' : 'h-10 w-10 rounded-xl type-body';
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- signed URL backend, bukan aset statis
    <img src={photo} alt="" className={clsx(dims, 'shrink-0 object-cover ring-1 ring-outline-variant/30', className)} loading="lazy" />
  ) : (
    <span className={clsx(dims, 'flex shrink-0 items-center justify-center bg-primary/10 font-headline font-extrabold text-primary', className)}>
      {initials(applicant.name)}
    </span>
  );
}

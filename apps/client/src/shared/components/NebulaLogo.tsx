import { Link } from '@tanstack/react-router';
import { resources } from '@/resources';
import type { NebulaLogoProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** A ring nebula around its star: `public/icon.svg` in one colour, so it follows the theme. */
export const NebulaLogo = ({ markOnly = false, className }: NebulaLogoProps) => (
  <Link
    to="/"
    aria-label={resources.chat.appName}
    className={cn('flex items-center gap-2 rounded-sm pr-1.5', className)}
  >
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      className="size-5 shrink-0"
      aria-hidden="true"
    >
      <path d="M23.97 12C23.83 13.16 22.98 14.38 22.31 15.35C21.65 16.32 20.7 16.98 19.99 17.81C19.28 18.63 18.79 19.51 18.03 20.3C17.27 21.09 16.43 22.05 15.42 22.54C14.42 23.03 13.15 23.23 12 23.25C10.85 23.28 9.65 23.02 8.53 22.69C7.4 22.36 6.18 21.97 5.26 21.27C4.34 20.58 3.48 19.56 3 18.54C2.52 17.51 2.53 16.21 2.39 15.12C2.25 14.03 2.29 13.09 2.15 12C2.01 10.91 1.53 9.78 1.56 8.61C1.59 7.44 1.73 5.97 2.34 4.98C2.95 3.99 4.15 3.18 5.21 2.65C6.27 2.12 7.55 1.99 8.68 1.79C9.81 1.58 10.9 1.41 12 1.44C13.1 1.46 14.25 1.58 15.27 1.94C16.28 2.31 17.19 2.99 18.09 3.62C18.98 4.25 19.81 4.92 20.65 5.71C21.5 6.51 22.59 7.33 23.14 8.38C23.69 9.43 24.11 10.84 23.97 12ZM19.6 12C19.4 12.97 18.9 13.86 18.44 14.67C17.98 15.47 17.46 16.19 16.84 16.84C16.22 17.49 15.52 18.14 14.71 18.55C13.91 18.97 12.92 19.27 12 19.32C11.08 19.37 10.06 19.17 9.17 18.84C8.28 18.51 7.4 17.98 6.66 17.34C5.92 16.7 5.18 15.9 4.73 15.01C4.28 14.12 3.93 12.99 3.95 12C3.97 11.01 4.35 9.87 4.87 9.05C5.39 8.23 6.3 7.58 7.08 7.08C7.85 6.58 8.71 6.34 9.53 6.05C10.36 5.75 11.11 5.47 12 5.3C12.89 5.12 13.92 4.86 14.9 4.99C15.88 5.13 17.09 5.49 17.87 6.13C18.66 6.77 19.35 7.86 19.64 8.84C19.93 9.82 19.8 11.03 19.6 12Z" />
      <path d="M12 6.48Q13.13 11.02 17.67 12.15Q13.13 13.28 12 17.82Q10.87 13.28 6.33 12.15Q10.87 11.02 12 6.48Z" />
    </svg>
    {!markOnly && (
      <span className="text-base font-semibold tracking-[-0.01em]">{resources.chat.appName}</span>
    )}
  </Link>
);

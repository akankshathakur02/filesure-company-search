import { Building2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-md space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-white">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold tracking-tight text-navy">
                CompanySearch
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              A clean web interface designed for looking up structured company information by
              current name, previous name, or registration number.
            </p>
          </div>

          <div className="space-y-1.5 text-sm text-muted sm:text-right">
            <p className="font-medium text-ink/80">
              &copy; {new Date().getFullYear()} CompanySearch. All rights reserved.
            </p>
            <p className="text-xs leading-relaxed text-muted">
              Independent portal — not officially operated by FileSure or any government authority.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

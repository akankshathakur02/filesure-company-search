import type { LucideIcon } from 'lucide-react';
import { Building2, MapPin, ShieldCheck } from 'lucide-react';

interface DatasetStatsProps {
  totalCompanies: number;
  totalStates: number;
  totalStatuses: number;
  loading: boolean;
  error: string | null;
}

interface StatCardItem {
  label: string;
  value: string;
  helper: string;
  isNumeric: boolean;
  icon: LucideIcon;
}

export function DatasetStats({
  totalCompanies,
  totalStates,
  totalStatuses,
  loading,
  error,
}: DatasetStatsProps) {
  const formatStat = (count: number) => {
    if (loading) {
      return { value: 'Loading...', helper: 'Loading company records...', isNumeric: false };
    }
    if (error) {
      return { value: 'Unavailable', helper: 'Could not load dataset', isNumeric: false };
    }
    return {
      value: count.toLocaleString('en-IN'),
      helper: '',
      isNumeric: true,
    };
  };

  const companyStat = formatStat(totalCompanies);
  const stateStat = formatStat(totalStates);
  const statusStat = formatStat(totalStatuses);

  const stats: StatCardItem[] = [
    {
      label: 'Total Companies',
      value: companyStat.value,
      helper: companyStat.isNumeric ? 'Records loaded from dataset' : companyStat.helper,
      isNumeric: companyStat.isNumeric,
      icon: Building2,
    },
    {
      label: 'Available States',
      value: stateStat.value,
      helper: stateStat.isNumeric ? 'Distinct non-empty states' : stateStat.helper,
      isNumeric: stateStat.isNumeric,
      icon: MapPin,
    },
    {
      label: 'Company Statuses',
      value: statusStat.value,
      helper: statusStat.isNumeric ? 'Distinct company statuses' : statusStat.helper,
      isNumeric: statusStat.isNumeric,
      icon: ShieldCheck,
    },
  ];

  return (
    <section aria-labelledby="dataset-overview-heading">
      <h2 id="dataset-overview-heading" className="sr-only">
        Dataset Overview
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-start gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs transition-colors hover:border-navy/25"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-canvas text-navy">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {stat.label}
                </p>
                <p
                  className={
                    stat.isNumeric
                      ? 'mt-1 text-2xl font-bold tracking-tight text-navy'
                      : 'mt-1 text-lg font-semibold text-ink/75'
                  }
                >
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs text-muted">{stat.helper}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadCompaniesCsv } from '../services/csvService.ts';
import type {
  Company,
  DatasetValidationSummary,
  UseCompaniesResult,
} from '../types/company.ts';

export function useCompanies(): UseCompaniesResult {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [validationSummary, setValidationSummary] =
    useState<DatasetValidationSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchDataset() {
      setLoading(true);
      setError(null);

      try {
        const result = await loadCompaniesCsv(controller.signal);
        if (!active) {
          return;
        }

        setCompanies(result.companies);
        setValidationSummary(result.validationSummary);

        if (import.meta.env.DEV) {
          console.info('[CompanySearch] Dataset loaded & validated:', result.validationSummary);
        }
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while loading the company dataset.';
        setError(message);
        setCompanies([]);
        setValidationSummary(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchDataset();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  const totalCompanies = companies.length;

  const totalStates = useMemo(() => {
    const uniqueStates = new Set<string>();
    for (const company of companies) {
      if (company.state !== null) {
        uniqueStates.add(company.state);
      }
    }
    return uniqueStates.size;
  }, [companies]);

  const totalStatuses = useMemo(() => {
    const uniqueStatuses = new Set<string>();
    for (const company of companies) {
      if (company.status !== null) {
        uniqueStatuses.add(company.status);
      }
    }
    return uniqueStatuses.size;
  }, [companies]);

  return {
    companies,
    loading,
    error,
    totalCompanies,
    totalStates,
    totalStatuses,
    validationSummary,
    retry,
  };
}

import { EmissionSourceOption } from './data-integration.model';

/** Columns that every CSV file must have, in this order. */
export const CSV_COLUMNS = ['emissionSourceId', 'period', 'quantity', 'unit'] as const;

/** Largest file accepted by the import (the backend reads at most 5000 rows). */
export const MAX_CSV_FILE_BYTES = 1024 * 1024;

/**
 * Builds the CSV template: the header and one row for each emission source of the organization,
 * so the user only has to fill period, quantity and unit.
 */
export function buildCsvTemplate(sources: EmissionSourceOption[]): string {
  const lines = [CSV_COLUMNS.join(',')];
  for (const source of sources) {
    lines.push(`${source.id},,,`);
  }
  return lines.join('\n') + '\n';
}

/** A file can be sent to the backend when it has the .csv extension and is not empty or too large. */
export function csvFileProblem(file: { name: string; size: number }): 'notCsv' | 'empty' | 'tooLarge' | null {
  if (!file.name.toLowerCase().endsWith('.csv')) return 'notCsv';
  if (file.size === 0) return 'empty';
  if (file.size > MAX_CSV_FILE_BYTES) return 'tooLarge';
  return null;
}

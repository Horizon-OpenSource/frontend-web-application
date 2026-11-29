import { buildCsvTemplate, csvFileProblem } from './csv-template';
import { describeIssue } from './row-issue-messages';

describe('Data Integration domain rules', () => {
  it('builds the CSV template with one row for each emission source', () => {
    const template = buildCsvTemplate([
      { id: 'src-1', name: 'Boiler', facilityName: 'Lima Plant', scope: 'SCOPE_1' },
      { id: 'src-2', name: 'Grid', facilityName: 'Lima Plant', scope: 'SCOPE_2' }
    ]);
    expect(template).toBe('emissionSourceId,period,quantity,unit\nsrc-1,,,\nsrc-2,,,\n');
    expect(buildCsvTemplate([])).toBe('emissionSourceId,period,quantity,unit\n');
  });

  it('accepts only non-empty CSV files up to 1 MB', () => {
    expect(csvFileProblem({ name: 'data.CSV', size: 120 })).toBeNull();
    expect(csvFileProblem({ name: 'data.xlsx', size: 120 })).toBe('notCsv');
    expect(csvFileProblem({ name: 'data.csv', size: 0 })).toBe('empty');
    expect(csvFileProblem({ name: 'data.csv', size: 2 * 1024 * 1024 })).toBe('tooLarge');
  });

  it('translates the reasons sent by the backend and keeps unknown ones', () => {
    expect(describeIssue('period must be a valid YYYY-MM; unit is required')).toEqual([
      { key: 'dataIntegration.issues.period' },
      { key: 'dataIntegration.issues.unitRequired' }
    ]);
    expect(describeIssue('Repeats the emission source and period of row 7')).toEqual([
      { key: 'dataIntegration.issues.duplicated', params: { row: '7' } }
    ]);
    expect(describeIssue('Something new')).toEqual([
      { key: 'dataIntegration.issues.other', params: { message: 'Something new' } }
    ]);
  });
});

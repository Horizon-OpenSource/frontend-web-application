/** Translation key and parameters of one reason why a row was rejected. */
export interface IssueReason {
  key: string;
  params?: Record<string, string>;
}

const KNOWN_REASONS: { pattern: RegExp; key: string; param?: string }[] = [
  { pattern: /^The row must have 4 columns$/, key: 'columns' },
  { pattern: /^period must be a valid YYYY-MM$/, key: 'period' },
  { pattern: /^quantity must be a positive number$/, key: 'quantity' },
  { pattern: /^quantity must have at most/, key: 'quantityDigits' },
  { pattern: /^emissionSourceId is required$/, key: 'sourceRequired' },
  { pattern: /^emissionSourceId is too long$/, key: 'sourceTooLong' },
  { pattern: /^unit is required$/, key: 'unitRequired' },
  { pattern: /^unit is too long$/, key: 'unitTooLong' },
  { pattern: /^The emission source does not exist in the organization$/, key: 'sourceNotInOrganization' },
  { pattern: /^Repeats the emission source and period of row (\d+)$/, key: 'duplicated', param: 'row' }
];

/**
 * Turns the reason sent by the backend (in English, several reasons joined with "; ") into translation keys,
 * so the reasons are shown in the language of the user. Unknown reasons are kept as they are.
 */
export function describeIssue(message: string): IssueReason[] {
  return message.split(';').map(part => part.trim()).filter(Boolean).map(part => {
    for (const reason of KNOWN_REASONS) {
      const match = reason.pattern.exec(part);
      if (match) {
        return reason.param
          ? { key: `dataIntegration.issues.${reason.key}`, params: { [reason.param]: match[1] } }
          : { key: `dataIntegration.issues.${reason.key}` };
      }
    }
    return { key: 'dataIntegration.issues.other', params: { message: part } };
  });
}

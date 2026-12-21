import { randomUUID } from 'node:crypto';
export type SyntheticRefugeeScenario = 'adult-baseline' | 'adult-female-drc' | 'uasc-separated-child' | 'household-head' | 'household-member';
export type SyntheticRefugee = {
  externalRef: string; scenario: SyntheticRefugeeScenario; givenName: string; familyName: string;
  countryOfOrigin: 'SSD' | 'COD'; gender: 'MALE' | 'FEMALE'; isMinor: boolean; isUasc: boolean;
  hasHousehold: boolean; isHeadOfHousehold: boolean | null; relationshipToHead: string | null;
};
export function createSyntheticRefugeeBatch(runId = randomUUID().slice(0, 8)): SyntheticRefugee[] {
  const prefix = `PWQA-${runId.toUpperCase()}`;
  const rows: Array<Omit<SyntheticRefugee, 'externalRef'>> = [
    { scenario: 'adult-baseline', givenName: 'QaAdultOne', familyName: 'Synthetic', countryOfOrigin: 'SSD', gender: 'MALE', isMinor: false, isUasc: false, hasHousehold: false, isHeadOfHousehold: null, relationshipToHead: null },
    { scenario: 'adult-female-drc', givenName: 'QaAdultTwo', familyName: 'Synthetic', countryOfOrigin: 'COD', gender: 'FEMALE', isMinor: false, isUasc: false, hasHousehold: false, isHeadOfHousehold: null, relationshipToHead: null },
    { scenario: 'uasc-separated-child', givenName: 'QaChildThree', familyName: 'Synthetic', countryOfOrigin: 'SSD', gender: 'FEMALE', isMinor: true, isUasc: true, hasHousehold: false, isHeadOfHousehold: null, relationshipToHead: null },
    { scenario: 'household-head', givenName: 'QaHeadFour', familyName: 'Synthetic', countryOfOrigin: 'COD', gender: 'MALE', isMinor: false, isUasc: false, hasHousehold: true, isHeadOfHousehold: true, relationshipToHead: null },
    { scenario: 'household-member', givenName: 'QaMemberFive', familyName: 'Synthetic', countryOfOrigin: 'SSD', gender: 'FEMALE', isMinor: false, isUasc: false, hasHousehold: true, isHeadOfHousehold: false, relationshipToHead: 'OTHER_RELATIVE' },
  ];
  return rows.map((row, index) => ({ ...row, externalRef: `${prefix}-${String(index + 1).padStart(2, '0')}` }));
}

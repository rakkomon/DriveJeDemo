import {enrolmentSummary, summaryAfter, usableSummary} from '../enrolmentSummary';

const enrolment = {snapshot: {stages: [{id: 'a', amountSen: 100000}, {id: 'b', amountSen: 278000}]}, firstStagePaid: true,
  currentStage: 'ldl', intakeId: 'kpp01-2026-11-28', ldl: {expiresOn: '2028-11-20'}};

describe('enrolmentSummary', () => {
  it('derives every field from the enrolment, registration status and stage balances', () => {
    expect(enrolmentSummary({enrolment, registrationStatus: 'verified', balances: [{id: 'a', receivedSen: 100000}, {id: 'old', receivedSen: 'bad'}]})).toEqual({
      registrationStatus: 'verified', receivedSen: 100000, totalSen: 378000, paidStageCount: 1, firstStagePaid: true,
      currentStage: 'ldl', intakeClassId: 'kpp01-2026-11-28', ldlExpiresOn: '2028-11-20', stageReceivedSen: {a: 100000, old: 'bad'},
    });
    expect(enrolmentSummary({enrolment: {}})).toEqual({registrationStatus: null, receivedSen: 0, totalSen: 0, paidStageCount: 0,
      firstStagePaid: false, currentStage: 'registered', intakeClassId: null, ldlExpiresOn: null, stageReceivedSen: {}});
  });
  it('applies the writes a command is about to make', () => {
    const sources = {registrationStatus: 'submitted', balances: [{id: 'a', receivedSen: 100000}]};
    const after = summaryAfter({enrolment, sources, patch: {currentStage: 'kpp02'}, registrationStatus: 'verified', balance: {id: 'a', receivedSen: 0}});
    expect([after.currentStage, after.registrationStatus, after.receivedSen, after.paidStageCount]).toEqual(['kpp02', 'verified', 0, 0]);
    expect(summaryAfter({enrolment, sources}).registrationStatus).toBe('submitted');
  });
  it('trusts only a complete summary', () => {
    expect(usableSummary({})).toBeNull();
    expect(usableSummary({summary: {receivedSen: 0}})).toBeNull();
    const summary = enrolmentSummary({enrolment});
    expect(usableSummary({summary})).toBe(summary);
  });
});

// Explicit test flags only; never infer a real learner is test data.
export const operationalRecord = value => Boolean(value) && value.demo !== true && value.test !== true && value.isTest !== true && value.teamTest !== true && value.archived !== true;

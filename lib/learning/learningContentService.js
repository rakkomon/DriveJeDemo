import {
  practiceQuestions,
  roadSigns,
  sourceReferences,
  theoryModules,
  videos,
  colourRecognitionActivities,
} from "./staticLearningContent";
import { RIGHTS_STATUS, VERIFICATION_STATUS } from "./modelContracts";

export function getTheoryModules() {
  return theoryModules;
}

export function getTheoryModuleById(moduleId) {
  return theoryModules.find((module) => module.id === moduleId) ?? null;
}

export function getAdjacentTheoryModules(moduleId) {
  const index = theoryModules.findIndex((module) => module.id === moduleId);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: theoryModules[index - 1] ?? null,
    next: theoryModules[index + 1] ?? null,
  };
}

export function getLocalizedModule(module, language) {
  if (!module) return null;
  return {
    ...module,
    // The official BM heading remains visible when no reviewed English title exists.
    displayTitle:
      language === "bm" ? module.officialTitleBM : module.titleEN ?? module.id,
    displayDescription:
      language === "bm" ? module.descriptionBM : module.descriptionEN,
  };
}

export function getPublishedRoadSigns(records = roadSigns) {
  return records.filter(
    (record) =>
      record.verificationStatus === VERIFICATION_STATUS.PUBLISHED &&
      record.imageRightsStatus === RIGHTS_STATUS.APPROVED &&
      Boolean(record.imageAsset)
  );
}

export function getPublishedQuestions(records = practiceQuestions) {
  return records.filter(
    (record) => record.verificationStatus === VERIFICATION_STATUS.PUBLISHED
  );
}

export function getApprovedVideos(records = videos) {
  return records.filter(
    (record) =>
      record.verificationStatus === VERIFICATION_STATUS.PUBLISHED &&
      record.rightsStatus === RIGHTS_STATUS.APPROVED &&
      Boolean(record.sourceUrl)
  );
}

export function getApprovedColourActivities(records = colourRecognitionActivities) {
  return records.filter(
    (record) =>
      record.verificationStatus === VERIFICATION_STATUS.PUBLISHED &&
      record.rightsStatus === RIGHTS_STATUS.APPROVED
  );
}

export function getSourceById(sourceId) {
  return sourceReferences.find((source) => source.id === sourceId) ?? null;
}

export function evaluatePublishedQuestion(question, selectedAnswerId) {
  if (!question || question.verificationStatus !== VERIFICATION_STATUS.PUBLISHED) {
    throw new Error("Only published questions can be evaluated");
  }
  return {
    questionId: question.id,
    selectedAnswerId,
    correctAnswerId: question.correctAnswerId,
    isCorrect: selectedAnswerId === question.correctAnswerId,
    conceptIds: question.topicIds,
    sourceId: question.sourceId,
  };
}

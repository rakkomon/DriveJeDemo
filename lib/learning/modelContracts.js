/**
 * Runtime status constants and JSDoc contracts for regulated Learning content.
 * Content records are versioned and separated from presentation components.
 */

export const CONTENT_STATUS = Object.freeze({
  VERIFIED: "verified",
  PARTIAL: "partial",
  AWAITING_SOURCE: "awaiting_source",
});

export const VERIFICATION_STATUS = Object.freeze({
  DRAFT: "draft",
  SOURCE_CHECKED: "source_checked",
  APPROVED: "approved",
  PUBLISHED: "published",
  DEPRECATED: "deprecated",
});

export const RIGHTS_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  RESTRICTED: "restricted",
});

export const RELIABILITY_TIER = Object.freeze({
  TIER_1: "tier_1",
  TIER_2: "tier_2",
  TIER_3: "tier_3",
});

/**
 * @typedef {Object} TheoryModule
 * @property {string} id
 * @property {number} chapterNumber
 * @property {string} officialTitleBM
 * @property {string} titleEN
 * @property {string|null} descriptionBM
 * @property {string} descriptionEN
 * @property {"verified"|"partial"|"awaiting_source"} contentStatus
 * @property {Array<LearningLesson>} lessons
 * @property {Array<string>} sourceReferences
 * @property {string} version
 * @property {string|null} lastVerifiedAt
 */

/**
 * @typedef {Object} LearningLesson
 * @property {string} id
 * @property {string} moduleId
 * @property {number} order
 * @property {string} titleBM
 * @property {string} titleEN
 * @property {string} bodyBM
 * @property {string} bodyEN
 * @property {Array<string>} conceptIds
 * @property {Array<string>} mediaIds
 * @property {Array<string>} sourceIds
 * @property {number|null} estimatedMinutes
 * @property {string} verificationStatus
 * @property {string} version
 */

/**
 * @typedef {Object} RoadSign
 * @property {string} id
 * @property {string} officialNameBM
 * @property {string} officialNameEN
 * @property {string} officialMeaningBM
 * @property {string} officialMeaningEN
 * @property {string} studentExplanationBM
 * @property {string} studentExplanationEN
 * @property {string|null} imageAsset
 * @property {string} kppModuleId
 * @property {number|null} kppPage
 * @property {string} sourceId
 * @property {number|null} sourcePage
 * @property {string|null} sourceSection
 * @property {string|null} jkrStandard
 * @property {string|null} jkrReference
 * @property {string} verificationStatus
 * @property {string} imageRightsStatus
 * @property {Array<string>} confusionTags
 * @property {string} version
 * @property {string|null} lastVerifiedAt
 */

/**
 * @typedef {Object} PracticeQuestion
 * @property {string} id
 * @property {string} moduleId
 * @property {string|null} lessonId
 * @property {Array<string>} topicIds
 * @property {string} questionBM
 * @property {string} questionEN
 * @property {Array<{id: string, labelBM: string, labelEN: string}>} options
 * @property {string} correctAnswerId
 * @property {string} explanationBM
 * @property {string} explanationEN
 * @property {string} sourceId
 * @property {number|null} sourcePage
 * @property {string|null} sourceSection
 * @property {string} difficulty
 * @property {Array<string>} licenceClasses
 * @property {string} verificationStatus
 * @property {string} version
 * @property {string|null} lastVerifiedAt
 */

/**
 * @typedef {Object} SourceReference
 * @property {string} id
 * @property {string} authority
 * @property {string} documentTitle
 * @property {string|null} documentDate
 * @property {string|null} url
 * @property {number|null} page
 * @property {string|null} section
 * @property {string|null} effectiveDate
 * @property {string} accessedAt
 * @property {"tier_1"|"tier_2"|"tier_3"} reliabilityTier
 * @property {string} status
 */

/**
 * @typedef {Object} ColourRecognitionActivity
 * @property {string} id
 * @property {string} titleBM
 * @property {string} titleEN
 * @property {string} instructionsBM
 * @property {string} instructionsEN
 * @property {string|null} visualAsset
 * @property {Array<{id: string, labelBM: string, labelEN: string}>} options
 * @property {string} correctOptionId
 * @property {string} explanationBM
 * @property {string} explanationEN
 * @property {string} sourceId
 * @property {string} verificationStatus
 * @property {string} rightsStatus
 * @property {string} version
 * @property {string|null} lastVerifiedAt
 */

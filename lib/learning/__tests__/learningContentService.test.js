import {
  evaluatePublishedQuestion,
  getApprovedVideos,
  getPublishedQuestions,
  getPublishedRoadSigns,
  getTheoryModules,
} from "../learningContentService";

test("keeps the five other chapters as placeholders while Bab 2 awaits publication", () => {
  const modules = getTheoryModules();
  expect(modules.map((module) => module.id)).toEqual([
    "KPP-G-01",
    "KPP-G-02",
    "KPP-G-03",
    "KPP-G-04",
    "KPP-G-05",
    "KPP-G-06",
  ]);
  modules.filter(module => module.id !== "KPP-G-02").forEach((module) => {
    expect(module.contentStatus).toBe("awaiting_source");
    expect(module.lessons).toEqual([]);
    expect(module.sourceReferences).toEqual([]);
  });
  expect(modules[1].contentStatus).toBe("partial");
  expect(modules[1].lessons).toHaveLength(6);
});

test("publishes road signs only when the record, image and image rights are approved", () => {
  const base = {
    id: "sign-1",
    verificationStatus: "published",
    imageRightsStatus: "approved",
    imageAsset: "/sign.png",
  };
  const records = [
    base,
    { ...base, id: "draft", verificationStatus: "draft" },
    { ...base, id: "pending-rights", imageRightsStatus: "pending" },
    { ...base, id: "missing-image", imageAsset: null },
  ];
  expect(getPublishedRoadSigns(records)).toEqual([base]);
});

test("publishes videos only when verification, rights and source URL are approved", () => {
  const approved = {
    id: "video-1",
    verificationStatus: "published",
    rightsStatus: "approved",
    sourceUrl: "https://example.com/video",
  };
  expect(
    getApprovedVideos([
      approved,
      { ...approved, id: "draft", verificationStatus: "draft" },
      { ...approved, id: "restricted", rightsStatus: "restricted" },
      { ...approved, id: "missing-url", sourceUrl: null },
    ])
  ).toEqual([approved]);
});

test("question correctness is deterministic and unavailable for drafts", () => {
  const published = {
    id: "question-1",
    verificationStatus: "published",
    correctAnswerId: "answer-b",
    topicIds: ["concept-1"],
    sourceId: "source-1",
  };
  expect(getPublishedQuestions([published, { ...published, id: "draft", verificationStatus: "draft" }])).toEqual([
    published,
  ]);
  expect(evaluatePublishedQuestion(published, "answer-b").isCorrect).toBe(true);
  expect(evaluatePublishedQuestion(published, "answer-a").isCorrect).toBe(false);
  expect(() => evaluatePublishedQuestion({ ...published, verificationStatus: "draft" }, "answer-b")).toThrow(
    "Only published questions can be evaluated"
  );
});


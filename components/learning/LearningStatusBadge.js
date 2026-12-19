"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";

const STATUS_KEYS = {
  practice: "learning.common.practiceAvailable",
  preview: "learning.common.preview",
  awaiting_source: "learning.common.awaitingSource",
  partial: "learning.common.partial",
  verified: "learning.common.verified",
  unavailable: "learning.common.unavailable",
};

const STATUS_STYLES = {
  practice: "bg-green-50 text-green-800",
  preview: "bg-amber-50 text-amber-900",
  verified: "bg-green-50 text-green-800",
  partial: "bg-amber-50 text-amber-900",
  awaiting_source: "bg-neutral-100 text-neutral-700",
  unavailable: "bg-neutral-100 text-neutral-600",
};

export default function LearningStatusBadge({ status }) {
  const { t } = useLearningLanguage();
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        STATUS_STYLES[status] ?? STATUS_STYLES.unavailable
      }`}
    >
      {t(STATUS_KEYS[status] ?? STATUS_KEYS.unavailable)}
    </span>
  );
}

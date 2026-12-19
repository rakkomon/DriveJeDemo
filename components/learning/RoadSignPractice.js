import RoadSignsExperience from "./RoadSignsExperience";

export default function RoadSignPractice({ requestedMode }) {
  const mode = ["learn", "identify", "match-meaning"].includes(requestedMode) ? requestedMode : "learn";
  return <RoadSignsExperience key={mode} mode={mode} />;
}

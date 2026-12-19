import RoadSignPractice from "@/components/learning/RoadSignPractice";

export const metadata = { title: "Road Signs Practice | DriveJe! Learning" };

export default async function RoadSignsPracticePage({ searchParams }) {
  const { mode } = await searchParams;
  return <RoadSignPractice requestedMode={mode} />;
}


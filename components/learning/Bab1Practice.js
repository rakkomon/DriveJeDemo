import ChapterPractice from "./ChapterPractice";
import content from "@/lib/learning/bab1Practice";

const chapter = {
  number: 1,
  title: "Pengenalan Lesen Memandu Malaysia (LMM) dan Tanda Isyarat Lalu Lintas",
  description: "Fahami lesen, kelayakan, isyarat lalu lintas, hazard dan KEJARA melalui fakta serta situasi jalan raya.",
  intro: "20 soalan merentas topik utama Bab 1, daripada kelas lesen hingga tindakan terhadap hazard. Ini sampel pembelajaran, bukan bank soalan lengkap.",
  preview: true,
  next: "/learning/theory/KPP-G-02",
};

export default function Bab1Practice() {
  return <ChapterPractice content={content} chapter={chapter} />;
}

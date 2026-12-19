import ChapterPractice from "./ChapterPractice";
import content from "@/lib/learning/bab2Practice.json";

const chapter = {
  number: 2,
  preview: true,
  title: "Kod Etika dan Tatakelakuan Pemandu",
  description: "Calon memandu bukan sekadar perlu tahu peraturan. Fahami sikap, integriti dan tatakelakuan sepanjang proses mendapatkan Lesen Memandu Malaysia.",
  intro: "Enam ringkasan ini merangkumi asas etika dan sembilan aspek tatakelakuan dalam Bab 2. Baca dahulu, kemudian cuba situasi latihan.",
  previous: "/learning/theory/KPP-G-01",
  next: "/learning/theory/KPP-G-03",
};

export default function Bab2Practice() {
  return <ChapterPractice content={content} chapter={chapter} />;
}

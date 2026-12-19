import SchoolBenefits from "@/components/SchoolBenefits";
import SchoolsIntro from "@/components/SchoolsIntro";
import RoadTraffic from "@/components/RoadTraffic";
import PhotoBackdrop, { FramedPhoto, PHOTOS } from "@/components/PhotoBackdrop";
import Reveal from "@/components/Reveal";
import SchoolInterestForm from "@/components/SchoolInterestForm";

export const metadata = {
  title: "List your driving school — DriveJe!",
  description:
    "Register your driving school's interest in being listed on DriveJe! ahead of launch.",
};

export default function SchoolsPage() {
  return (
    <main className="bg-brand-paper">
      <section className="relative overflow-hidden bg-brand-yellow px-6 pb-32 pt-16 md:px-12 md:pb-44 md:pt-24">
        <PhotoBackdrop src={PHOTOS.instructor} priority position="center 15%" />
        <div className="relative mx-auto max-w-3xl md:mx-0 md:ml-[max(0px,calc((100vw-72rem)/2))]">
          <Reveal>
            <SchoolsIntro />
          </Reveal>
        </div>

        <RoadTraffic />
      </section>

      <div className="mx-auto max-w-3xl px-6 py-20 md:px-12 md:py-28">
        <FramedPhoto src={PHOTOS.phoneNav} className="mb-16 aspect-[16/9]" sizes="(min-width: 768px) 48rem, 90vw" />
        <SchoolBenefits />

        <Reveal>
          <div className="mx-auto mt-16 max-w-xl rounded-3xl border border-black/10 bg-white p-6 shadow-soft">
            <SchoolInterestForm />
          </div>
        </Reveal>
      </div>
    </main>
  );
}

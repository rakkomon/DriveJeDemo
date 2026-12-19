import { redirect } from "next/navigation";

// Moved: KPP01 intakes now live inside the pipeline's KPP01 theory stage.
export default function Page() { redirect("/portal/pipeline/kpp01_theory"); }

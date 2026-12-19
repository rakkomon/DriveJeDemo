import {notFound} from 'next/navigation';
import StageView from '@/components/portal/StageView';
import {PIPELINE_STAGES} from '@/lib/app/pipelineStages';

// One stage view per pipeline stage, e.g. /portal/pipeline/kpp01_theory. Unknown stages are a 404, never an empty page.
export default async function Page({params}){const {stage}=await params;if(!PIPELINE_STAGES.some(s=>s[0]===stage))notFound();return <StageView stage={stage}/>;}

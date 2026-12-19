import {LearnerRegistration} from '@/components/portal/RegistrationWorkspace';
export default async function Page({searchParams}){const {id}=await searchParams;return <LearnerRegistration id={id}/>;}

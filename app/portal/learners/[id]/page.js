import {OfficeRegistration} from '@/components/portal/RegistrationWorkspace';
export default async function Page({params}){const {id}=await params;return <OfficeRegistration id={id}/>;}

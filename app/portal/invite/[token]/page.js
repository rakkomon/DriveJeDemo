import StaffInvite from "@/components/portal/StaffInvite";
export default async function InvitePage({params}){const {token}=await params;return <StaffInvite token={token}/>;}

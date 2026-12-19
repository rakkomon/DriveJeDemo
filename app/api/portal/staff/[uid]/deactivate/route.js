import { staffCommand } from "@/lib/server/portalHttp";
export async function POST(request,{params}) { return staffCommand(request,"staff.deactivate",{uid:(await params).uid}); }

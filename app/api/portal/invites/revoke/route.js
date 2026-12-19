import { staffCommand } from "@/lib/server/portalHttp";
export async function POST(request) { return staffCommand(request,"invite.revoke"); }

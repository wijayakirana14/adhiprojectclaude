export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { json, route } from "../../_lib/http";
import { isEmailReady } from "@/shared/config/loaders";

export const GET = route(async () => json({ emailReady: await isEmailReady() }));

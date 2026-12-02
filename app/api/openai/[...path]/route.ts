// Account validation and streaming use the same Node.js networking as login.
import { handle } from "../../openai";

export const GET = handle;
export const POST = handle;
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const preferredRegion = "iad1";

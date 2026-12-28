import { NextRequest } from "next/server";
import { handleMuseHealth } from "@/lib/muse/handlers";

export async function GET(request: NextRequest) {
  return handleMuseHealth(request);
}

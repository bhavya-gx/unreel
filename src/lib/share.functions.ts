import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminDb, requestBudget, visitorKey } from "./security.server";

export interface SharedMap {
  title: string;
  places: {
    id: string;
    name: string;
    address: string;
    lat: number | null;
    lon: number | null;
    emoji: string;
    category: string;
    reels: { id: string; url: string; provider: string }[];
  }[];
}

export const readSharedMap = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{12,128}$/) }))
  .handler(async ({ data }): Promise<SharedMap | null> => {
    await requestBudget("shared-map", visitorKey(), 30, 1000);
    const result = await adminDb.rpc("read_shared_map", { p_token: data.token });
    if (result.error) throw new Error("Shared maps are temporarily unavailable.");
    return result.data as SharedMap | null;
  });

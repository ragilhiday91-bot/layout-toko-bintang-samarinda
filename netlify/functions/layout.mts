import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";

interface LayoutRecord {
  layout: {
    roomW: number;
    roomH: number;
    snap: number;
    items: Array<{
      id: string;
      label: string;
      category: string;
      x: number;
      y: number;
      w: number;
      h: number;
      locked?: boolean;
    }>;
  };
  updatedAt: string;
  version: number;
  lastClientId?: string;
}

const STORE_NAME = "toko-bintang-samarinda";
const LAYOUT_KEY = "main-layout";

const NO_CACHE_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, no-cache, must-revalidate",
};

export default async (req: Request, _context: Context) => {
  const store = getStore({
    name: STORE_NAME,
    consistency: "strong",
  });

  if (req.method === "GET") {
    try {
      const record = (await store.get(LAYOUT_KEY, {
        type: "json",
        consistency: "strong",
      })) as LayoutRecord | null;

      if (!record) {
        return new Response(
          JSON.stringify({ layout: null, updatedAt: null, version: 0 }),
          { status: 200, headers: NO_CACHE_HEADERS }
        );
      }

      return new Response(JSON.stringify(record), {
        status: 200,
        headers: NO_CACHE_HEADERS,
      });
    } catch (err) {
      console.error("Failed to read layout blob:", err);
      return new Response(
        JSON.stringify({ error: "Gagal membaca data layout dari cloud." }),
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }
  }

  if (req.method === "PUT") {
    try {
      const body = (await req.json()) as {
        layout?: LayoutRecord["layout"];
        clientId?: string;
      };

      if (
        !body?.layout ||
        typeof body.layout.roomW !== "number" ||
        typeof body.layout.roomH !== "number" ||
        !Array.isArray(body.layout.items)
      ) {
        return new Response(
          JSON.stringify({ error: "Format data layout tidak valid." }),
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const now = Date.now();
      const record: LayoutRecord = {
        layout: body.layout,
        updatedAt: new Date(now).toISOString(),
        version: now,
        lastClientId: body.clientId,
      };

      await store.setJSON(LAYOUT_KEY, record);

      return new Response(
        JSON.stringify({
          ok: true,
          updatedAt: record.updatedAt,
          version: record.version,
        }),
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    } catch (err) {
      console.error("Failed to save layout blob:", err);
      return new Response(
        JSON.stringify({ error: "Gagal menyimpan data layout ke cloud." }),
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: NO_CACHE_HEADERS,
  });
};

export const config: Config = {
  path: "/api/layout",
  method: ["GET", "PUT"],
};

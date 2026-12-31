import { signProof } from "cms-isr-cache-runtime/edge";
import type { Site } from "./site";

export async function sendSignedRequest(req: Request, secret: string) {
  const proof = await signProof(
    req,
    new Uint8Array(await req.clone().arrayBuffer()),
    "3.121.25.244",
    secret,
  );
  for (const [name, value] of Object.entries(proof)) req.headers.set(name, value);
  return fetch(req);
}

export function createWebhook({ base, env }: Site) {
  const webhook = async (
    action: string,
    uuid: string,
    slug: string,
    extra: Record<string, unknown> = {},
  ) => {
    const req = new Request(
      `${base}/api/cache/revalidate-storyblok?token=${env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action,
          space_id: 123,
          story_uuid: uuid,
          full_slug: slug,
          ...extra,
        }),
      },
    );
    return sendSignedRequest(req, env.STORYBLOK_WEBHOOK_EDGE_SECRET);
  };
  return webhook;
}

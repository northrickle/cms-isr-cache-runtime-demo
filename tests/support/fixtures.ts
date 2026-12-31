import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";

interface FixtureStory {
  id: number;
  uuid: string;
  name: string;
  full_slug: string;
  slug: string;
  parent_id: number;
  published: boolean;
  content: {
    _uid: string;
    component: string;
    title?: string;
    seo?: { title: string; noindex: boolean }[];
    footer_links?: {
      label: string;
      component: string;
      _uid: string;
      link: { id: string; fieldtype: string; linktype: string };
    }[];
    body?: { name?: string; component?: string; _uid?: string }[];
  };
}

export function story(id: number, slug: string, name = slug, component = "page"): FixtureStory {
  const uuid = `00000000-0000-0000-0000-${String(id).padStart(12, "0")}`;
  return {
    id,
    uuid,
    name,
    slug,
    full_slug: slug,
    parent_id: 0,
    published: false,
    content: { _uid: uuid, component, body: [] },
  };
}

export function setHeading(story: FixtureStory, text: string) {
  if (story.content.component === "legal_page") {
    story.content.title = text;
    return;
  }
  story.content.body![0].name = text;
}

export async function createFixtureServer({ publishedSite = false } = {}) {
  const unavailable = new Set<string>();
  const reads: { path: string; version: string | null }[] = [];
  function readVersions(story: string | number) {
    const path = "/v2/cdn/stories/" + story;
    return reads.filter((read) => read.path === path).map((read) => read.version);
  }
  function readCount(story: string | number) {
    return readVersions(story).length;
  }
  const home = story(1, "home");
  home.content.body = [{ _uid: "intro", component: "profile_intro", name: "Alex Example" }];
  const privacy = story(3, "privacy-policy", "Privacy Policy", "legal_page");
  privacy.content.title = "Privacy Policy";
  const polishPrivacy = story(4, "polish-data-privacy", "Privacy Policy for Poland", "legal_page");
  const settings = story(5, "site_settings", "Site settings", "site_settings");
  settings.content.footer_links = [
    {
      _uid: "privacy-link",
      component: "link_item",
      label: "Privacy Policy",
      link: { fieldtype: "multilink", linktype: "story", id: privacy.uuid },
    },
  ];
  const unrelated = story(2, "unrelated");
  const stories = [home, privacy, polishPrivacy, settings, unrelated];
  const publishedStories = new Map<number, FixtureStory>();

  function publishStory(draft: FixtureStory) {
    draft.published = true;
    publishedStories.set(draft.id, structuredClone(draft));
  }

  if (publishedSite) {
    for (const draft of stories) publishStory(draft);
  }

  const fixture = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    res.setHeader("content-type", "application/json");
    reads.push({ path: url.pathname, version: url.searchParams.get("version") });

    if (url.pathname === "/v2/cdn/links") {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: "Expected a direct story read" }));
    }

    const visibleStories =
      url.searchParams.get("version") === "draft" ? stories : [...publishedStories.values()];
    if (url.pathname === "/v2/cdn/stories") {
      return res.end(JSON.stringify({ stories: visibleStories, cv: 1 }));
    }
    const links = visibleStories.map(({ id, uuid, name, full_slug }) => ({
      id,
      uuid,
      name,
      full_slug,
    }));
    const slug = decodeURIComponent(url.pathname.replace("/v2/cdn/stories/", ""));
    if (unavailable.has(slug)) {
      res.statusCode = 503;
      return res.end("{}");
    }
    const found = visibleStories.find(
      (item) => item.full_slug.replace(/\/$/, "") === slug || String(item.id) === slug,
    );

    const resolved = structuredClone(found);
    if (resolved && url.searchParams.get("language") === "pl") {
      if (resolved.content.component === "legal_page")
        resolved.content.title = "Privacy Policy for Poland";
      for (const link of resolved.content.footer_links ?? [])
        link.label = "Privacy Policy for Poland";
    }
    res.statusCode = found ? 200 : 404;
    res.end(
      JSON.stringify(found ? { story: resolved, cv: 1, rels: [], links } : { error: "Not found" }),
    );
  });

  fixture.listen(0, "127.0.0.1");
  await once(fixture, "listening");

  const address = fixture.address();
  if (!address || typeof address === "string") throw new Error("Missing fixture port");
  const port = address.port;
  return {
    fixture,
    unavailable,
    publishedStories,
    stories,
    home,
    privacy,
    settings,
    reads,
    readCount,
    readVersions,
    port,
    publishStory,
  };
}

export function signPreviewParams(
  spaceId: string,
  deliveryToken: string,
  storyId = "42",
  timestamp = String(Math.floor(Date.now() / 1000)),
) {
  return new URLSearchParams({
    _storyblok: storyId,
    "_storyblok_tk[space_id]": spaceId,
    "_storyblok_tk[timestamp]": timestamp,
    "_storyblok_tk[token]": createHash("sha1")
      .update(`${spaceId}:${deliveryToken}:${timestamp}`)
      .digest("hex"),
  });
}

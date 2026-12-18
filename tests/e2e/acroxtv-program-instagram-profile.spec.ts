import { expect, test } from "@playwright/test";

const programs = [
  { slug: "alta-data-te-tire", handle: "@altadata.tetire", href: "https://www.instagram.com/altadata.tetire/" },
  { slug: "mas-que-nutricion", handle: "@masquenutricion.lv", href: "https://www.instagram.com/masquenutricion.lv/" }
] as const;

const instagramHost = /(^|\.)(instagram\.com|cdninstagram\.com|fbcdn\.net)$|^graph\.facebook\.com$/i;

for (const program of programs) {
  test(`centers only ${program.handle}'s profile card against Most Viewed`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    await page.route(`**/api/acroxtv-feed/${program.slug}`, (route) => route.fulfill({ json: {
      programSlug: program.slug,
      episodes: {
        state: "available", asOf: "2026-08-18T00:00:00.000Z", items: [{
          videoId: "profile-layout", title: "Episodio de prueba", watchUrl: "https://youtube.com/watch?v=profile-layout",
          thumbnailUrl: "/e2e-thumbnail.svg", publishedAt: "2026-08-18T00:00:00.000Z", durationSeconds: 120, viewCount: 20
        }]
      },
      instagram: { state: "unavailable" }, live: { state: "unavailable" }
    } }));
    await page.goto(`/${program.slug}`);
    const popular = page.getByRole("region", { name: "Más vistos", exact: true }).locator(".social-card").first();
    const instagram = page.getByRole("region", { name: "Instagram", exact: true });
    const heading = instagram.getByRole("heading", { name: "Instagram" });
    const profile = instagram.getByRole("link", { name: `${program.handle} Ver perfil`, exact: true });
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 960 });
      await expect.poll(async () => {
        const [video, title, card] = await Promise.all([popular.boundingBox(), heading.boundingBox(), profile.boundingBox()]);
        if (!video || !title || !card) return Infinity;
        const centeredTop = video.y + (video.height - card.height) / 2;
        const belowHeading = title.y + title.height + 14;
        return Math.max(Math.abs(title.y - video.y), Math.abs(card.y - Math.max(centeredTop, belowHeading)));
      }).toBeLessThanOrEqual(2);
    }
  });

  for (const device of ["desktop", "mobile"]) {
    test(`shows ${program.handle} without Instagram posts on ${device}${device === "mobile" ? " @mobile" : ""}`, async ({ page }) => {
      const scopedFeedPath = `/api/acroxtv-feed/${program.slug}`;
      const instagramRequests: string[] = [];
      await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
      await page.route((url) => {
        if (instagramHost.test(url.hostname)) return true;
        const imageSource = url.pathname === "/_next/image" ? url.searchParams.get("url") : null;
        return imageSource !== null && instagramHost.test(new URL(imageSource, url).hostname);
      }, async (route) => {
        instagramRequests.push(route.request().url());
        await route.abort();
      });
      await page.route(`**${scopedFeedPath}`, (route) => route.fulfill({ json: {
        programSlug: program.slug,
        episodes: { state: "unavailable" },
        instagram: { state: "unavailable" },
        live: { state: "unavailable" }
      } }));

      const scopedFeed = page.waitForResponse((response) => new URL(response.url()).pathname === scopedFeedPath);
      await page.goto(`/${program.slug}`);
      expect(await (await scopedFeed).json()).toMatchObject({ instagram: { state: "unavailable" } });

      const media = page.getByRole("region", { name: "Medios del programa", exact: true });
      const instagram = media.getByRole("region", { name: "Instagram", exact: true });
      await expect(instagram).toBeVisible();
      const profile = instagram.getByRole("link", { name: `${program.handle} Ver perfil`, exact: true });
      await expect(profile).toBeVisible();
      await expect(profile.getByText(program.handle, { exact: true })).toBeVisible();
      await expect(profile.getByText("Ver perfil", { exact: true })).toBeVisible();
      await expect(profile).toHaveAttribute("href", program.href);
      await expect(profile).toHaveAttribute("target", "_blank");
      await expect(profile).toHaveAttribute("rel", /(?:^|\s)noopener(?:\s|$)/);
      await expect(profile).toHaveAttribute("rel", /(?:^|\s)noreferrer(?:\s|$)/);
      await expect(instagram.getByRole("link")).toHaveCount(1);
      await expect(instagram).not.toContainText(programs.find(({ slug }) => slug !== program.slug)!.handle);
      await expect(instagram.locator("iframe")).toHaveCount(0);

      await profile.scrollIntoViewIfNeeded();
      const artwork = profile.locator("img");
      await expect(artwork).toHaveAttribute("alt", "");
      await expect.poll(() => artwork.evaluate((image: HTMLImageElement) => (
        image.naturalWidth > 0 && new URL(image.currentSrc).origin === location.origin
      ))).toBe(true);
      expect(instagramRequests).toEqual([]);
    });
  }
}

import { expect, test } from "@playwright/test";

const sponsors = [
  ["Pinar Tenis Las Varillas", "https://www.instagram.com/pinartenislasvarillas/"],
  ["Magnus", "https://www.instagram.com/empanadasmagnus/"],
  ["FG Beauty", "https://www.instagram.com/fgbeautyday/"],
  ["San José", "https://www.instagram.com/distribuidora_sanjose/"],
  ["Sharol moda", "https://www.instagram.com/sharolmoda/"]
] as const;

test("keeps the split hero panels flush with inset copy and a separate media section", async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
  await page.route("https://**", async (route) => route.fulfill({ status: 204, body: "" }));
  await page.route("**/api/acroxtv-feed/**", async (route) => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ episodes: { state: "unavailable" }, instagram: { state: "unavailable" }, live: { state: "unavailable" } })
  }));
  await page.route("**/api/acroxtv-feed", async (route) => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ liveItem: null, latestEpisode: null, topEpisode: null, episodes: [], instagram: [], youtubeError: false, instagramError: true })
  }));

  for (const slug of ["alta-data-te-tire", "mas-que-nutricion"] as const) {
    for (const width of [1440, 1024, 375] as const) {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 960 });
      await page.goto(`/${slug}`);
      const hero = page.locator(".program-hero");
      const heading = hero.getByRole("heading", { level: 1 });
      const actions = hero.getByRole("navigation", { name: "Acciones del programa" });
      const latest = actions.getByRole("link", { name: "Ver último programa", exact: true });
      const instagram = actions.getByRole("link", { name: "Instagram", exact: true });
      const media = page.getByRole("region", { name: "Programación del programa", exact: true });
      await expect(heading).toBeVisible();
      await expect(media).toBeVisible();
      await expect(latest).toBeVisible();
      await expect(instagram).toBeVisible();
      await expect(hero).toHaveCSS("row-gap", "0px");
      await expect(hero).toHaveCSS("column-gap", "0px");
      await expect(hero).toHaveCSS("border-radius", width === 375 ? "17px" : "24px");
      await expect(heading).toHaveCSS("margin-top", "16px");
      const metrics = await hero.evaluate(async (element) => {
        await document.fonts.ready;
        const rect = (selector: string) => element.querySelector(selector)!.getBoundingClientRect().toJSON();
        return {
          hero: element.getBoundingClientRect().toJSON(), copy: rect(".program-hero-copy"), art: rect(".program-hero-identity"),
          kicker: rect(".program-hero-kicker"), title: rect("h1"), summary: rect(".program-hero-summary"),
          schedule: rect(".program-schedule"), actions: rect(".program-hero-copy nav"),
          scrollWidth: document.documentElement.scrollWidth
        };
      });
      const mediaBox = await media.boundingBox();
      expect(mediaBox).not.toBeNull();
      const withinPixel = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
      const desktop = width > 900;
      const inset = desktop ? width * .035 : 20;
      const gutter = width === 1440 ? width * .068 : width === 1024 ? width * .05 : width * .054;
      withinPixel(metrics.hero.left, gutter);
      withinPixel(width - metrics.hero.right, gutter);
      withinPixel(metrics.hero.top, desktop ? width === 1440 ? 144 : 106 : 88);
      for (const item of [metrics.kicker, metrics.title, metrics.summary, metrics.schedule, metrics.actions]) {
        withinPixel(item.left - metrics.copy.left, inset);
        expect(item.right).toBeLessThanOrEqual(metrics.copy.right - inset + 1);
      }
      expect(metrics.title.top).toBeGreaterThanOrEqual(metrics.kicker.bottom + 16);
      expect(metrics.title.top).toBeLessThanOrEqual(metrics.kicker.bottom + 22);
      withinPixel(metrics.summary.top - metrics.title.bottom, 20);
      withinPixel(metrics.schedule.top - metrics.summary.bottom, 20);
      withinPixel(metrics.actions.top - metrics.schedule.bottom, 24);
      withinPixel(metrics.kicker.top - metrics.copy.top, desktop ? inset : 24);
      withinPixel(metrics.copy.bottom - metrics.actions.bottom, desktop ? inset : 30);
      withinPixel(mediaBox!.x, metrics.hero.x);
      withinPixel(mediaBox!.width, metrics.hero.width);
      withinPixel(mediaBox!.y - metrics.hero.bottom, Math.max(30, width * .043));
      if (desktop) {
        withinPixel(metrics.copy.right, metrics.art.left);
        withinPixel(metrics.art.top, metrics.hero.top);
        withinPixel(metrics.art.bottom, metrics.hero.bottom);
        withinPixel(metrics.copy.top - metrics.hero.top, metrics.hero.bottom - metrics.copy.bottom);
      } else {
        withinPixel(metrics.art.top, metrics.hero.top);
        withinPixel(metrics.art.bottom, metrics.copy.top);
        withinPixel(metrics.art.width, metrics.copy.width);
        withinPixel(metrics.art.width / 1.7, metrics.art.height);
      }
      expect(metrics.scrollWidth).toBeLessThanOrEqual(width);

      await instagram.press("Shift+Tab");
      await expect(latest).toBeFocused();
      await expect(latest).toHaveCSS("outline-style", "solid");
      await page.keyboard.press("Tab");
      await expect(instagram).toBeFocused();
      await expect(instagram).toHaveCSS("outline-style", "solid");
      if (width === 1440 || width === 375) {
        await page.screenshot({ path: testInfo.outputPath(`${slug}-${width}.png`), fullPage: true, animations: "disabled" });
      }
    }
  }
});

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 375, height: 812 }
]) {
  test(`Alta Data sponsor cards are transparent, accessible Instagram links on ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.route("https://**", async (route) => route.fulfill({ status: 204, body: "" }));
    await page.route("**/api/acroxtv-feed/alta-data-te-tire", async (route) => route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ programSlug: "alta-data-te-tire", episodes: { state: "unavailable" }, instagram: { state: "unavailable" }, live: { state: "unavailable" } })
    }));
    await page.route("**/api/acroxtv-feed", async (route) => route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ liveItem: null, latestEpisode: null, topEpisode: null, episodes: [], instagram: [], youtubeError: false, instagramError: true })
    }));
    await page.goto("/alta-data-te-tire");

    const ribbon = page.getByRole("region", { name: "Nos acompañan" });
    await expect(ribbon.getByRole("heading", { name: "Con el apoyo de" })).toBeVisible();
    await ribbon.focus();
    const tracks = ribbon.locator("ul.sponsor-ribbon-track");
    await expect(tracks).toHaveCount(2);
    const originalTrack = tracks.nth(0);
    const duplicateTrack = tracks.nth(1);
    await expect(duplicateTrack).toHaveAttribute("aria-hidden", "true");

    for (let index = 0; index < sponsors.length; index += 1) {
      const [name, url] = sponsors[index];
      const originalLink = originalTrack.getByRole("link", { name });
      const duplicateLink = duplicateTrack.locator("a").nth(index);
      await expect(originalLink).toHaveAttribute("href", url);
      await expect(originalLink).toHaveAttribute("target", "_blank");
      await expect(originalLink).toHaveAttribute("rel", "noopener noreferrer");
      await expect(originalLink.locator("img")).toHaveAttribute("alt", name);
      await expect(duplicateLink).toHaveAttribute("href", url);
      await expect(duplicateLink).toHaveAttribute("tabindex", "-1");

      const card = originalLink.locator("..");
      const normalBorderWidth = await card.evaluate((element) => getComputedStyle(element).borderWidth);
      await card.hover();
      const geometry = await card.evaluate((element) => {
        const cardRect = element.getBoundingClientRect();
        const linkRect = element.querySelector("a")!.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          card: { x: cardRect.x, y: cardRect.y, width: cardRect.width, height: cardRect.height },
          link: { x: linkRect.x, y: linkRect.y, width: linkRect.width, height: linkRect.height },
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          hoverBackgroundImage: style.backgroundImage,
          borderWidth: style.borderWidth,
          before: getComputedStyle(element, "::before").backgroundImage,
          after: getComputedStyle(element, "::after").backgroundImage
        };
      });
      expect(normalBorderWidth).toBe("0px");
      expect(geometry.borderWidth).toBe("0px");
      expect(geometry.link).toEqual(geometry.card);
      expect(geometry.backgroundColor).toBe("rgba(0, 0, 0, 0)");
      expect(geometry.backgroundImage).toBe("none");
      expect(geometry.hoverBackgroundImage).toBe("none");
      expect(geometry.before).toBe("none");
      expect(geometry.after).toBe("none");
    }

    await expect(originalTrack.locator("a")).toHaveCount(6);
    expect(await originalTrack.locator("a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).tabIndex))).toEqual([0, 0, 0, 0, 0, 0]);
    const firstLink = originalTrack.locator("a").first();
    await firstLink.focus();
    await expect(firstLink).toBeFocused();
    expect(await firstLink.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none");
    if (viewport.name === "desktop") {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await firstLink.scrollIntoViewIfNeeded();
      await originalTrack.locator("li").first().screenshot({ path: "/tmp/program-surface-spacing/alta-data-sponsor-card.png" });
    }
  });
}

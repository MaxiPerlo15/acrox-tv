import { expect, test, type Locator } from "@playwright/test";

async function getVisibleLabel(locator: Locator): Promise<string> {
  return locator.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const words: string[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent?.trim()) continue;
      let ancestor = node.parentElement;
      let hidden = false;
      while (ancestor && ancestor !== element.parentElement) {
        if (ancestor.getAttribute("aria-hidden") === "true" || getComputedStyle(ancestor).display === "none" || getComputedStyle(ancestor).visibility === "hidden") {
          hidden = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (!hidden) words.push(node.textContent.trim());
    }
    return words.join(" ").replace(/\s+/g, " ").trim();
  });
}

const feed = { liveItem: null, latestEpisode: null, topEpisode: null, episodes: [], instagram: [], youtubeError: false, instagramError: true };

test.describe("approved home Lighthouse regressions", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    // Keep external embeds/social endpoints deterministic without contacting production services.
    await page.route("https://**", (route) => route.fulfill({ status: 204, body: "" }));
    await page.route("**/api/acroxtv-feed**", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify(feed) }));
  });

  for (const width of [375, 1440]) {
    test(`static camera advertises its source aspect ratio and keeps the hero reserved at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      const cameraPath = "/acrox-ui/home/estudio.webp";
      let releaseImage!: () => void;
      const imageGate = new Promise<void>((resolve) => { releaseImage = resolve; });
      const matchesCamera = (url: URL) => url.pathname === "/_next/image" && url.searchParams.get("url") === cameraPath;
      await page.route(matchesCamera, async (route) => {
        await imageGate;
        await route.continue();
      });
      const cameraRequest = page.waitForRequest((request) => matchesCamera(new URL(request.url())));
      await page.goto("/", { waitUntil: "domcontentloaded" });
      try {
        const hero = page.locator("#inicio");
        const image = hero.locator("img");
        const copy = hero.getByRole("heading", { level: 1 });
        const primary = hero.getByRole("link", { name: "Solicitar Propuesta" });
        const secondary = hero.getByRole("link", { name: "Ver Nuestros Proyectos" });
        await expect(hero.locator("video, iframe")).toHaveCount(0);
        await expect(image).toHaveCount(1);
        await expect(image).toHaveAttribute("alt", "");
        await expect(hero.getByRole("img")).toHaveCount(0);
        await expect(image).toHaveAttribute("sizes", "100vw");
        await expect(image).toHaveAttribute("width", "1881");
        await expect(image).toHaveAttribute("height", "836");
        await expect(image).toHaveCSS("object-fit", "cover");
        await expect(image).toHaveCSS("animation-name", "none");
        await expect(copy).toHaveText("Producción audiovisual integral para eventos, marcas y proyectos culturales.");
        await expect(primary).toHaveAttribute("href", "#contacto");
        await expect(secondary).toHaveAttribute("href", "/proyectos");
        const cameraPreload = page.locator('link[rel="preload"][as="image"][imagesrcset*="estudio.webp"]');
        await expect(cameraPreload).toHaveAttribute("imagesizes", "100vw");
        await cameraRequest;
        await page.evaluate(() => document.fonts.ready);
        const measure = () => Promise.all([hero, image, copy, primary, secondary].map((locator) => locator.boundingBox()));
        expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(0);
        const before = await measure();
        const [heroBox, imageBox] = before;
        expect(heroBox).not.toBeNull();
        expect(imageBox).not.toBeNull();
        expect(imageBox!.width).toBe(heroBox!.width);
        expect(imageBox!.height).toBeGreaterThanOrEqual(width === 375 ? 290 : 610);
        expect(imageBox!.height).toBeLessThanOrEqual(heroBox!.height);

        releaseImage();
        await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
        const { naturalWidth, naturalHeight } = await image.evaluate((img: HTMLImageElement) => ({ naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight }));
        expect(Math.abs(naturalWidth - naturalHeight * (1881 / 836))).toBeLessThanOrEqual(2);
        expect(await measure()).toEqual(before);
      } finally {
        releaseImage();
      }
    });
  }

  test("program logos use optimized delivery and reserve contained artwork inside one linked card", async ({ page }) => {
    for (const width of [375, 890, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const directory = page.locator("#acroxtv");
      await directory.scrollIntoViewIfNeeded();
      const card = directory.locator(".program-directory-card").first();
      await card.scrollIntoViewIfNeeded();
      const image = card.locator("img.program-directory-card-logo");
      await expect(image).toHaveCount(1);
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      const attrs = await image.evaluate((img: HTMLImageElement) => ({ src: img.currentSrc, sizes: img.sizes, fit: getComputedStyle(img).objectFit, box: img.getBoundingClientRect(), parent: img.parentElement!.getBoundingClientRect() }));
      expect(new URL(attrs.src).pathname).toBe("/_next/image");
      expect(attrs.sizes).toContain("330px");
      expect(attrs.sizes).not.toMatch(/^\s*(?:100vw|50vw)\s*$/);
      expect(attrs.fit).toBe("contain");
      expect(attrs.box.width).toBeGreaterThan(0);
      expect(attrs.box.height).toBeGreaterThan(0);
      expect(attrs.parent.width).toBeGreaterThan(0);
      await expect(directory.locator(".program-directory-card").first()).toHaveAttribute("href", /\/(alta-data-te-tire|mas-que-nutricion)$/);
      await expect(directory.locator(".program-directory-card").first().locator("a")).toHaveCount(0);
    }
  });

  test("program logo failure reveals the reserved fallback without changing the single card link", async ({ page }) => {
    await page.setViewportSize({ width: 890, height: 900 });
    await page.route((url) => url.pathname === "/_next/image" && url.searchParams.get("url")?.includes("/alta-data-logo.png"), (route) => route.fulfill({ status: 500, body: "image unavailable" }));
    await page.goto("/");
    const card = page.locator("#acroxtv .program-directory-card").first();
    await card.scrollIntoViewIfNeeded();
    const failedCard = page.locator("#acroxtv .program-directory-card").first();
    await failedCard.scrollIntoViewIfNeeded();
    await expect(failedCard.locator(".program-directory-card-placeholder")).toBeVisible();
    await expect(failedCard.locator(".program-directory-card-art")).toHaveAttribute("aria-hidden", "true");
    await expect(failedCard.locator("a")).toHaveCount(0);
    await expect(failedCard).toHaveAttribute("href", /\/(alta-data-te-tire|mas-que-nutricion)$/);
  });

  test("visible labels contribute to the six navigation and project link names", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const live = page.locator(".nav-stream-mobile");
    await expect(live).toContainText("ACROX TV");
    const accessibleNamePattern = (text: string) => new RegExp(text.trim().split(/\s+/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"), "i");
    const liveVisible = await live.innerText();
    await expect(live).toHaveAccessibleName(accessibleNamePattern(liveVisible));
    const projects = page.locator("#proyectos");
    await projects.scrollIntoViewIfNeeded();
    const projectLinks = projects.locator(".home-projects-teaser-grid > article a");
    await expect(projectLinks).toHaveCount(4);
    for (const link of await projectLinks.all()) {
      const visible = await getVisibleLabel(link);
      await expect(link).toHaveAccessibleName(accessibleNamePattern(visible));
    }
    const discovery = projects.locator("a.home-projects-teaser-card--cta");
    await expect(discovery).toContainText("Descubrí todos los proyectos");
    const discoveryVisible = await getVisibleLabel(discovery);
    await expect(discovery).toHaveAccessibleName(accessibleNamePattern(discoveryVisible));
  });
});

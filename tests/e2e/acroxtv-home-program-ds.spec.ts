import { expect, test } from "@playwright/test";

const viewports = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
const legacyFeed = { liveItem: null, latestEpisode: null, topEpisode: null, episodes: [], instagram: [], youtubeError: false, instagramError: true };
const slugFeeds = ["alta-data-te-tire", "mas-que-nutricion"].map((programSlug) => ({
  programSlug,
  episodes: { state: "unavailable" },
  instagram: { state: "unavailable" },
  live: { state: "unavailable" }
}));

test.describe("home program design-system alignment", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    await page.route("https://**", (route) => route.fulfill({ status: 204, body: "" }));
    await page.route("**/api/acroxtv-feed**", async (route) => {
      const url = new URL(route.request().url());
      const slug = url.searchParams.get("slug");
      const feed = slug ? slugFeeds.find((item) => item.programSlug === slug) ?? legacyFeed : legacyFeed;
      await route.fulfill({ contentType: "application/json", body: JSON.stringify(feed) });
    });
  });

  test("optimizes the program logo with lazy auto sizing and preserves the failure fallback", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const optimizerRequests: string[] = [];
    await page.route("**/_next/image**", async (route) => {
      const url = new URL(route.request().url());
      optimizerRequests.push(url.toString());
      await route.continue();
    });
    await page.goto("/");
    const programCard = page.locator("#acroxtv .program-directory-card").first();
    await programCard.scrollIntoViewIfNeeded();
    const logo = programCard.locator("img");
    const sizes = await logo.getAttribute("sizes");
    expect(sizes).toMatch(/^auto,\s*330px$/);
    expect(sizes).not.toMatch(/^\s*(?:100vw|50vw)\s*$/);
    await expect.poll(() => optimizerRequests.some((request) => {
      const url = new URL(request);
      return url.searchParams.get("url")?.includes("alta") && Number(url.searchParams.get("w")) > 0;
    })).toBe(true);
    const src = await logo.getAttribute("src");
    expect(src).toContain("/_next/image?");
    expect(await logo.getAttribute("srcset")).toMatch(/w=\d+/);
  });

  for (const viewport of viewports) {
    test(`matches home program card contract at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const hero = page.locator(".home-page .hero");
      await expect(hero.locator(".hero-metrics")).toHaveCount(0);
      const programHeading = page.locator("#acroxtv");
      const projectsSection = page.locator("#proyectos");
      const staticSectionHeadings = [
        programHeading.getByRole("heading", { level: 2, name: "Dos programas. Una señal." }),
        projectsSection.getByRole("heading", { level: 2, name: "Proyectos destacados de Acrox" })
      ];
      for (const heading of staticSectionHeadings) {
        await expect(heading).toBeVisible();
        // Check the painted heading and its ancestors before scrolling can trigger a reveal.
        expect(await heading.evaluate((node) => {
          for (let element: Element | null = node; element && element.tagName !== "MAIN"; element = element.parentElement) {
            const style = getComputedStyle(element);
            if (style.opacity !== "1" || style.transform !== "none" || style.animationName !== "none" || style.transitionDuration !== "0s") return false;
          }
          return true;
        })).toBe(true);
      }
      await programHeading.scrollIntoViewIfNeeded();
      await expect(programHeading.getByText("ACROX TV", { exact: true })).toBeVisible();
      await expect(programHeading.getByText(/PROGRAMACIÓN ORIGINAL/)).toHaveCount(0);
      const accent = hero.getByText("audiovisual", { exact: true });
      const gradient = await accent.evaluate((element) => {
        const style = getComputedStyle(element);
        const token = getComputedStyle(document.documentElement).getPropertyValue("--brand-accent-gradient").trim();
        return { backgroundImage: style.backgroundImage, token };
      });
      expect(gradient.token).not.toBe("");
      expect(gradient.backgroundImage).toContain("linear-gradient");
      expect(await accent.evaluate((element) => {
        const probe = document.createElement("span");
        probe.style.backgroundImage = "var(--brand-accent-gradient)";
        document.body.append(probe);
        const expected = getComputedStyle(probe).backgroundImage;
        probe.remove();
        return getComputedStyle(element).backgroundImage === expected;
      })).toBe(true);

      const projectsCard = projectsSection.locator(".home-projects-teaser-card").first();
      await projectsCard.scrollIntoViewIfNeeded();
      const programCard = programHeading.locator(".program-directory-card").first();
      await programCard.scrollIntoViewIfNeeded();
      const projectImage = projectsCard.locator("img[loading='lazy']");
      const programImage = programCard.locator("img");
      for (const image of [projectImage, programImage]) {
        await expect(image).toBeVisible();
        await expect.poll(() => image.evaluate((element) => {
          const img = element as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        }), { message: "A relevant visible home card image must load successfully" }).toBe(true);
      }
      await expect(programCard).toHaveClass(/home-projects-teaser-card/);
      await expect(programHeading.locator(".program-directory-card-meta")).toHaveCount(0);
      await expect(programCard).toContainText(/Alta Data|Nutrición/);
      await expect(projectsCard).toHaveCSS("background-image", /linear-gradient/);
      await expect(programCard).toHaveCSS("background-image", "none");
      const poster = programCard.locator(".program-directory-card-art");
      await expect(poster).toHaveCSS("background-image", /radial-gradient/);
      await expect(poster).toHaveCSS("border-radius", viewport.width === 375 ? "15px" : "20px");
      const posterBox = (await poster.boundingBox())!;
      expect(posterBox.width / posterBox.height).toBeCloseTo(viewport.width === 375 ? 1.77 : 1.91, 2);
      await expect(programCard).toHaveAttribute("href", /\/(alta-data-te-tire|mas-que-nutricion)$/);

      // The distinct card treatments still provide hover feedback, without moving either card.
      const projectBorder = await projectsCard.evaluate((element) => getComputedStyle(element).borderColor);
      const arrowColor = () => programCard.locator(".program-directory-card-copy").evaluate((element) =>
        getComputedStyle(element, "::after").backgroundColor
      );
      const restingArrow = await arrowColor();
      await projectsCard.hover();
      await expect(projectsCard).not.toHaveCSS("border-color", projectBorder);
      await expect(projectsCard).toHaveCSS("transform", "none");
      await expect(projectsCard).toHaveCSS("transition-duration", "0s");
      await programCard.hover();
      await expect.poll(arrowColor).not.toBe(restingArrow);
      await expect(programCard).toHaveCSS("transform", "none");
      await expect(programCard).toHaveCSS("transition-duration", "0s");
      const secondProgramCard = programHeading.locator(".program-directory-card").nth(1);
      await programCard.focus();
      await expect(programCard).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(secondProgramCard).toBeFocused();
      await expect.poll(() => secondProgramCard.evaluate((element) => element.tagName)).toBe("A");
      await expect.poll(() => secondProgramCard.evaluate((element) => getComputedStyle(element).outlineWidth)).toBe("2px");
      await secondProgramCard.press("Enter");
      await expect(page).toHaveURL(/\/(alta-data-te-tire|mas-que-nutricion)$/);
    });
  }
});

import { expect, test, type Locator } from "@playwright/test";

const programSlug = "alta-data-te-tire";
const routePath = `/${programSlug}`;
const fixtureThumbnailUrl = "/e2e-thumbnail.svg";

const episodes = [
  {
    videoId: "alta-latest",
    title: "Alta episodio más reciente",
    watchUrl: "https://youtube.com/watch?v=alta-latest",
    thumbnailUrl: fixtureThumbnailUrl,
    publishedAt: "2026-08-18T00:00:00.000Z",
    durationSeconds: 120,
    viewCount: 12
  },
  {
    videoId: "alta-popular",
    title: "Alta episodio más visto",
    watchUrl: "https://youtube.com/watch?v=alta-popular",
    thumbnailUrl: fixtureThumbnailUrl,
    publishedAt: "2026-08-17T00:00:00.000Z",
    durationSeconds: 120,
    viewCount: 100
  },
  {
    videoId: "alta-archive",
    title: "Alta episodio de archivo",
    watchUrl: "https://youtube.com/watch?v=alta-archive",
    thumbnailUrl: fixtureThumbnailUrl,
    publishedAt: "2026-08-16T00:00:00.000Z",
    durationSeconds: 120,
    viewCount: 50
  }
];

const programFeed = {
  programSlug,
  episodes: { state: "available", asOf: "2026-08-18T00:00:00.000Z", items: episodes },
  instagram: { state: "unavailable" },
  live: { state: "unavailable" }
};

const expectPreviewPlayerToFillContainer = async (
  preview: ReturnType<import("@playwright/test").Page["locator"]>,
  title: string
) => {
  const player = preview.locator(`iframe[title="${title}"]`);

  await expect(player).toBeVisible();
  const dimensions = await preview.evaluate((container) => {
    const { width, height } = container.getBoundingClientRect();
    const { width: playerWidth, height: playerHeight } = container.querySelector("iframe")!.getBoundingClientRect();
    return { width, height, playerWidth, playerHeight };
  });

  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.height).toBeGreaterThan(0);
  expect(dimensions.width / dimensions.height).toBeCloseTo(16 / 9, 2);
  expect(Math.abs(dimensions.playerWidth - dimensions.width)).toBeLessThanOrEqual(2.5);
  expect(Math.abs(dimensions.playerHeight - dimensions.height)).toBeLessThanOrEqual(2.5);
};

const settleRevealedCards = async (cards: Locator) => {
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.evaluate((element) => element.closest("[data-reveal]")?.classList.contains("is-visible"))).toBe(true);
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element.closest("[data-reveal]")!).opacity)).toBe("1");
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element.closest("[data-reveal]")!).transform)).toBe("none");
  }
};

const readCarouselPosition = async (
  carousel: ReturnType<import("@playwright/test").Page["locator"]>
) => carousel.locator(".carousel-track").evaluate((track) => {
  const firstCard = track.querySelector(".social-card");
  if (!firstCard) throw new Error("Carousel track has no card to measure.");

  return {
    translateX: new DOMMatrixReadOnly(getComputedStyle(track).transform).m41,
    firstCardX: firstCard.getBoundingClientRect().x
  };
});

test.describe("program media previews", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    await page.route(`**/api/acroxtv-feed/${programSlug}`, async (route) => {
      await route.fulfill({ contentType: "application/json", body: JSON.stringify(programFeed) });
    });
    await page.goto(routePath);
  });

  test("opens the scoped latest preview and restores its thumbnail with Escape", async ({ page }) => {
    const latest = page.getByRole("region", { name: "Último episodio" }).getByRole("button", { name: /Reproducir Alta episodio más reciente/i });

    await expect(latest).toBeVisible();
    await expect(latest.locator("img")).toHaveAttribute("alt", "Alta episodio más reciente");
    await expect.poll(() => latest.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await latest.click();
    await expect(page.locator('iframe[title="Alta episodio más reciente"]')).toHaveAttribute(
      "src",
      /youtube-nocookie\.com\/embed\/alta-latest/
    );

    await page.keyboard.press("Escape");
    await expect(page.locator('iframe[title="Alta episodio más reciente"]')).toHaveCount(0);
    await expect(latest).toBeVisible();
    await expect(latest).toBeFocused();
  });

  test("closes the latest preview after outside interaction", async ({ page }) => {
    const latest = page.getByRole("region", { name: "Último episodio" }).getByRole("button", { name: /Reproducir Alta episodio más reciente/i });

    await latest.click();
    await expect(page.locator('iframe[title="Alta episodio más reciente"]')).toBeVisible();

    await page.getByRole("heading", { name: "Alta Data ¡Te Tire!" }).click();
    await expect(page.locator('iframe[title="Alta episodio más reciente"]')).toHaveCount(0);
    await expect(latest).toBeFocused();
  });

  test("fills the latest preview media container on desktop", async ({ page }) => {
    const latestPreview = page.locator(".program-latest-preview");

    await latestPreview.getByRole("button", { name: /Reproducir Alta episodio más reciente/i }).click();
    await expectPreviewPlayerToFillContainer(latestPreview, "Alta episodio más reciente");
  });

  test("reuses the home carousel contract for scoped Más vistos without external controls", async ({ page }) => {
    const mediaRow = page.getByRole("region", { name: "Medios del programa" });
    const popularCarousel = mediaRow.getByRole("region", { name: "Más vistos" });

    await expect(popularCarousel.getByRole("button", { name: /Reproducir Alta episodio más visto/i })).toBeVisible();
    await expect(popularCarousel.locator(".carousel-track .social-card img")).toHaveCount(episodes.length);
    await expect(popularCarousel.getByRole("button", { name: /Siguiente|Anterior|Ir al item/i })).toHaveCount(0);

    const beforeEpisodesAutoSlide = await readCarouselPosition(popularCarousel);
    await page.waitForTimeout(4_700);
    const afterEpisodesAutoSlide = await readCarouselPosition(popularCarousel);

    expect(afterEpisodesAutoSlide.translateX).toBeLessThan(beforeEpisodesAutoSlide.translateX - 1);
    expect(afterEpisodesAutoSlide.firstCardX).toBeLessThan(beforeEpisodesAutoSlide.firstCardX - 1);
  });

  test("shows only the five most watched episodes in descending view order", async ({ page }) => {
    const items = [12, 100, 50, 500, 9, 150].map((viewCount, index) => ({
      ...episodes[0],
      videoId: `popular-${index}`,
      title: `Episodio popular ${index + 1}`,
      viewCount
    }));
    await page.route(`**/api/acroxtv-feed/${programSlug}`, (route) => route.fulfill({
      json: { ...programFeed, episodes: { ...programFeed.episodes, items } }
    }));
    await page.reload();

    const carousel = page.getByRole("region", { name: "Más vistos", exact: true });
    const thumbnails = carousel.locator(".carousel-track .social-card img");
    await expect(thumbnails).toHaveCount(5);
    for (const [position, index] of [3, 5, 1, 2, 0].entries()) {
      await expect(thumbnails.nth(position)).toHaveAttribute("alt", items[index].title);
    }
    await expect(carousel.getByRole("button", { name: `Reproducir ${items[4].title}` })).toHaveCount(0);
  });

  test("keeps the program feed isolated and renders an honest unavailable Instagram card plus Footer", async ({ page }) => {
    const main = page.getByRole("main");
    const instagram = page.getByRole("region", { name: "Instagram" });

    await expect(main.getByText("Episodio de Más que Nutrición")).toHaveCount(0);
    await expect(instagram.getByRole("link", { name: /Ver perfil/ })).toHaveAttribute("href", "https://www.instagram.com/altadata.tetire/");
    await expect(instagram.getByRole("link")).toHaveCount(1);
    await expect(instagram.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    const sponsors = page.getByRole("region", { name: "Nos acompañan" });
    await expect(sponsors).toHaveCount(1);
    await expect(page.getByText("Estamos preparando este espacio para futuras colaboraciones.", { exact: true })).toHaveCount(0);
    await expect(page.locator(".sponsor-ribbon-placeholder")).toHaveCount(0);
    await expect(sponsors.locator("img, a[href*='instagram.com']")).toHaveCount(0);
    await expect(sponsors.locator(".sponsor-ribbon-track:not([aria-hidden]) .sponsor-ribbon-invitation")).toHaveCount(7);
    await expect(sponsors.getByRole("link", { name: "Próximamente. Tu marca acá. Ser sponsor de ACROX TV", exact: true })).toHaveCount(1);
    const duplicateTrack = sponsors.locator('.sponsor-ribbon-track[aria-hidden="true"]');
    await expect(duplicateTrack.locator("a")).toHaveCount(7);
    for (const link of await duplicateTrack.locator("a").all()) await expect(link).toHaveAttribute("tabindex", "-1");
    await expect(sponsors.locator("a[target='_blank']:not([rel~='noopener'])")).toHaveCount(0);
    await expect(sponsors.locator("a[target='_blank']:not([rel~='noreferrer'])")).toHaveCount(0);
    const [mediaBox, sponsorsBox, footerBox] = await Promise.all([
      page.getByRole("region", { name: "Medios del programa" }).boundingBox(),
      sponsors.boundingBox(),
      page.getByRole("contentinfo").boundingBox()
    ]);
    expect(mediaBox).not.toBeNull();
    expect(sponsorsBox).not.toBeNull();
    expect(footerBox).not.toBeNull();
    expect(sponsorsBox!.y).toBeGreaterThanOrEqual(mediaBox!.y + mediaBox!.height);
    expect(sponsorsBox!.y).toBeLessThan(footerBox!.y);
  });

  test("fills the latest preview media container without mobile overflow @mobile", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    const latestPreview = page.locator(".program-latest-preview");
    await latestPreview.getByRole("button", { name: /Reproducir Alta episodio más reciente/i }).click();
    await expectPreviewPlayerToFillContainer(latestPreview, "Alta episodio más reciente");
    expect(await page.locator("body").evaluate((body) => body.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("presents a dominant lead preview beside Todos los episodios above the popular row on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });

    const media = page.getByRole("region", { name: "Medios del programa" });
    const lead = media.getByRole("region", { name: "Último episodio" });
    const cards = media.getByRole("region", { name: /^(Todos los episodios|Más vistos|Instagram)$/ });

    await expect(media).toBeVisible();
    await expect(lead.getByRole("button", { name: /Reproducir Alta episodio más reciente/i })).toBeVisible();
    await expect(cards).toHaveCount(3);
    await settleRevealedCards(media.getByRole("region", { name: /^(Todos los episodios|Más vistos)$/ }));
    await expect(media.getByRole("region", { name: "Instagram", exact: true }).getByRole("link", { name: /Ver perfil/ })).toBeVisible();

    const [leadBox, outerFrame, previewBox, mostViewed, episodes, instagram, mediaBox] = await Promise.all([
      lead.boundingBox(),
      lead.locator(".program-latest").boundingBox(),
      lead.locator(".program-latest-preview").boundingBox(),
      cards.nth(0).boundingBox(),
      cards.nth(1).boundingBox(),
      cards.nth(2).boundingBox(),
      media.boundingBox()
    ]);
    for (const box of [leadBox, outerFrame, previewBox, mostViewed, episodes, instagram, mediaBox]) expect(box).not.toBeNull();

    expect(previewBox!.width / previewBox!.height).toBeCloseTo(16 / 9, 2);
    expect(outerFrame!.height).toBeLessThanOrEqual(495.1);
    expect(Math.abs(leadBox!.width / mostViewed!.width - 1.85)).toBeLessThanOrEqual(.02);
    expect(leadBox!.x + leadBox!.width).toBeLessThan(mostViewed!.x);
    expect(Math.abs(leadBox!.x - mediaBox!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(mostViewed!.x + mostViewed!.width - (mediaBox!.x + mediaBox!.width))).toBeLessThanOrEqual(2);
    expect(Math.abs(leadBox!.y - mostViewed!.y)).toBeLessThanOrEqual(2);
    expect(episodes!.y).toBeGreaterThan(leadBox!.y + leadBox!.height);
    expect(Math.abs(episodes!.y - instagram!.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(episodes!.x - leadBox!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(episodes!.width - leadBox!.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(instagram!.x - mostViewed!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(instagram!.width - mostViewed!.width)).toBeLessThanOrEqual(2);
  });

  test("stacks the home-style media cards without overflow on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    const media = page.getByRole("region", { name: "Medios del programa" });
    const lead = media.getByRole("region", { name: "Último episodio" });
    const cards = media.getByRole("region", { name: /^(Todos los episodios|Más vistos|Instagram)$/ });

    await expect(lead).toBeVisible();
    await expect(cards).toHaveCount(3);
    await settleRevealedCards(media.getByRole("region", { name: /^(Todos los episodios|Más vistos)$/ }));
    await expect(media.getByRole("region", { name: "Instagram", exact: true }).getByRole("link", { name: /Ver perfil/ })).toBeVisible();

    const [leadBox, previewBox, firstCard, secondCard, thirdCard] = await Promise.all([
      lead.boundingBox(),
      lead.locator(".program-latest-preview").boundingBox(),
      cards.nth(0).boundingBox(),
      cards.nth(1).boundingBox(),
      cards.nth(2).boundingBox()
    ]);

    expect(leadBox).not.toBeNull();
    expect(previewBox).not.toBeNull();
    expect(firstCard).not.toBeNull();
    expect(secondCard).not.toBeNull();
    expect(thirdCard).not.toBeNull();

    expect(previewBox!.width / previewBox!.height).toBeCloseTo(16 / 9, 1);
    expect(Math.abs(firstCard!.x - secondCard!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(secondCard!.x - thirdCard!.x)).toBeLessThanOrEqual(2);
    expect(firstCard!.y).toBeLessThan(secondCard!.y);
    expect(secondCard!.y).toBeLessThan(thirdCard!.y);
    expect(await page.locator("body").evaluate((body) => body.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

for (const [slug, width, height, state, mobile] of [
  [programSlug, 1440, 900, "available", false],
  [programSlug, 390, 844, "available", true],
  ["mas-que-nutricion", 375, 667, "stale", true]
] as const) {
  test.describe(`${slug} at ${width}×${height}`, () => {
    test.use({ hasTouch: mobile, viewport: { width, height } });
    test("scrolls and plays the full scoped episode archive", async ({ page }) => {
      const feedEpisodes = [12, 100, 50, 500, 9, 150].map((viewCount, index) => ({
        ...episodes[0],
        viewCount,
        videoId: `${slug}-${index}`,
        title: `${slug} episodio ${index + 1}`,
        publishedAt: `2026-08-${18 - index}T00:00:00.000Z`,
        watchUrl: `https://youtube.com/watch?v=${slug}-${index}`
      }));
      const requests: string[] = [];
      await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
      await page.route(/\/api\/acroxtv-feed(?:\/|$)/, async (route) => {
        const { pathname } = new URL(route.request().url());
        requests.push(`${route.request().method()} ${pathname}`);
        if (pathname === "/api/acroxtv-feed") {
          const unrelated = { ...episodes[0], title: "Contenido ajeno" };
          await route.fulfill({ json: {
            liveItem: null, latestEpisode: unrelated, topEpisode: unrelated, episodes: [unrelated],
            instagram: [], youtubeError: false, instagramError: false
          } });
          return;
        }
        await route.fulfill({ json: { ...programFeed, programSlug: slug, episodes: { ...programFeed.episodes, state, items: feedEpisodes } } });
      });
      await page.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ body: "Preview fixture" }));
      await page.goto(`/${slug}`);

      const lead = page.getByRole("region", { name: "Último episodio" });
      const latest = lead.getByRole("button", { name: `Reproducir ${feedEpisodes[0].title}` });
      const archive = page.getByRole("region", { name: "Todos los episodios" });
      const episodeList = archive.getByRole("list", { name: "Todos los episodios" });
      const rows = episodeList.getByRole("button");
      const older = feedEpisodes[5];
      await expect(latest).toBeVisible();
      await expect(lead.locator("iframe")).toHaveCount(0);
      await expect(archive.getByRole("heading", { name: "Todos los episodios" })).toBeVisible();
      await expect(rows).toHaveCount(feedEpisodes.length);
      for (const [index, episode] of feedEpisodes.entries()) {
        const row = rows.nth(index);
        await expect(row).toHaveAccessibleName(`Reproducir ${episode.title}`);
        await expect(row.getByText(String(index + 1), { exact: true })).toBeAttached();
        await expect(row.locator("img")).toHaveCount(1);
      }
      await expect(archive.locator(".carousel-track")).toHaveCount(0);
      await expect(archive.getByText("Contenido ajeno")).toHaveCount(0);

      expect(await episodeList.evaluate((list) => ({
        vertical: list.scrollHeight > list.clientHeight,
        horizontal: list.scrollWidth > list.clientWidth
      }))).toEqual({ vertical: true, horizontal: false });
      expect(await page.locator("body").evaluate((body) => body.scrollWidth <= window.innerWidth)).toBe(true);

      const selected = rows.last();
      await expect(selected).not.toBeInViewport();
      await episodeList.focus();
      await expect(episodeList).toBeFocused();
      for (const row of await rows.all()) {
        await page.keyboard.press("Tab");
        await expect(row).toBeFocused();
      }
      await expect(selected).toBeInViewport();
      expect(await episodeList.evaluate((list) => list.scrollTop)).toBeGreaterThan(0);
      if (!mobile) {
        await selected.hover();
        const before = await page.evaluate(() => window.scrollY);
        await page.mouse.wheel(0, 400);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
      }

      if (mobile) await selected.tap();
      else await selected.press("Enter");
      await expect(selected).toHaveAttribute("aria-current", "true");
      await expect(lead.getByTitle(older.title)).toHaveAttribute("src", new RegExp(`youtube-nocookie\\.com/embed/${older.videoId}\\?.*autoplay=1`));
      await expect(archive.locator("iframe")).toHaveCount(0);
      await expect(lead.getByRole("button", { name: "Cerrar reproductor" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(lead.locator("iframe")).toHaveCount(0);
      await expect(lead.getByRole("button", { name: `Reproducir ${older.title}` })).toBeVisible();
      await expect(selected).toBeFocused();

      await selected.press("Space");
      const reset = lead.getByRole("button", { name: "Volver al último" });
      await reset.click();
      await expect(lead.locator("iframe")).toHaveCount(0);
      await expect(latest).toBeFocused();
      await expect(reset).toHaveCount(0);
      await expect(archive.locator('[aria-current="true"]')).toHaveCount(0);
      expect(requests.sort()).toEqual(["GET /api/acroxtv-feed", `GET /api/acroxtv-feed/${slug}`]);
    });
  });
}

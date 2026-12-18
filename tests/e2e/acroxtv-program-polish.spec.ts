import { expect, test, type Locator } from "@playwright/test";

const programSlug = "alta-data-te-tire";
const programPath = `/${programSlug}`;
const canonicalProgramPaths = ["/alta-data-te-tire", "/mas-que-nutricion"];

const programFeeds = {
  "alta-data-te-tire": {
    programSlug: "alta-data-te-tire",
    episodes: {
      state: "available",
      asOf: "2026-08-18T00:00:00.000Z",
      items: [
        {
          videoId: "alta-latest",
          title: "Alta episodio más reciente",
          watchUrl: "https://youtube.com/watch?v=alta-latest",
          thumbnailUrl: "/e2e-thumbnail.svg",
          publishedAt: "2026-08-18T00:00:00.000Z",
          durationSeconds: 120,
          viewCount: 12
        }
      ]
    },
    instagram: { state: "unavailable" },
    live: { state: "unavailable" }
  },
  "mas-que-nutricion": {
    programSlug: "mas-que-nutricion",
    episodes: { state: "unavailable" },
    instagram: { state: "unavailable" },
    live: { state: "unavailable" }
  }
};
const legacyFeed = {
  liveItem: null,
  latestEpisode: null,
  topEpisode: null,
  episodes: [],
  instagram: [],
  youtubeError: false,
  instagramError: true
};

const footerParityCases = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, tag: "" },
  { name: "mobile", viewport: { width: 375, height: 812 }, tag: " @mobile" }
];

const geometryTolerance = 1;

type FooterMetrics = {
  x: number;
  width: number;
  right: number;
  height: number;
  styles: Record<string, string>;
};

async function readFooterMetrics(locator: Locator): Promise<FooterMetrics> {
  return locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const styles = getComputedStyle(element);

    return {
      x: rect.x,
      width: rect.width,
      right: rect.right,
      height: rect.height,
      styles: {
        display: styles.display,
        gridTemplateColumns: styles.gridTemplateColumns,
        backgroundImage: styles.backgroundImage,
        borderTopColor: styles.borderTopColor,
        paddingTop: styles.paddingTop,
        paddingInlineStart: styles.paddingInlineStart,
        paddingInlineEnd: styles.paddingInlineEnd
      }
    };
  });
}

function expectWithinGeometryTolerance(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(geometryTolerance);
}

async function waitForStableFooterLayout(footer: Locator) {
  // The shared logo is lazy and its loaded intrinsic ratio changes mobile layout.
  const logo = footer.getByRole("img", { name: "Logo Acrox" });
  await expect.poll(() => logo.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await footer.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

test.describe("program visual polish", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://**", async (route) => {
      await route.fulfill({ status: 204, body: "" });
    });
    await page.route("**/api/acroxtv-feed", async (route) => {
      await route.fulfill({ contentType: "application/json", body: JSON.stringify(legacyFeed) });
    });
    await Promise.all(Object.entries(programFeeds).map(async ([slug, feed]) => {
      await page.route(`**/api/acroxtv-feed/${slug}`, async (route) => {
        await route.fulfill({ contentType: "application/json", body: JSON.stringify(feed) });
      });
    }));
  });

  test("keeps the latest-program anchor mounted through loading and empty-feed states", async ({ page }) => {
    let releaseResponse!: () => void;
    const responseGate = new Promise<void>((resolve) => { releaseResponse = resolve; });
    await page.route("**/api/acroxtv-feed/alta-data-te-tire", async (route) => {
      await responseGate;
      await route.fulfill({ contentType: "application/json", body: JSON.stringify({
        programSlug: "alta-data-te-tire",
        episodes: { state: "unavailable" }, instagram: { state: "unavailable" }, live: { state: "unavailable" }
      }) });
    });
    await page.goto(programPath);
    const latestAnchor = page.locator("#ultimo-programa");
    await expect(latestAnchor).toHaveCount(1);
    await expect(latestAnchor).toContainText("Cargando programación");
    releaseResponse();
    await expect(latestAnchor).toHaveCount(1);
    await expect(latestAnchor).toContainText("La programación de YouTube aún no está disponible");
  });

  test("removes program-only copy while preserving an accessible, closable latest preview", async ({ page }) => {
    await page.goto(programPath);

    const main = page.getByRole("main");
    const latest = main.getByRole("region", { name: "Último episodio" });
    const trigger = latest.getByRole("button", { name: "Reproducir Alta episodio más reciente" });

    await expect(main.getByText("SEÑAL DEL PROGRAMA", { exact: true })).toHaveCount(0);
    await expect(latest.getByText("Último episodio", { exact: true })).toBeVisible();
    await expect(main.getByText("Conducción Acrox TV", { exact: true })).toHaveCount(0);
    await expect(latest).toBeVisible();
    await expect(trigger).toBeVisible();

    await trigger.click();
    await expect(latest.getByTitle("Alta episodio más reciente")).toBeVisible();
    expect(await latest.evaluate((element) => getComputedStyle(element, "::after").content)).toBe("none");

    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("removes analytics preferences from Footer while keeping privacy consent controls usable", async ({ page }) => {
    await page.goto(programPath);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("button", { name: /preferencias de analítica/i })).toHaveCount(0);
    await footer.getByRole("link", { name: "Politica de privacidad" }).click();
    const preferences = page.getByRole("button", { name: /preferencias de analítica/i });
    await expect(preferences).toBeVisible();
    await preferences.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("keeps the shared Footer navigating from a program page to home anchors", async ({ page }) => {
    await page.goto(programPath);

    const footer = page.getByRole("contentinfo");
    const aboutLink = footer.getByRole("link", { name: "Nosotros" });

    await expect(footer).toBeVisible();
    await expect(aboutLink).toHaveAttribute("href", "/#quienes-somos");
    await aboutLink.click();
    await expect(page).toHaveURL(/\/#quienes-somos$/);
    await expect(page.locator("#quienes-somos")).toBeVisible();
  });

  for (const canonicalProgramPath of canonicalProgramPaths) {
    test(`reveals the shared Footer and keeps its root anchors on ${canonicalProgramPath}`, async ({ page }) => {
      await page.goto(canonicalProgramPath);

      const footer = page.getByRole("contentinfo");
      const aboutLink = footer.getByRole("link", { name: "Nosotros" });

      await footer.scrollIntoViewIfNeeded();
      await expect(footer).toHaveClass(/is-visible/);
      await expect.poll(() => footer.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
      await expect(aboutLink).toHaveAttribute("href", "/#quienes-somos");

      await aboutLink.click();
      await expect(page).toHaveURL(/\/#quienes-somos$/);
    });
  }

  test("uses the same rendered kicker treatment for the home program directory as Quiénes Somos", async ({ page }) => {
    await page.goto("/");

    const aboutKicker = page.getByText("QUIÉNES SOMOS", { exact: true });
    const programKicker = page.getByText("ACROX TV", { exact: true });

    await expect(aboutKicker).toBeVisible();
    await expect(programKicker).toBeVisible();

    const styles = await Promise.all([aboutKicker, programKicker].map((kicker) => kicker.evaluate((element) => {
      const marker = element.parentElement?.querySelector("span:first-child");
      if (!marker) throw new Error("Kicker marker is missing.");
      const markerStyle = getComputedStyle(marker);
      const kickerStyle = getComputedStyle(element.parentElement!);
      return {
        display: kickerStyle.display,
        gap: kickerStyle.gap,
        markerHeight: markerStyle.height,
        markerWidth: markerStyle.width,
        markerBackground: markerStyle.backgroundImage
      };
    })));

    expect(styles[1]).toEqual(styles[0]);
  });

  test("uses split hero composition on both program routes without narrow-screen overflow", async ({ page }) => {
    for (const canonicalProgramPath of canonicalProgramPaths) {
      await page.setViewportSize({ width: 380, height: 812 });
      await page.goto(canonicalProgramPath);

      const main = page.getByRole("main");
      const hero = main.locator(".program-hero");
      const title = hero.getByRole("heading", { level: 1 });
      const identity = hero.locator(".program-hero-identity");
      await expect(title).toBeVisible();
      await expect(identity).toBeVisible();
      await expect(main.getByRole("region", { name: "Último episodio" })).toBeVisible();

      const styles = await hero.evaluate((element) => {
        const style = getComputedStyle(element);
        const after = getComputedStyle(element, "::after");
        return {
          border: style.borderTopWidth,
          background: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          boxShadow: style.boxShadow,
          decoration: after.content
        };
      });
      expect(styles.border).toBe("0px");
      expect(styles.background).toBe(canonicalProgramPath.includes("alta-data") ? "rgb(20, 19, 43)" : "rgb(37, 28, 24)");
      expect(styles.backgroundImage).toBe("none");
      expect(styles.boxShadow).toBe("none");
      expect(styles.decoration).toBe("none");
      const artworkImage = identity.locator(".program-hero-cover");
      const hostName = identity.locator(".program-host-name");
      await expect(artworkImage).toBeVisible();
      await expect(hostName).toBeVisible();
      await expect(identity).toHaveAccessibleName(canonicalProgramPath.includes("alta-data") ? "Luichi Garavoglia, conductora" : "Romina Cerutti, conductora");
      await expect(hostName).toHaveAttribute("alt", "");
      const alignment = await hero.evaluate((element) => {
        const heroRect = element.getBoundingClientRect();
        const copy = element.querySelector(".program-hero-copy")!.getBoundingClientRect();
        const art = element.querySelector(".program-hero-identity")!.getBoundingClientRect();
        const kicker = element.querySelector(".program-hero-kicker")!.getBoundingClientRect();
        return { heroTop: heroRect.top, copyTop: copy.top, artTop: art.top, artBottom: art.bottom, kickerTop: kicker.top, titleSize: parseFloat(getComputedStyle(element.querySelector("h1")!).fontSize) };
      });
      expect(alignment.artTop).toBe(alignment.heroTop);
      expect(alignment.artBottom).toBe(alignment.copyTop);
      expect(alignment.kickerTop - alignment.copyTop).toBe(24);
      expect(alignment.titleSize).toBeGreaterThanOrEqual(39);
      await expect(artworkImage).toHaveAttribute("src", canonicalProgramPath.includes("alta-data") ? /silueta-luichi\.webp/ : /silueta-conductora-masnutri\.webp/);
      await expect(hostName).toHaveAttribute("src", canonicalProgramPath.includes("alta-data") ? /nombre-conductora-adtt-trimmed\.webp/ : /nombre-conductora-masnutri-trimmed\.webp/);

      const identityStyles = await identity.evaluate((element) => {
        const style = getComputedStyle(element);
        return { border: style.borderTopWidth, background: style.backgroundImage };
      });
      expect(identityStyles.border).toBe("0px");
      expect(identityStyles.background).toContain("radial-gradient");
      expect(await page.locator("body").evaluate((body) => body.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  for (const footerParityCase of footerParityCases) {
    test(`matches home footer shell geometry for both program routes on ${footerParityCase.name}${footerParityCase.tag}`, async ({ page }, testInfo) => {
      await page.setViewportSize(footerParityCase.viewport);
      await page.goto("/");

      const homeFooter = page.getByRole("contentinfo");
      const homeShell = homeFooter.locator("..");
      await homeFooter.scrollIntoViewIfNeeded();
      await expect(homeFooter).toHaveCSS("opacity", "1");
      await waitForStableFooterLayout(homeFooter);

      const homeFooterMetrics = await readFooterMetrics(homeFooter);
      const homeShellMetrics = await homeShell.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const styles = getComputedStyle(element);
        return {
          x: rect.x,
          width: rect.width,
          right: rect.right,
          paddingTop: styles.paddingTop,
          paddingInlineStart: styles.paddingInlineStart,
          paddingInlineEnd: styles.paddingInlineEnd,
          maxWidth: styles.maxWidth
        };
      });

      for (const canonicalProgramPath of canonicalProgramPaths) {
        await page.goto(canonicalProgramPath);

        const programShell = page.locator(".program-footer-shell");
        const programFooter = programShell.getByRole("contentinfo");
        await programFooter.scrollIntoViewIfNeeded();
        await expect(programShell).toBeVisible();
        await expect(programFooter).toHaveClass(/is-visible/);

        await waitForStableFooterLayout(programFooter);
        await expect.poll(async () => {
          const { height } = await readFooterMetrics(programFooter);
          return Math.abs(height - homeFooterMetrics.height);
        }).toBeLessThanOrEqual(geometryTolerance);

        const programFooterMetrics = await readFooterMetrics(programFooter);
        const programShellMetrics = await programShell.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const styles = getComputedStyle(element);
          return {
            x: rect.x,
            width: rect.width,
            right: rect.right,
            paddingTop: styles.paddingTop,
            paddingInlineStart: styles.paddingInlineStart,
            paddingInlineEnd: styles.paddingInlineEnd,
            maxWidth: styles.maxWidth
          };
        });

        for (const property of ["x", "width", "right", "height"] as const) {
          expectWithinGeometryTolerance(programFooterMetrics[property], homeFooterMetrics[property]);
        }
        expect(programFooterMetrics.styles).toEqual(homeFooterMetrics.styles);
        expect(programShellMetrics).toMatchObject({
          maxWidth: homeShellMetrics.maxWidth,
          paddingTop: "0px",
          paddingInlineStart: homeShellMetrics.paddingInlineStart,
          paddingInlineEnd: homeShellMetrics.paddingInlineEnd
        });
        for (const property of ["x", "width", "right"] as const) {
          expectWithinGeometryTolerance(programShellMetrics[property], homeShellMetrics[property]);
        }

        const screenshot = testInfo.outputPath(`footer-parity-${footerParityCase.name}-${canonicalProgramPath.slice(1)}.png`);
        await programFooter.screenshot({ animations: "disabled", path: screenshot });
        await testInfo.attach(`footer-parity-${footerParityCase.name}-${canonicalProgramPath.slice(1)}`, {
          path: screenshot,
          contentType: "image/png"
        });
      }
    });
  }
});

import { expect, test } from "@playwright/test";

const programs = [
  { path: "/alta-data-te-tire", title: "Alta Data ¡Te Tire!", schedule: "Jueves · 20:00", instagram: "https://www.instagram.com/altadata.tetire/", host: "Luichi Garavoglia, conductora", logo: /alta-data-logo\.png/, portrait: /silueta-luichi\.webp/, lettering: /nombre-conductora-adtt-trimmed\.webp/, titlePlate: "rgb(20, 19, 43)", accent: "rgb(194, 180, 255)", action: "linear-gradient(103deg, rgb(50, 84, 206), rgb(99, 67, 213) 57%, rgb(117, 71, 174))" },
  { path: "/mas-que-nutricion", title: "Más que Nutrición", schedule: "Miércoles · 19:30", instagram: "https://www.instagram.com/masquenutricion.lv/", host: "Romina Cerutti, conductora", logo: /mas-que-nutricion\.webp/, portrait: /silueta-conductora-masnutri\.webp/, lettering: /nombre-conductora-masnutri-trimmed\.webp/, titlePlate: "rgb(37, 28, 24)", accent: "rgb(250, 193, 141)", action: "none" }
];

test.describe("program hero reference adaptation", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://**", async (route) => route.fulfill({ status: 204, body: "" }));
    await page.route("**/api/acroxtv-feed/**", async (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ episodes: { state: "unavailable" }, instagram: { state: "unavailable" }, live: { state: "unavailable" } }) }));
    await page.route("**/api/acroxtv-feed", async (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ liveItem: null, latestEpisode: null, topEpisode: null, episodes: [], instagram: [], youtubeError: false, instagramError: true }) }));
  });

  test("contains the painted artwork in its split panel and keeps mobile identity before the description", async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    for (const program of programs) {
      for (const viewport of [{ width: 1440, height: 960 }, { width: 375, height: 812 }, { width: 320, height: 812 }]) {
        await page.setViewportSize(viewport);
        await page.goto(program.path);
        const hero = page.getByRole("region", { name: program.title, exact: true });
        const heading = hero.getByRole("heading", { level: 1, name: program.title, exact: true });
        const artwork = hero.getByRole("img", { name: program.host, exact: true });
        await expect(heading).toBeVisible();
        await expect(heading).toHaveText(program.title);
        await expect(heading).toHaveCSS("color", "rgb(246, 246, 252)");
        await expect(artwork).toBeVisible();
        await expect(hero.getByRole("img")).toHaveCount(1);
        for (const [selector, src] of [[".program-hero-logo", program.logo], [".program-hero-cover", program.portrait], [".program-host-name", program.lettering]] as const) {
          const image = artwork.locator(selector);
          await expect(image).toHaveAttribute("src", src);
          await expect(image).toHaveAttribute("alt", "");
          await expect(image).toHaveCSS("object-fit", "contain");
        }
        const metrics = await hero.evaluate(async (element) => {
          await document.fonts.ready;
          const pixelBounds = async (image: HTMLImageElement) => {
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = 128;
            canvas.height = Math.round(128 * image.naturalHeight / image.naturalWidth);
            const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
            let top = canvas.height, bottom = -1;
            for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
              if (pixels[(y * canvas.width + x) * 4 + 3] > 8) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
            }
            const box = image.getBoundingClientRect();
            const height = Math.min(box.height, box.width * image.naturalHeight / image.naturalWidth);
            const position = getComputedStyle(image).objectPosition.split(" ")[1];
            const origin = box.top + (box.height - height) * parseFloat(position) / 100;
            return { top: origin + top / canvas.height * height, bottom: origin + (bottom + 1) / canvas.height * height, height: (bottom + 1 - top) / canvas.height * height, ratio: image.naturalWidth / image.naturalHeight, transparent: pixels.some((alpha, index) => index % 4 === 3 && alpha === 0) };
          };
          const [cover, host, logo] = await Promise.all([".program-hero-cover", ".program-host-name", ".program-hero-logo"].map((selector) => pixelBounds(element.querySelector<HTMLImageElement>(selector)!)));
          const rect = (selector: string) => element.querySelector(selector)!.getBoundingClientRect().toJSON();
          return { cover, host, logo, art: rect(".program-hero-identity"), copy: rect(".program-hero-copy"), title: rect("h1"), summary: rect(".program-hero-summary"), scrollWidth: document.documentElement.scrollWidth };
        });
        expect(metrics.cover.ratio).toBeCloseTo(1122 / 1402, 2);
        expect(metrics.cover.transparent).toBe(true);
        expect(metrics.cover.height).toBeGreaterThan(metrics.art.height * .6);
        expect(metrics.host.height).toBeGreaterThan(metrics.art.width * .025);
        expect(metrics.logo.height).toBeGreaterThan(metrics.art.width * .08);
        for (const image of [metrics.cover, metrics.host, metrics.logo]) {
          expect(image.top).toBeGreaterThanOrEqual(metrics.art.top - 1);
          expect(image.bottom).toBeLessThanOrEqual(metrics.art.bottom + 1);
        }
        expect(metrics.host.top).toBeGreaterThan(metrics.cover.top);
        if (viewport.width > 900) {
          expect(Math.abs(metrics.copy.right - metrics.art.left)).toBeLessThanOrEqual(1);
          expect(Math.abs(metrics.art.width - metrics.copy.width)).toBeLessThanOrEqual(1);
          expect(metrics.title.right).toBeLessThan(metrics.art.left);
        } else {
          expect(Math.abs(metrics.art.bottom - metrics.copy.top)).toBeLessThanOrEqual(1);
          expect(metrics.host.bottom).toBeLessThan(metrics.title.top);
          expect(metrics.title.bottom).toBeLessThan(metrics.summary.top);
          expect(Math.abs(metrics.art.width / metrics.art.height - 1.7)).toBeLessThan(.01);
        }
        expect(metrics.scrollWidth).toBeLessThanOrEqual(viewport.width);
        await expect(hero.getByRole("link", { name: "Ver último programa", exact: true })).toHaveAttribute("href", "#ultimo-programa");
        if (viewport.width === 1440 || viewport.width === 375) {
          await page.screenshot({ path: testInfo.outputPath(`hero-reference-${program.path.slice(1)}-${viewport.width}.png`), fullPage: true, animations: "disabled" });
        }
      }
    }
  });
  test("does not render the future-collaborations placeholder on either program", async ({ page }) => {
    for (const program of programs) {
      await page.goto(program.path);
      await expect(page.getByText("Estamos preparando este espacio para futuras colaboraciones.", { exact: true })).toHaveCount(0);
    }
  });
  test("loads transparent hero cutouts and separate host-name artwork with actual 19:30 metadata", async ({ page }) => {
    for (const viewport of [
      { name: "desktop", width: 1440, height: 960 },
      { name: "mobile", width: 375, height: 812 }
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
      await page.goto("/mas-que-nutricion");
      const cover = page.locator(".program-hero-cover");
      await expect(cover).toBeVisible();
      await expect(page.locator(".program-schedule")).toHaveText("Miércoles · 19:30");
      if (viewport.name === "mobile") await cover.scrollIntoViewIfNeeded();
      await expect(cover).toHaveAttribute("src", /caratula-masquenutricion-trimmed\.webp/);
      await expect(cover).toHaveAttribute("alt", "");
      const intrinsic = await cover.evaluate((image) => {
        const source = image as HTMLImageElement;
        const style = getComputedStyle(image);
        return { naturalWidth: source.naturalWidth, naturalHeight: source.naturalHeight, objectFit: style.objectFit, mask: style.maskImage };
      });
      expect(intrinsic.naturalWidth).toBe(1040);
      expect(intrinsic.naturalHeight).toBe(1346);
      expect(intrinsic.objectFit).toBe("contain");
      expect(intrinsic.mask).toBe("none");
      const hostName = page.locator(".program-host-name");
      await expect(hostName).toHaveAttribute("src", /nombre-conductora-masnutri-trimmed\.webp/);
      await expect(hostName).toHaveAttribute("alt", /conductora/i);
      expect(await hostName.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBe(2088);
      if (viewport.name === "desktop") { await page.emulateMedia({ reducedMotion: "reduce" }); await page.screenshot({ path: "/tmp/program-surface-spacing/hero-reference-nutrition-1440.png", fullPage: true }); }
    }
  });
  test("renders the Nutrition logo in the home program card with descriptive alternative text", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto("/");
    const card = page.locator('[data-program-cover]').filter({ hasText: "Más que Nutrición" });
    const logo = card.locator("img");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("src", /mas-que-nutricion\.webp/);
    expect(await logo.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(card.locator(".program-directory-card-placeholder")).toHaveCount(0);
    await card.scrollIntoViewIfNeeded();
    await card.screenshot({ path: "/tmp/program-surface-spacing/home-nutrition-logo-1440.png" });
    await expect(logo).toHaveAttribute("alt", /logo.*Más que Nutrición/i);
  });

  test("preserves Home CTAs and themes the split program hero with the schedule before actions", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    await page.goto("/");
    const homeHero = page.getByRole("main").locator("#inicio");
    await expect(homeHero.getByRole("heading", { level: 1, name: "Producción audiovisual integral para eventos, marcas y proyectos culturales.", exact: true })).toBeVisible();
    const proposal = homeHero.getByRole("link", { name: "Solicitar Propuesta", exact: true });
    const projects = homeHero.getByRole("link", { name: "Ver Nuestros Proyectos", exact: true });
    await expect(proposal).toBeVisible();
    await expect(proposal).toHaveAttribute("href", "#contacto");
    await expect(proposal).toHaveCSS("background-image", /linear-gradient/);
    await expect(proposal).toHaveCSS("border-radius", "999px");
    await expect(proposal).toHaveCSS("font-weight", "700");
    await expect(projects).toBeVisible();
    await expect(projects).toHaveAttribute("href", "/proyectos");
    await page.screenshot({ path: testInfo.outputPath("program-hero-home-ds-1440.png") });

    for (const program of programs) {
      await page.goto(program.path);
      const sponsors = page.getByRole("region", { name: "Nos acompañan" });
      await expect(sponsors).toBeVisible();
      await expect(sponsors.locator(".sponsor-ribbon-track:not([aria-hidden]) li")).toHaveCount(program.path === "/alta-data-te-tire" ? 6 : 7);
      await expect(sponsors.getByRole("heading", { name: "Con el apoyo de" })).toHaveCSS("color", "rgb(246, 246, 252)");
      await expect(page.getByRole("region", { name: "Último episodio", exact: true }).locator(".program-media-heading")).toBeVisible();
      const hero = page.getByRole("region", { name: program.title, exact: true });
      const heading = hero.getByRole("heading", { level: 1, name: program.title, exact: true });
      const schedule = hero.locator(".program-schedule");
      const actions = hero.getByRole("navigation", { name: "Acciones del programa", exact: true });
      const latest = actions.getByRole("link", { name: "Ver último programa", exact: true });
      const instagram = actions.getByRole("link", { name: "Instagram", exact: true });
      await expect(hero).toHaveCSS("background-color", program.titlePlate);
      await expect(hero).toHaveCSS("border-radius", "24px");
      await expect(hero.locator(".program-hero-kicker")).toHaveCSS("color", program.accent);
      await expect(schedule).toHaveText(program.schedule);
      await expect(schedule).toBeVisible();
      const order = await hero.evaluate((element) => {
        const summary = element.querySelector(".program-hero-summary")!;
        const schedule = element.querySelector(".program-schedule")!;
        const actions = element.querySelector(".program-hero-copy nav")!;
        return [Boolean(summary.compareDocumentPosition(schedule) & Node.DOCUMENT_POSITION_FOLLOWING), Boolean(schedule.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING), schedule.getBoundingClientRect().bottom < actions.getBoundingClientRect().top];
      });
      expect(order).toEqual([true, true, true]);
      await expect(heading).toBeVisible();
      await expect(heading).toHaveCSS("font-family", /Exo 2/);
      const fontSize = 1440 * .055;
      await expect(heading).toHaveCSS("font-size", `${fontSize}px`);
      await expect(heading).toHaveCSS("line-height", `${fontSize}px`);
      await expect(heading).toHaveCSS("letter-spacing", "-5.148px");
      await expect(latest).toBeVisible();
      await expect(latest).toHaveAttribute("href", "#ultimo-programa");
      await expect(latest).toHaveCSS("padding", "10px 18px");
      await expect(latest).toHaveCSS("border-radius", "80px");
      await expect(latest).toHaveCSS("font-weight", "700");
      await expect(latest).toHaveCSS("background-image", program.action);
      if (program.action === "none") await expect(latest).toHaveCSS("background-color", "rgb(247, 189, 139)");
      await expect(latest).toHaveCSS("transition-duration", "0s");
      await expect(instagram).toBeVisible();
      await expect(instagram).toHaveAttribute("href", program.instagram);
    }
  });
  for (const program of programs) {
    test(`keeps ${program.title} readable and contained at desktop and mobile sizes`, async ({ page }) => {
      for (const viewport of [{ width: 1440, height: 960 }, { width: 375, height: 812 }]) {
        await page.setViewportSize(viewport);
        await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
        await page.goto(program.path);

        const hero = page.locator(".program-hero");
        const heading = hero.getByRole("heading", { level: 1, name: program.title });
        await expect(heading).toHaveCount(1);
        await expect(heading).toHaveAttribute("aria-label", program.title);
        if (program.path.includes("alta")) await expect(heading.locator("span")).toHaveText(["Alta Data", "¡Te Tire!"]);
        if (program.path.includes("nutricion")) await expect(heading.locator("span")).toHaveText(["Más que", "Nutrición"]);
        const cover = hero.locator("img.program-hero-cover");
        await expect(cover).toBeVisible();
        await expect(hero.getByRole("link", { name: "Ver último programa" })).toHaveAttribute("href", "#ultimo-programa");
        await expect(hero.getByRole("link", { name: "Instagram" })).toHaveAttribute("href", program.instagram);
        await expect(hero.getByText(program.schedule, { exact: true })).toBeVisible();
        await expect(page.locator("#ultimo-programa")).toHaveCount(1);
        await expect(page.locator(".program-media-heading")).toBeVisible();
        const heroStyles = await hero.evaluate((element) => ({
          titleColor: getComputedStyle(element.querySelector("h1")!).color,
          backgroundImage: getComputedStyle(element).backgroundImage,
          coverFit: getComputedStyle(element.querySelector("img")!).objectFit
        }));
        expect(heroStyles.titleColor).toBe("rgb(245, 247, 255)");
        expect(heroStyles.backgroundImage).toBe("none");
        expect(heroStyles.coverFit).toBe("contain");

        const metrics = await page.evaluate(() => {
          const hero = document.querySelector(".program-hero")!;
          const image = hero.querySelector("img.program-hero-cover")!;
          const rect = image.getBoundingClientRect();
          const label = document.querySelector(".program-media-heading")!;
          const kicker = hero.querySelector(".program-hero-kicker")!;
          const labelStyle = getComputedStyle(label);
          const kickerStyle = getComputedStyle(kicker);
          return {
            pageWidth: document.body.scrollWidth,
            viewportWidth: window.innerWidth,
            main: document.querySelector(".program-page-main")!.getBoundingClientRect().toJSON(),
            hero: hero.getBoundingClientRect().toJSON(),
            imageWidth: rect.width,
            imageHeight: rect.height,
            naturalRatio: (image as HTMLImageElement).naturalWidth / (image as HTMLImageElement).naturalHeight,
            renderedRatio: rect.width / rect.height,
            objectFit: getComputedStyle(image).objectFit,
            heroRadius: getComputedStyle(hero).borderRadius,
            coverRadius: getComputedStyle(image).borderRadius,
            coverMask: getComputedStyle(image).maskImage,
            watchCtaBackground: getComputedStyle(hero.querySelector("a")!).backgroundImage,
            heroMinHeight: parseFloat(getComputedStyle(hero).minHeight),
            heroColumns: getComputedStyle(hero).gridTemplateColumns.split(" ").length,
            titleSize: parseFloat(getComputedStyle(hero.querySelector("h1")!).fontSize),
            titleFamily: getComputedStyle(hero.querySelector("h1")!).fontFamily,
            titleLineHeight: getComputedStyle(hero.querySelector("h1")!).lineHeight,
            titleTracking: getComputedStyle(hero.querySelector("h1")!).letterSpacing,
            accent: getComputedStyle(hero).getPropertyValue("--program-accent").trim(),
            labelSize: labelStyle.fontSize,
            kickerSize: kickerStyle.fontSize,
            kickerWeight: kickerStyle.fontWeight,
            labelWeight: labelStyle.fontWeight,
            kickerWeight: kickerStyle.fontWeight,
            labelTracking: labelStyle.letterSpacing,
            kickerTracking: kickerStyle.letterSpacing
          };
        });

        expect(metrics.pageWidth).toBeLessThanOrEqual(metrics.viewportWidth);
        expect(metrics.imageWidth).toBeGreaterThan(240);
        expect(metrics.heroColumns).toBe(viewport.width > 800 ? 2 : 1);
        expect(metrics.heroMinHeight).toBe(0);
        expect(metrics.hero.x).toBe(0);
        expect(metrics.hero.width).toBe(metrics.viewportWidth);
        expect(metrics.main.x).toBe(0);
        expect(metrics.titleFamily).toContain("Exo 2");
        expect(parseFloat(metrics.titleTracking)).toBeCloseTo(-metrics.titleSize * .02, 1);
        expect(metrics.titleSize).toBeGreaterThanOrEqual(32);
        expect(metrics.titleSize).toBeLessThanOrEqual(84);
        expect(metrics.naturalRatio).toBeGreaterThan(.72);
        expect(metrics.naturalRatio).toBeLessThan(.9);
        expect(metrics.objectFit).toBe("contain");
        expect(metrics.heroRadius).toBe("0px");
        expect(parseFloat(metrics.coverRadius)).toBeLessThanOrEqual(4);
        expect(metrics.coverMask).toBe("none");
        expect(metrics.labelSize).toBe(metrics.kickerSize);
        expect(metrics.kickerWeight).toBe("600");
        expect(metrics.labelWeight).toBe(metrics.kickerWeight);
        expect(metrics.labelTracking).toBe(metrics.kickerTracking);
        if (viewport.width === 1440 || viewport.width === 375) { await page.emulateMedia({ reducedMotion: "reduce" }); await page.screenshot({ path: `/tmp/program-surface-spacing/hero-reference-${program.path.slice(1)}-${viewport.width}.png`, fullPage: true }); }
      }
    });
  }
});

import { expect, test } from "@playwright/test";

const programs = [
  { path: "/alta-data-te-tire", name: "Alta Data ¡Te Tire!", host: "Luichi Garavoglia, conductora", logo: /alta-data-logo\.png/, schedule: "Jueves · 20:00", instagram: "https://www.instagram.com/altadata.tetire/" },
  { path: "/mas-que-nutricion", name: "Más que Nutrición", host: "Romina Cerutti, conductora", logo: /mas-que-nutricion\.webp/, schedule: "Miércoles · 19:30", instagram: "https://www.instagram.com/masquenutricion.lv/" }
];

test.describe("program hero branding", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("acrox-ga-consent", "rejected"));
    await page.route("https://**", async (route) => route.fulfill({ status: 204, body: "" }));
  });

  test("host-name slots and contain-painted heights match across programs", async ({ page }) => {
    for (const width of [375, 1440]) {
      const metrics = [];
      for (const program of programs) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(program.path);
        const image = page.locator(".program-host-name");
        await image.evaluate(async (element) => (element as HTMLImageElement).decode());
        metrics.push(await image.evaluate((element) => {
          const image = element as HTMLImageElement;
          const box = element.getBoundingClientRect();
          const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
          return { width: box.width, height: box.height, paintedWidth: image.naturalWidth * scale, paintedHeight: image.naturalHeight * scale, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight };
        }));
      }
      expect(Math.abs(metrics[0].width - metrics[1].width)).toBeLessThanOrEqual(1);
      expect(Math.abs(metrics[0].height - metrics[1].height)).toBeLessThanOrEqual(1);
      expect(Math.abs(metrics[0].paintedHeight - metrics[1].paintedHeight)).toBeLessThanOrEqual(1);
      expect(metrics[1].paintedWidth).toBeLessThan(metrics[0].paintedWidth);
    }
  });

  test("desktop copy and actions share an inset axis alongside the artwork", async ({ page }) => {
    for (const width of [1024, 1440]) {
      for (const program of programs) {
        await page.setViewportSize({ width, height: 960 });
        await page.goto(program.path);
        await expect(page.locator(".program-media-heading")).toHaveText("Último episodio");
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(Array.from(document.querySelectorAll(".program-hero img"), (image) => (image as HTMLImageElement).decode()));
        });

        const geometry = await page.evaluate(() => {
          const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON();
          return {
            hero: rect(".program-hero"),
            kicker: rect(".program-hero-kicker"),
            title: rect(".program-hero h1"),
            summary: rect(".program-hero-summary"),
            schedule: rect(".program-schedule"),
            cta: rect(".program-hero-copy .btn.primary"),
            art: rect(".program-hero-identity"),
            logo: rect(".program-hero-logo"),
            latest: rect(".program-media-heading")
          };
        });
        for (const item of [geometry.title, geometry.summary, geometry.schedule, geometry.cta]) {
          expect(Math.abs(item.x - geometry.kicker.x), `${program.path} ${width}px inset copy axis`).toBeLessThanOrEqual(1);
          expect(item.right).toBeLessThanOrEqual(geometry.art.x);
        }
        expect(geometry.kicker.x).toBeGreaterThan(geometry.hero.x);
        expect(Math.abs(geometry.latest.x - geometry.hero.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(geometry.art.width - geometry.hero.width / 2)).toBeLessThanOrEqual(1);
        expect(geometry.logo.width / geometry.art.width).toBeCloseTo(program === programs[0] ? .39 : .35, 2);
        expect(geometry.logo.x).toBeGreaterThan(geometry.art.x);
      }
    }
  });

  for (const program of programs) {
    test(`${program.name} retains its accessible title, host identity, and responsive order`, async ({ page }) => {
      for (const viewport of [{ width: 375, height: 812 }, { width: 1024, height: 900 }, { width: 1440, height: 960 }]) {
        await page.setViewportSize(viewport);
        await page.goto(program.path);
        const hero = page.locator(".program-hero");
        const heading = hero.getByRole("heading", { level: 1, name: program.name });
        const artwork = hero.getByRole("img", { name: program.host, exact: true });
        const logo = artwork.locator(".program-hero-logo");
        const silhouette = hero.locator(".program-hero-cover");
        const host = hero.locator(".program-host-name");

        await expect(heading).toHaveCount(1);
        await expect(heading).toBeVisible();
        await expect(heading).toHaveText(program.name);
        await expect(artwork).toBeVisible();
        await expect(hero.getByRole("img")).toHaveCount(1);
        await expect(logo).toBeVisible();
        await expect(logo).toHaveAttribute("src", program.logo);
        await expect(logo).toHaveAttribute("alt", "");
        await expect(silhouette).toBeVisible();
        await expect(silhouette).toHaveAttribute("alt", "");
        await expect(host).toBeVisible();
        await expect(host).toHaveAttribute("alt", "");
        await expect(hero.locator(".program-schedule")).toHaveText(program.schedule);
        const latest = hero.getByRole("link", { name: "Ver último programa", exact: true });
        await expect(latest).toBeVisible();
        await expect(latest).toHaveAttribute("href", "#ultimo-programa");
        await expect(latest).toHaveCSS("transition-duration", "0s");
        const instagram = hero.getByRole("link", { name: "Instagram", exact: true });
        await expect(instagram).toBeVisible();
        await expect(instagram).toHaveAttribute("href", program.instagram);
        await expect(instagram).toHaveAttribute("target", "_blank");
        await expect(instagram).toHaveAttribute("rel", "noopener noreferrer");
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(Array.from(document.querySelectorAll(".program-hero img"), (image) => (image as HTMLImageElement).decode()));
        });
        expect(await page.locator("body").evaluate((body) => body.scrollWidth <= innerWidth)).toBe(true);
        const layout = await hero.evaluate((element) => {
          const rect = (selector: string) => element.querySelector(selector)!.getBoundingClientRect().toJSON();
          return {
            art: rect(".program-hero-identity"),
            logo: rect(".program-hero-logo"),
            silhouette: rect(".program-hero-cover"),
            host: rect(".program-host-name"),
            copy: rect(".program-hero-copy"),
            title: rect("h1"),
            fit: getComputedStyle(element.querySelector(".program-hero-cover")!).objectFit
          };
        });
        expect(layout.fit).toBe("contain");
        expect(layout.logo.x).toBeLessThan(layout.silhouette.x);
        expect(layout.host.bottom).toBeLessThan(layout.art.bottom);
        expect(layout.host.y).toBeGreaterThan(layout.silhouette.y);
        expect(layout.host.right).toBeLessThan(layout.art.right);
        if (viewport.width <= 900) {
          expect(layout.art.bottom).toBeLessThanOrEqual(layout.copy.y);
          expect(layout.host.bottom).toBeLessThan(layout.title.y);
        } else {
          expect(Math.abs(layout.art.x - layout.copy.right)).toBeLessThanOrEqual(1);
          expect(layout.title.right).toBeLessThan(layout.art.x);
        }
      }
    });
  }
});

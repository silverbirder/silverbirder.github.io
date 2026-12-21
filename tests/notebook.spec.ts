import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { PNG } from 'pngjs';
import { articleDescription } from '../src/lib/article-description.js';

test.use({
  baseURL: process.env.BLOG_TEST_URL ?? 'http://127.0.0.1:4350',
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 2,
  launchOptions: {
    executablePath: process.env.CHROME_PATH,
    args: ['--no-sandbox'],
  },
});

test('読書感想文の年月日が狭い画面でもヘッダーの下に残る', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/reading/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const day = page.locator('.reading section:has(article + article)').first();
  const article = day.locator('article').first();
  await expect(article.locator('small .external-link-favicon')).toHaveCount(1);
  await expect(article.locator('h3 .external-link-favicon')).toHaveCount(0);
  await day.evaluate((section) => {
    section.scrollIntoView({ behavior: 'instant' });
    window.scrollBy({ top: 80, behavior: 'instant' });
  });
  const header = await page.locator('header').first().boundingBox();
  const date = await day.locator('time').boundingBox();
  expect(date!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  expect(date!.y).toBeLessThan(header!.y + header!.height + 20);
});

const seasonalHeaderCases = [
  ['正月', '2026-01-01T00:00:00+09:00', '/seasonal-header-avatar.svg#new-year'],
  ['節分', '2026-02-03T00:00:00+09:00', '/seasonal-header-avatar.svg#setsubun'],
  ['春', '2026-03-25T00:00:00+09:00', '/seasonal-header-avatar.svg#spring'],
  ['梅雨', '2026-06-06T00:00:00+09:00', '/seasonal-header-avatar.svg#rain'],
  ['七夕', '2026-07-01T00:00:00+09:00', '/seasonal-header-avatar.svg#tanabata'],
  ['夏', '2026-07-20T00:00:00+09:00', '/seasonal-header-avatar.svg#summer'],
  ['お月見', '2026-09-25T00:00:00+09:00', '/seasonal-header-avatar.svg#moon'],
  ['ハロウィン', '2026-10-25T00:00:00+09:00', '/seasonal-header-avatar.svg#halloween'],
  ['秋', '2026-11-15T00:00:00+09:00', '/seasonal-header-avatar.svg#autumn'],
  ['クリスマス', '2026-12-25T23:59:59+09:00', '/seasonal-header-avatar.svg#christmas'],
  ['通常日', '2026-12-26T00:00:00+09:00', '/silverbirder-avatar.png'],
] as const;

for (const [label, date, source] of seasonalHeaderCases) {
  test(`ヘッダーに${label}の鳥を表示する`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(date));

    await page.goto('/blog/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('.site-logo img')).toHaveAttribute('src', source);
  });
}

const christmasAvatar = '/seasonal-header-avatar.svg#christmas';

for (const [label, route, selector] of [
  ['トップ', '/', '.home-window-avatar'],
  ['自己紹介', '/me/', '.me-avatar img'],
]) {
  test(`${label}にクリスマスの鳥を表示する`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00+09:00'));

    await page.goto(route, { waitUntil: 'domcontentloaded' });

    await expect(page.locator(selector)).toHaveAttribute('src', christmasAvatar);
  });
}

test('記事の応援を開くとクリスマスの鳥を表示する', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00+09:00'));
  await page.goto('/blog/contents/20261101/', { waitUntil: 'domcontentloaded' });

  await page.getByRole('button', { name: '応援', exact: true }).click();

  await expect(page.locator('.support-avatar img')).toHaveAttribute('src', christmasAvatar);
});

async function structuredDataFor(page: Page, type: string) {
  const scripts = await page.locator('head script[type="application/ld+json"]').allTextContents();
  return scripts.map((script) => JSON.parse(script)).find((schema) => schema['@type'] === type);
}

test('トップにサイト名と正規URLを持つWebSiteデータがある', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const schema = await structuredDataFor(page, 'WebSite');

  expect(schema).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ジブンノート',
    url: 'https://silverbirder.github.io/',
  });
});

test('トップのfaviconが96pxのPNGで取得できる', async ({ page, request }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const icon = page.locator('head link[rel="icon"]');

  const image = await request.get((await icon.getAttribute('href'))!);

  await expect(icon).toHaveAttribute('sizes', '96x96');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
  expect(PNG.sync.read(await image.body())).toMatchObject({ width: 96, height: 96 });
});

test('ブログ一覧は従来のタイトルと一覧表示を使う', async ({ page }) => {
  await page.goto('/blog/', { waitUntil: 'domcontentloaded' });

  await expect(page).toHaveTitle('ブログ | ジブンノート');
  await expect(page.getByText('ブログ記事一覧', { exact: true })).toHaveCount(0);
  await expect(page.getByText('テーマから読む', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-search-status]')).toHaveCount(1);
});

test('公開記事の見出しに使う拡張文字を一覧用フォントで表示する', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname));
  const subset = page.waitForResponse('**/fonts/rounded-x-mplus-1c-regular-archive.woff2');

  await page.goto('/blog/');

  await expect(page.getByRole('link', { name: 'Storybookの画面を画像で比較する' })).toBeVisible();
  expect((await subset).ok()).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  expect(requested).not.toContain('/fonts/rounded-x-mplus-1c-regular-extended.woff2');
});

for (const [name, route] of [
  ['自己紹介', '/me/'],
  ['ブログ記事', '/blog/contents/20261101/'],
]) {
  test(`${name}の拡張文字を軽量フォントで表示する`, async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).pathname));

    await page.goto(route);
    await page.waitForFunction(
      () => document.querySelector('link[href$="/fonts/site.css"][media="print"]') === null,
    );
    await page.evaluate(() => document.fonts.ready);

    expect(requested).toContainEqual(expect.stringMatching(/-site\.woff2$/u));
    expect(requested).not.toContainEqual(expect.stringMatching(/-extended\.woff2$/u));
  });
}

test('写真のキャプションを濁点や半濁点も含めて軽量フォントで表示する', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname));
  const subset = page.waitForResponse('**/fonts/yomogi-captions.woff2');
  await page.goto('/samples/notebook/', { waitUntil: 'domcontentloaded' });
  const caption = page.locator('.notebook-photo-caption').first();

  await caption.evaluate((element) => {
    element.textContent = element.textContent!.normalize('NFD');
  });

  expect((await subset).ok()).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  expect(requested).not.toContain('/fonts/yomogi-regular.woff2');
});

test('自己紹介に著者とSNSのProfilePageデータがある', async ({ page }) => {
  await page.goto('/me/', { waitUntil: 'domcontentloaded' });

  const schema = await structuredDataFor(page, 'ProfilePage');

  expect(schema).toMatchObject({
    '@type': 'ProfilePage',
    url: 'https://silverbirder.github.io/me/',
    mainEntity: {
      '@type': 'Person',
      name: 'silverbirder',
      sameAs: [
        'https://github.com/silverbirder',
        'https://bsky.app/profile/silverbirder.bsky.social',
        'https://x.com/silverbirder',
      ],
    },
  });
});

test('プロフィールのロゴ帯が1画像を共有して遅延読み込みする', async ({ page }) => {
  await page.goto('/me/', { waitUntil: 'domcontentloaded' });
  const profileIcon = page.getByRole('img', { name: 'React', exact: true });
  const ribbonIcons = page.locator('.tool-chip img');

  await expect(profileIcon).toHaveAttribute('src', /^\/profile-icons\/[a-f0-9]{64}\.webp$/);
  await expect
    .poll(() => profileIcon.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  expect(await ribbonIcons.count()).toBeGreaterThan(0);
  expect(
    await ribbonIcons.evaluateAll(
      (images) => new Set(images.map((image) => image.getAttribute('src'))).size,
    ),
  ).toBe(1);
  expect(
    await ribbonIcons.evaluateAll((images) =>
      images.every(
        (image) => image.hasAttribute('loading') && image.getAttribute('loading') === 'lazy',
      ),
    ),
  ).toBe(true);
});

test('記事のパンくずデータにブログ一覧と記事自身のURLがある', async ({ page }) => {
  await page.goto('/blog/contents/20261101/', { waitUntil: 'domcontentloaded' });

  const breadcrumbs = await structuredDataFor(page, 'BreadcrumbList');

  expect(breadcrumbs).toMatchObject({
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        name: 'ブログ',
        position: 1,
        item: 'https://silverbirder.github.io/blog/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        item: 'https://silverbirder.github.io/blog/contents/20261101/',
      },
    ],
  });
});

test('トップの琵琶湖の写真をサイトと同じオリジンから読み込む', async ({ page }) => {
  await page.goto('/');
  const photo = page.getByRole('img', { name: '琵琶湖が綺麗だ' });

  const loadedImage = await photo.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    return {
      origin: new URL(element.currentSrc).origin,
      loaded: element.naturalWidth > 0,
    };
  });

  expect(loadedImage).toEqual({ origin: new URL(page.url()).origin, loaded: true });
});

test('トップの窓枠が一本の線で徐々に描かれる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('https://**/*', (request) => request.abort());
  await page.goto('/');
  await page.addStyleTag({
    content: '.home-window-photo, .home-window-avatar { visibility: hidden; }',
  });
  const outline = page.locator('.home-window-outline');
  const line = outline.locator('path');

  async function paintedPixels(progress: number) {
    await line.evaluate(async (element, fraction) => {
      const [animation] = element.getAnimations();
      animation.pause();
      await animation.ready;
      animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * fraction;
    }, progress);
    const { data } = PNG.sync.read(await outline.screenshot());
    let pixels = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] < 175 && data[index + 1] < 205) pixels++;
    }
    return pixels;
  }

  const start = await paintedPixels(0);
  const middle = await paintedPixels(0.5);
  const finish = await paintedPixels(1);
  expect(finish).toBeGreaterThan(100);
  expect(start).toBeLessThan(finish * 0.05);
  expect(middle).toBeGreaterThan(finish * 0.3);
  expect(middle).toBeLessThan(finish * 0.65);
});

async function auditText(page: Page) {
  return page.evaluate(async () => {
    const body = document.querySelector<HTMLElement>('.notebook-body')!;
    const decoration = getComputedStyle(body, '::before');
    const url = decoration.maskImage.match(/url\(["']?(.*?)["']?\)/)![1];
    const source = await (await fetch(url)).text();
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const path = svg.querySelector('path')!;
    const svgHeight = svg.querySelector('svg')!.viewBox.baseVal.height;
    const step = Number.parseFloat(decoration.maskSize.split(' ')[1]);
    const origin =
      body.getBoundingClientRect().top +
      scrollY +
      Number.parseFloat(decoration.top) +
      Number.parseFloat(decoration.maskPosition.split(' ')[1]) +
      (path.getPointAtLength(0).y / svgHeight) * step;
    const halfStroke =
      ((Number.parseFloat(path.getAttribute('stroke-width')!) / svgHeight) * step) / 2;
    const ctx = document.createElement('canvas').getContext('2d')!;
    const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });
    const violations: {
      kind: string;
      text: string;
      tag: string;
      actual: number[];
      bounds: number[];
    }[] = [];
    let checked = 0;

    function inspect(node: Text) {
      const parent = node.parentElement!;
      // 写真とコードの文字は、それぞれの枠内で行間を決める。
      if (parent.closest('.notebook-photo-caption, .notebook-code-frame')) return;
      const style = getComputedStyle(parent);
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      for (const { segment, index } of segmenter.segment(node.data)) {
        if (!segment.trim()) continue;
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + segment.length);
        const rect = range.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        const top = rect.top + scrollY;
        const rowTop = origin + Math.round((top - origin) / step) * step;
        const rowBottom = rowTop + step;
        const detail = { text: segment, tag: parent.tagName, bounds: [rowTop, rowBottom] };
        if (Math.abs(top - rowTop) > 0.05 || Math.abs(rect.height - step) > 0.05) {
          violations.push({ ...detail, kind: 'selection box', actual: [top, top + rect.height] });
        }
        const metrics = ctx.measureText(segment);
        const baseline = top + metrics.fontBoundingBoxAscent;
        const inkTop = baseline - metrics.actualBoundingBoxAscent;
        const inkBottom = baseline + metrics.actualBoundingBoxDescent;
        if (inkTop < rowTop + halfStroke - 0.05 || inkBottom > rowBottom - halfStroke + 0.05) {
          violations.push({ ...detail, kind: 'glyph ink', actual: [inkTop, inkBottom] });
        }
        checked++;
      }
    }

    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) inspect(node as Text);
    return {
      origin,
      step,
      headerBottom:
        document.querySelector('.notebook-header')!.getBoundingClientRect().bottom + scrollY,
      firstElementTop: body.firstElementChild!.getBoundingClientRect().top + scrollY,
      checked,
      codeFrames: [...body.querySelectorAll('.notebook-code-frame')].map((frame) => {
        const bounds = frame.getBoundingClientRect();
        return [bounds.top + scrollY, bounds.bottom + scrollY];
      }),
      totalViolations: violations.length,
      violations: violations.slice(0, 30),
    };
  });
}

function greenBounds(before: Buffer, buffer: Buffer, color: number[]) {
  const original = PNG.sync.read(before);
  const png = PNG.sync.read(buffer);
  let first = png.height;
  let last = -1;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const offset = (y * png.width + x) * 4;
      const changed = color.some((_, i) => png.data[offset + i] !== original.data[offset + i]);
      if (changed && color.every((channel, i) => Math.abs(png.data[offset + i] - channel) <= 1)) {
        first = Math.min(first, y);
        last = Math.max(last, y);
        break;
      }
    }
  }
  return { first, last };
}

async function auditNativeSelection(
  page: Page,
  selector: string,
  info: TestInfo,
  grid: { origin: number; step: number },
) {
  const target = page.locator(selector).first();
  if (!(await target.count())) return;
  const area = await target.evaluate((element) => {
    element.scrollIntoView({ block: 'center' });
    element.closest('pre')?.scrollTo({ left: 0 });
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    do {
      node = walker.nextNode();
    } while (node && !node.textContent!.trim());
    if (!node) throw new Error('Selection target has no text');
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, Math.min(node.textContent!.length, 2));
    const rect = range.getBoundingClientRect();
    const body = document.querySelector('.notebook-body')!.getBoundingClientRect();
    const unit = Number.parseFloat(getComputedStyle(element).lineHeight);
    const codeFrame = element.closest('.notebook-code-frame')?.getBoundingClientRect();
    const ctx = document.createElement('canvas').getContext('2d')!;
    const backgrounds: string[] = [];
    for (let parent: Element | null = element; parent; parent = parent.parentElement) {
      backgrounds.unshift(getComputedStyle(parent).backgroundColor);
    }
    for (const background of ['white', ...backgrounds]) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 1, 1);
    }
    ctx.fillStyle = getComputedStyle(element, '::selection').backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      documentTop: rect.top + scrollY,
      codeBounds: codeFrame && { top: codeFrame.top + scrollY, bottom: codeFrame.bottom + scrollY },
      documentClipTop: Math.max(0, Math.floor(rect.y - unit)) + scrollY,
      dpr: devicePixelRatio,
      clip: {
        x: Math.floor(body.x),
        y: Math.max(0, Math.floor(rect.y - unit)),
        width: Math.floor(body.width),
        height: Math.ceil(unit * 3),
      },
      color: [...ctx.getImageData(0, 0, 1, 1).data],
    };
  });
  const before = await page.screenshot({ clip: area.clip });
  await page.mouse.move(area.x + 0.5, area.y + area.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width - 0.5, area.y + area.height / 2, { steps: 6 });
  await page.mouse.up();
  expect(await page.evaluate(() => getSelection()!.toString())).not.toBe('');
  const screenshot = await page.screenshot({ clip: area.clip });
  await info.attach(`selection-${selector}`, { body: screenshot, contentType: 'image/png' });
  const bounds = greenBounds(before, screenshot, area.color);
  expect(bounds.last, 'native selection color must be visible').toBeGreaterThanOrEqual(0);
  // Paint edges may be rounded to a device pixel; layout assertions above are stricter.
  const pixel = 1 / area.dpr;
  const selectionTop = area.documentClipTop + bounds.first / area.dpr;
  const selectionBottom = area.documentClipTop + (bounds.last + 1) / area.dpr;
  if (area.codeBounds) {
    expect(selectionTop).toBeGreaterThanOrEqual(area.codeBounds.top - pixel);
    expect(selectionBottom).toBeLessThanOrEqual(area.codeBounds.bottom + pixel);
  } else {
    const rowTop =
      grid.origin + Math.round((area.documentTop - grid.origin) / grid.step) * grid.step;
    expect(selectionTop).toBeGreaterThanOrEqual(rowTop - pixel);
    expect(selectionBottom).toBeLessThanOrEqual(rowTop + grid.step + pixel);
    expect(selectionBottom - selectionTop).toBeGreaterThanOrEqual(grid.step - pixel * 2);
  }
  await page.keyboard.press('ArrowRight');
}

async function openArticle(page: Page, route: string, root: number) {
  // 外部ウィジェットの読み込みに依存せず、記事と代替リンクを検査する。
  await page.route('https://**/*', (request) => request.abort());
  await page.goto(route);
  await expect(page.locator('.notebook-body')).toBeVisible();
  const deferredFont = page.locator('link[href$="/fonts/site.css"][media="print"]');
  await expect(deferredFont).toHaveCount(0);
  await page.evaluate(async (size) => {
    document.documentElement.style.fontSize = `${size}px`;
    const body = document.querySelector('.notebook-body')!;
    const fonts = new Set(
      [...body.querySelectorAll('*')].map((element) => {
        const style = getComputedStyle(element);
        return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      }),
    );
    await Promise.all([...fonts].map((font) => document.fonts.load(font, body.textContent!)));
    await document.fonts.ready;
  }, root);
}

function hasInk(png: PNG, x: number, y: number) {
  const offset = (y * png.width + x) * 4;
  return [0, 1, 2].some((channel) => png.data[offset + channel] < 247);
}

function paintedColumns(png: PNG, top: number, bottom: number) {
  const columns: { left: number; right: number; top: number; bottom: number }[] = [];
  let current: (typeof columns)[number] | undefined;
  for (let x = 0; x < png.width; x++) {
    const rows = [];
    for (let y = top; y <= bottom; y++) {
      if (hasInk(png, x, y)) rows.push(y);
    }
    if (rows.length) {
      current ??= { left: x, right: x, top: bottom, bottom: top };
      current.right = x;
      current.top = Math.min(current.top, rows[0]);
      current.bottom = Math.max(current.bottom, rows.at(-1)!);
    } else if (current) {
      columns.push(current);
      current = undefined;
    }
  }
  if (current) columns.push(current);
  return columns;
}

function horizontalRuleRows(png: PNG, top: number, bottom: number) {
  const rows = [];
  for (let y = top; y <= bottom; y++) {
    let painted = 0;
    for (let x = 0; x < png.width; x++) painted += Number(hasInk(png, x, y));
    if (painted > png.width * 0.9) rows.push(y);
  }
  return rows;
}

function ruleColor(png: PNG, rows: number[]) {
  const colors = rows.map((y) => {
    const offset = (y * png.width + Math.floor(png.width / 2)) * 4;
    return [...png.data.subarray(offset, offset + 3)];
  });
  return colors.reduce((darkest, color) =>
    color.reduce((sum, value) => sum + value, 0) < darkest.reduce((sum, value) => sum + value, 0)
      ? color
      : darkest,
  );
}

function auditAlternatingMarks(
  png: PNG,
  area: { dpr: number; step: number; leftOffset: number; width: number },
) {
  const line = horizontalRuleRows(png, 0, Math.ceil(area.dpr * 2));
  expect(line.length, '目印の上に横線が描画される').toBeGreaterThan(0);
  const marks = paintedColumns(png, line.at(-1)! + 1, png.height - 1);
  expect(marks, '目印は左から罫線一行分ごとに並ぶ').toHaveLength(
    Math.floor((area.width - area.leftOffset) / area.step),
  );
  const scale = (area.step / 26) * area.dpr;
  // Anti-aliasing can extend each edge by one device pixel, adding two to the painted size.
  const paintTolerance = 2;
  for (const [index, mark] of marks.entries()) {
    const dot = index % 2 === 0;
    const center = (mark.left + mark.right + 1) / 2;
    const expectedCenter = (area.leftOffset + area.step * (index + 1)) * area.dpr;
    expect(
      Math.abs(center - expectedCenter),
      '最初の目印と以降の間隔は罫線一行分',
    ).toBeLessThanOrEqual(area.dpr);
    expect(
      Math.abs(mark.right - mark.left + 1 - (dot ? 1.5 : 0.5) * scale),
      '点と棒の幅は文字拡大に追従する',
    ).toBeLessThanOrEqual(paintTolerance);
    expect(
      Math.abs(mark.bottom - mark.top + 1 - (dot ? 1.5 : 4) * scale),
      '小さい点と細長い棒が交互に並ぶ',
    ).toBeLessThanOrEqual(paintTolerance);
  }
  return { line, marks };
}

async function auditRulingMarks(page: Page, info: TestInfo) {
  const area = await page.evaluate(() => {
    const heading = document.querySelector('.notebook-heading')!;
    const headingBox = heading.getBoundingClientRect();
    const body = document.querySelector('.notebook-body')!;
    const bodyBox = body.getBoundingClientRect();
    const bottom = document.querySelector('.notebook-bottom')!;
    const step = Number.parseFloat(getComputedStyle(body).lineHeight);
    const tickHeight = Number.parseFloat(
      getComputedStyle(heading.parentElement!, '::after').height,
    );
    const lineWidth = Number.parseFloat(getComputedStyle(heading).borderBottomWidth);
    const x = Math.floor(bodyBox.left);
    const y = Math.floor(headingBox.bottom - lineWidth);
    const width = Math.floor(bodyBox.width);
    return {
      dpr: devicePixelRatio,
      step,
      width,
      leftOffset: bodyBox.left - x,
      bodyColor: getComputedStyle(body, '::before').backgroundColor,
      frameColor: getComputedStyle(heading).borderBottomColor,
      bottomColor: getComputedStyle(bottom).borderTopColor,
      headingClip: {
        x,
        y,
        width,
        height: Math.ceil(headingBox.bottom - y + tickHeight + 1),
      },
      bodyClip: {
        x,
        y: Math.floor(bodyBox.top + step - step / 4),
        width,
        height: Math.ceil(step / 2),
      },
    };
  });
  const screenshot = await page.screenshot({
    clip: area.headingClip,
    path: info.outputPath('ruling-marks.png'),
  });
  await info.attach('ruling-marks', { body: screenshot, contentType: 'image/png' });
  const png = PNG.sync.read(screenshot);
  const heading = auditAlternatingMarks(png, area);
  const rulingOnlyStyle = '.notebook-body > * { visibility: hidden; }';
  const bodyImage = await page.screenshot({
    clip: area.bodyClip,
    style: rulingOnlyStyle,
    path: info.outputPath('body-ruling.png'),
  });
  await info.attach('body-ruling', { body: bodyImage, contentType: 'image/png' });
  const bodyPng = PNG.sync.read(bodyImage);
  const line = horizontalRuleRows(bodyPng, 0, bodyPng.height - 1);
  expect(line.length, '本文の二本目の横罫線が描画される').toBeGreaterThan(0);
  expect(paintedColumns(bodyPng, 0, line[0] - 1), '本文罫線の上にドットがない').toHaveLength(0);
  expect(
    paintedColumns(bodyPng, line.at(-1)! + 1, bodyPng.height - 1),
    '本文罫線の下にドットがない',
  ).toHaveLength(0);
  expect(area.bodyColor, '本文罫線と上下の線は別の色').not.toBe(area.frameColor);
  expect(area.bottomColor, '上下の線は同じ色').toBe(area.frameColor);
  expect(ruleColor(bodyPng, line), '描画された本文罫線と上下の線も別の色').not.toEqual(
    ruleColor(png, heading.line),
  );
  const bottomTarget = page.locator('.notebook-bottom');
  await bottomTarget.scrollIntoViewIfNeeded();
  const bottomArea = await bottomTarget.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const lastBlock = element.previousElementSibling!.lastElementChild!;
    const contentGap = box.top - lastBlock.getBoundingClientRect().bottom;
    const x = Math.floor(box.left);
    const y = Math.floor(box.top);
    const width = Math.floor(box.width);
    return {
      width,
      contentGap,
      leftOffset: box.left - x,
      clip: { x, y, width, height: Math.ceil(box.bottom - y + 1) },
      edgeClip: { x, y: box.top - 4, width, height: 4 },
    };
  });
  expect(Math.abs(bottomArea.contentGap), '本文の最後に空行を入れない').toBeLessThan(0.05);
  const bottomImage = await page.screenshot({
    clip: bottomArea.clip,
    path: info.outputPath('bottom-marks.png'),
  });
  await info.attach('bottom-marks', { body: bottomImage, contentType: 'image/png' });
  const bottomPng = PNG.sync.read(bottomImage);
  const bottom = auditAlternatingMarks(bottomPng, { ...area, ...bottomArea });
  expect(ruleColor(bottomPng, bottom.line), '描画された上下の線は同じ色').toEqual(
    ruleColor(png, heading.line),
  );
  for (const [index, mark] of heading.marks.entries()) {
    const lower = bottom.marks[index];
    expect(Math.abs(mark.left + mark.right - lower.left - lower.right)).toBeLessThanOrEqual(2);
    expect(
      Math.abs(mark.bottom - mark.top - lower.bottom + lower.top),
      '上下の点と棒は同じ高さ',
    ).toBeLessThanOrEqual(2);
  }
  const edge = PNG.sync.read(
    await page.screenshot({ clip: bottomArea.edgeClip, style: rulingOnlyStyle }),
  );
  expect(paintedColumns(edge, 0, edge.height - 1), '下端の線の上に半円が残らない').toHaveLength(0);
}

async function auditMetadata(page: Page, info: TestInfo) {
  const rows = await page.locator('.notebook-entry').evaluateAll((entries) => {
    const heading = document.querySelector('.notebook-heading')!;
    const bodyFamily = getComputedStyle(document.querySelector('.notebook-body')!).fontFamily;
    return entries.map((entry, index) => {
      const style = getComputedStyle(entry);
      return {
        line:
          index === 0
            ? entry.getBoundingClientRect().bottom - Number.parseFloat(style.borderBottomWidth)
            : heading.getBoundingClientRect().top,
        color: index === 0 ? style.borderBottomColor : getComputedStyle(heading).borderTopColor,
        labelColor: getComputedStyle(entry.querySelector('.notebook-entry-label')!).color,
        bodyFamily,
        families: [...entry.querySelectorAll('.notebook-entry-text')].map(
          (text) => getComputedStyle(text).fontFamily,
        ),
        textEdges: [...entry.querySelectorAll('.notebook-entry-text')].map(
          (text) => text.getBoundingClientRect().bottom,
        ),
        dots: [...entry.querySelectorAll('.notebook-meta-dot')].map((dot) => ({
          bottom: dot.getBoundingClientRect().bottom,
          width: dot.getBoundingClientRect().width,
          height: dot.getBoundingClientRect().height,
          color: getComputedStyle(dot).backgroundColor,
          rounding: getComputedStyle(dot).borderRadius,
          hidden: dot.getAttribute('aria-hidden'),
        })),
      };
    });
  });
  expect(rows).toHaveLength(2);
  for (const [index, row] of rows.entries()) {
    expect(row.labelColor, 'NO・DATEの色は罫線と同じ').toBe(row.color);
    expect(new Set(row.families), '番号・日付は本文と同じフォント').toEqual(
      new Set([row.bodyFamily]),
    );
    expect(row.textEdges).toHaveLength(index === 0 ? 2 : 4);
    for (const bottom of row.textEdges) expect(Math.abs(bottom - row.line)).toBeLessThan(0.05);
    expect(row.dots).toHaveLength(index + 1);
    for (const dot of row.dots) {
      expect(Math.abs(dot.bottom - row.line)).toBeLessThan(0.05);
      expect(dot.width).toBeGreaterThan(0);
      expect(dot.width).toBeCloseTo(dot.height, 2);
      expect(dot.rounding).toBe('50%');
      expect(dot.color).toBe(row.color);
      expect(dot.hidden).toBe('true');
    }
  }
  await expect(page.locator('time .visually-hidden')).toHaveText('2026年11月1日');
  await expect(page.locator('time .notebook-meta-parts')).toHaveAttribute('aria-hidden', 'true');
  await page
    .locator('.notebook-header')
    .screenshot({ path: info.outputPath('metadata-heading.png') });
  const image = await page.locator('.notebook-meta').screenshot({
    path: info.outputPath('metadata.png'),
  });
  await info.attach('metadata', { body: image, contentType: 'image/png' });
}

const sizes = [
  { name: 'パソコン幅', width: 1280, root: 16 },
  { name: 'スマートフォン幅', width: 375, root: 16 },
  { name: '狭い画面幅', width: 320, root: 16 },
  { name: '文字を1.25倍に拡大', width: 1280, root: 20 },
  { name: '文字を2倍に拡大', width: 1280, root: 32 },
];

for (const size of sizes) {
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: 900 } });
    test('番号と日付の文字と正円のドットが下線に接して揃う', async ({ page }, info) => {
      await openArticle(page, '/blog/contents/20261101/', size.root);
      await auditMetadata(page, info);
    });
    test('本文罫線に丸がなく、別色の上下線に点と細い棒が交互に並ぶ', async ({ page }, info) => {
      await openArticle(page, '/samples/notebook/', size.root);
      await auditRulingMarks(page, info);
    });
    for (const { name, route } of [
      { name: '記事サンプル', route: '/samples/notebook/' },
      { name: '実際の記事', route: '/blog/contents/20261101/' },
    ]) {
      test(`${name}の文字と選択背景が罫線内に収まる`, async ({ page }, info) => {
        await openArticle(page, route, size.root);
        const report = await auditText(page);
        await info.attach('ruling-measurements', {
          body: JSON.stringify(report, null, 2),
          contentType: 'application/json',
        });
        expect(report.checked).toBeGreaterThan(0);
        expect(
          Math.abs(report.firstElementTop - report.headerBottom),
          '本文はヘッダー直後の一行目から始まる',
        ).toBeLessThan(0.05);
        expect(report.violations).toEqual([]);
        for (const edges of report.codeFrames) {
          for (const edge of edges) {
            const snapped =
              report.origin + Math.round((edge - report.origin) / report.step) * report.step;
            expect(Math.abs(edge - snapped), 'コード枠の上下が罫線に揃う').toBeLessThan(0.05);
          }
        }
        await auditNativeSelection(page, '.notebook-body > p', info, report);
        await auditNativeSelection(page, '.notebook-body h2', info, report);
        await auditNativeSelection(page, 'pre code', info, report);
        await auditNativeSelection(page, 'th', info, report);
      });
    }
  });
}

test('スマートフォン幅で遅れて読み込まれた本文フォントが罫線をずらさない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://**/*', (route) => route.abort());

  const font = '**/fonts/rounded-x-mplus-1c-regular-core.woff2';
  const requested = page.waitForRequest(font);
  let releaseFont!: () => void;
  const released = new Promise<void>((resolve) => {
    releaseFont = resolve;
  });
  await page.route(font, async (route) => {
    await released;
    await route.continue();
  });
  await page.goto('/samples/notebook/', { waitUntil: 'domcontentloaded' });
  const paragraph = page.locator('.notebook-body > p').filter({ hasText: /^次の段落です。/ });

  try {
    await requested;
    await expect(paragraph).toBeVisible();
    expect(await paragraph.evaluate(() => document.fonts.status)).toBe('loading');
    const wraps = await paragraph.evaluate(
      (element) => element.scrollHeight > Number.parseFloat(getComputedStyle(element).lineHeight),
    );
    expect(wraps).toBe(true);
  } finally {
    releaseFont();
  }

  await page.evaluate(() => document.fonts.ready);
  const report = await auditText(page);
  expect(report.checked).toBeGreaterThan(0);
  expect(report.violations).toEqual([]);

  // フォント切り替え時の再レイアウトで段落の行間が伸びる原因を再導入しない。
  await expect(paragraph).toHaveCSS('text-box-trim', 'none');
});

test('見出しが大きすぎると文字と選択範囲のはみ出しを検出する', async ({ page }) => {
  await openArticle(page, '/samples/notebook/', 16);
  await page.addStyleTag({ content: '.notebook .notebook-body h2 { font-size: 3rem; }' });
  await page.evaluate(() => document.fonts.ready);
  const report = await auditText(page);
  expect(report.violations.some(({ kind }) => kind === 'glyph ink')).toBe(true);
  expect(report.violations.some(({ kind }) => kind === 'selection box')).toBe(true);
});

test('記事に説明・canonical・構造化データ・OGP画像を出す', async ({ page }) => {
  await page.goto('/blog/contents/20261101/');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    '本文・罫線の表示と「ノート」の文字を確認します。',
  );
  const canonical = 'https://silverbirder.github.io/blog/contents/20261101/';
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  const shareImage = new URL('opengraph-image.png', canonical);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    shareImage.href,
  );
  const imageResponse = await page.request.get(shareImage.pathname);
  expect(imageResponse.ok()).toBe(true);
  expect(imageResponse.headers()['content-type']).toContain('image/png');
  const structuredData = await structuredDataFor(page, 'BlogPosting');
  expect(structuredData).toMatchObject({
    '@type': 'BlogPosting',
    url: canonical,
  });
  await page.goto('/samples/notebook/');
  await expect(page.locator('meta[name="description"]')).toHaveCount(0);
});

test('画像を挟んだ本文でも途中で切れた自動要約を補う', () => {
  const intro =
    '個人ブログを見つけて、読んで、シェアするための小さなアプリを公開しました！🎉 この記事では、アプリを作ったきっかけと毎日使って気づいたことを紹介します。';
  const body = `<p>${intro}</p><p><img alt="アプリのロゴ"></p><h2>使い方</h2><p>今日からは、お気に入りの個人ブログを一か所に集めて、自分の好きな時間に読めます。</p>`;
  const saved = `${intro} 使い方 今日からは、お気に入りの個人ブログを一か所に集めて、自分の好きな時間に読め`;

  const description = articleDescription(saved, body);

  expect(description).toBe(
    `${intro} 今日からは、お気に入りの個人ブログを一か所に集めて、自分の好きな時間に読めます。`,
  );
});

test('本文と異なる保存済みの説明文はそのまま使う', () => {
  const saved =
    '公開したアプリの概要、対象とする読者、利用の始め方、読む記事の選び方、登録するサイトの探し方、登録した記事をあとから見直す機能、外出先での使い方、今後追加を考えている機能、公開時に作った仕組み、毎日の運用と利用者からの感想、改善の予定についての記録';
  const body = '<p>個人ブログを読むためのアプリを公開しました。</p>';

  const description = articleDescription(saved, body);

  expect(description).toBe(saved);
});

test('生成した説明文を文末で終える', () => {
  const body =
    '<p>近所の園に見学に行きました。（笑）写真の園は外から見ただけです。</p><p>必要な手続きは区の案内（？）で確認しました。</p><p>１． 書類の確認 ２． 提出</p>';

  const description = articleDescription(undefined, body);

  expect(description).toBe(
    '近所の園に見学に行きました。（笑）写真の園は外から見ただけです。 必要な手続きは区の案内（？）で確認しました。',
  );
});

test('長い一文が先頭にあるときは160文字以内に収まる次の文を使う', () => {
  const longSentence = `${'あ'.repeat(160)}。`;
  const nextSentence = '記事で紹介した手順は自宅でも試せます。';
  const body = `<p>${longSentence} ${nextSentence}</p>`;

  const description = articleDescription(undefined, body);

  expect(description).toBe(nextSentence);
});

test('160文字の一文を説明文に使う', () => {
  const sentence = `${'あ'.repeat(158)}🌱。`;
  const body = `<p>${sentence} 次の文です。</p>`;

  const description = articleDescription(undefined, body);

  expect(description).toBe(sentence);
});

test('収まる文がないときは説明文を省く', () => {
  const body = `<p>${'あ'.repeat(160)}。</p>`;

  const description = articleDescription(undefined, body);

  expect(description).toBeUndefined();
});

test('途中で切れた自動要約から文末まで読める説明文を作る', async ({ page }) => {
  const description =
    '検索対象外の記事もURLから読むことができます。 この例ではURLを省いて、文章の終わりまで説明します。';
  await page.route('https://**/*', (request) => request.abort());

  await page.goto('/blog/contents/sitemap-noindex/');

  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    description,
  );
  const structuredData = await structuredDataFor(page, 'BlogPosting');
  expect(structuredData).toMatchObject({ description });
});

test('保存した説明文のリンクは表示名だけを残す', async ({ page }) => {
  const description = '最初に公式ガイドを確認します。';

  await page.goto('/blog/contents/snippet-markdown/');

  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    description,
  );
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
    'content',
    description,
  );
});

test('実際の更新日時を記事の表示・メタデータ・サイトマップに出す', async ({ page }) => {
  const modifiedAt = '2026-11-04T16:00:00.000Z';
  const canonical = 'https://silverbirder.github.io/blog/contents/snippet-markdown/';

  await page.goto('/blog/contents/snippet-markdown/');

  await expect(page.locator(`time[datetime="${modifiedAt}"]`)).toHaveText('2026年11月5日');
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute(
    'content',
    modifiedAt,
  );
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const schema = scripts
    .map((text) => JSON.parse(text))
    .find((data) => data['@type'] === 'BlogPosting');
  expect(schema).toMatchObject({ dateModified: modifiedAt });
  const sitemap = await page.request.get('/sitemap.xml');
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${canonical}</loc><lastmod>${modifiedAt}</lastmod>`);
  expect(xml).toContain('<loc>https://silverbirder.github.io/blog/contents/20261101/</loc></url>');
});

test('サイトマップには検索対象の記事だけを掲載する', async ({ page }) => {
  const sitemap = await page.request.get('/sitemap.xml');
  const xml = await sitemap.text();

  expect(sitemap.status()).toBe(200);
  expect(xml).toContain('<loc>https://silverbirder.github.io/blog/contents/20261101/</loc>');
  expect(xml).not.toContain(
    '<loc>https://silverbirder.github.io/blog/contents/sitemap-noindex/</loc>',
  );
});

test('サイトマップには検索対象のタグだけを掲載する', async ({ page }) => {
  const response = await page.request.get('/sitemap.xml');
  const xml = await response.text();
  const site = 'https://silverbirder.github.io';

  expect(xml).toContain(`<loc>${new URL('/blog/tags/フロントエンド/', site).href}</loc>`);
  expect(xml).toContain(`<loc>${new URL('/blog/tags/テスト/', site).href}</loc>`);
  expect(xml).not.toContain(`<loc>${site}/blog/tags/~4a617661536372697074/</loc>`);
});

for (const tag of ['フロントエンド', 'テスト']) {
  test(`「${tag}」のタグ検索では紹介文やおすすめを挟まず記事一覧を表示する`, async ({ page }) => {
    const canonical = new URL(`https://silverbirder.github.io/blog/tags/${tag}/`);

    await page.goto(canonical.pathname);

    await expect(page).toHaveTitle(`${tag}の記事 | ジブンノート`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical.href);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      new RegExp(`「${tag}」`),
    );
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('.blog-archive > :first-child')).toHaveClass('archive-actions');
    await expect(page.getByText('おすすめの記事')).toHaveCount(0);
    await expect(page.locator('.archive-entries a[href="/blog/contents/20251203/"]')).toBeVisible();
  });
}

test('英字タグの絞り込みは固有のURLでnoindexを返す', async ({ page }) => {
  const canonical = new URL('https://silverbirder.github.io/blog/tags/~4a617661536372697074/');

  const response = await page.goto(canonical.pathname);

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('JavaScriptの記事 | ジブンノート');
  await expect(page.locator('.blog-archive > :first-child')).toHaveClass('archive-actions');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical.href);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /「JavaScript」/,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('meta[name="googlebot"]')).toHaveAttribute(
    'content',
    /^noindex,follow,/,
  );
});

test('検索対象外の記事をnoindex付きで公開する', async ({ page }) => {
  await page.route('https://**/*', (request) => request.abort());

  const article = await page.goto('/blog/contents/sitemap-noindex/');

  expect(article?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('記事末尾のタグから該当する記事一覧を開ける', async ({ page }) => {
  await page.goto('/blog/contents/20261101/');
  const tags = page.getByRole('list', { name: 'タグ' });
  await expect(tags.getByRole('listitem')).toHaveText(['こども', '日記']);
  await expect(page.locator('.notebook-body').getByRole('list', { name: 'タグ' })).toHaveCount(0);
  const title = await page.locator('article h1').innerText();
  await tags.getByRole('link', { name: 'こども' }).click();
  await expect(page.locator('.archive-entry-link').getByText(title, { exact: true })).toBeVisible();
  await page.goto('/samples/notebook/');
  await expect(tags).toHaveCount(0);
});

test('ブログ一覧の検索欄のフォーカスリングがサイドバー内に収まる', async ({ page }) => {
  await page.goto('/blog/');
  const sidebar = page.getByRole('complementary', { name: '記事を探す' });
  const searchBox = sidebar.getByRole('searchbox', { name: 'タイトル・本文を検索' });

  await searchBox.focus();

  const ring = await searchBox.evaluate((input) => {
    const sidebarBounds = input.closest('.archive-sidebar')!.getBoundingClientRect();
    const inputBounds = input.getBoundingClientRect();
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(input);
    const width = Number.parseFloat(outlineWidth);
    const reach = width + Number.parseFloat(outlineOffset);

    return {
      style: outlineStyle,
      width,
      left: inputBounds.left - reach - sidebarBounds.left,
      right: sidebarBounds.right - (inputBounds.right + reach),
    };
  });
  expect(ring.style).not.toBe('none');
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.left).toBeGreaterThanOrEqual(0);
  expect(ring.right).toBeGreaterThanOrEqual(0);
});

test('縦長の画面ではブログ一覧のタグが上半分から始まる', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1920 });

  await page.goto('/blog/');

  const sidebar = page.getByRole('complementary', { name: '記事を探す' });
  const firstTag = sidebar.getByRole('list', { name: 'タグ' }).getByRole('link').first();
  await expect(firstTag).toBeInViewport();
  const relativeTop = await firstTag.evaluate(
    (tag) => tag.getBoundingClientRect().top / innerHeight,
  );
  expect(relativeTop).toBeLessThan(0.5);
});

test('モバイルでブログ一覧から記事を検索する', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog/');

  await page.getByRole('button', { name: '記事を検索', exact: true }).click();
  const search = page.getByRole('dialog', { name: '記事を検索' });
  await expect(search.getByRole('searchbox')).toBeFocused();
  await page.keyboard.insertText('ノート表示の確認');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('link', { name: '11 / 01 ノート表示の確認' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('検索結果は1件です。');
});

test.describe('記事のいいね', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('保存中の2回目のタップもすぐに反映する', async ({ page }) => {
    const article = '/blog/contents/20261101/';
    await page.route('**' + article, async (route) => {
      const response = await route.fetch();
      const origin = new URL(route.request().url()).origin;
      const body = (await response.text())
        .replace(/ data-like-origin="[^"]*"/u, '')
        .replace(/ data-endpoint="[^"]*"/u, ` data-endpoint="${origin}/api/likes"`);
      await route.fulfill({ response, body });
    });

    let releaseFirstSave!: () => void;
    const firstSave = new Promise<void>((resolve) => {
      releaseFirstSave = resolve;
    });
    let posts = 0;
    await page.route('**/api/likes*', async (route) => {
      const write = route.request().method() === 'POST';
      const liked = write && ++posts === 1;
      if (liked) await firstSave;
      await route.fulfill({ json: { liked, count: Number(liked) } });
    });

    const like = page.getByRole('button', { name: /^いいね、/u });
    const badge = like.locator('.glass-count');
    try {
      await page.goto(article);
      await expect(like).toHaveAccessibleName('いいね、0件');
      await expect(badge).toBeHidden();

      await like.tap();
      await expect(like).toHaveAccessibleName('いいね、1件');
      await expect(badge).toBeVisible();
      await expect(badge).toHaveText('1');
      await expect.poll(() => posts).toBe(1);

      await like.tap();
      await expect(like).toHaveAccessibleName('いいね、0件');
      await expect(badge).toBeHidden();
      await expect(like).toHaveAttribute('aria-pressed', 'false');
      expect(posts).toBe(1);

      releaseFirstSave();
      await expect.poll(() => posts).toBe(2);
      await expect(like).not.toHaveAttribute('aria-busy', 'true');
      await expect(like).toHaveAccessibleName('いいね、0件');
      await expect(badge).toBeHidden();
      await expect(like).toHaveAttribute('aria-pressed', 'false');
    } finally {
      releaseFirstSave();
    }
  });
});

test('既存のコメントを表示し、同じブラウザからの投稿だけ削除できる', async ({ page }) => {
  const article = '/blog/contents/20261101/';
  const legacyId = 'legacy-comment-owner';
  await page.addInitScript((id) => localStorage.setItem('comments:anon-id', id), legacyId);
  await page.route('**' + article, async (route) => {
    const response = await route.fetch();
    const origin = new URL(route.request().url()).origin;
    const body = (await response.text()).replace(/<section data-article-comments[^>]*>/u, (tag) =>
      tag
        .replace(/ data-site-origin="[^"]*"/u, '')
        .replace(/ data-endpoint="[^"]*"/u, ` data-endpoint="${origin}/api/comments"`),
    );
    await route.fulfill({ response, body });
  });

  const createdAt = '2026-11-01T16:00:00.000Z';
  const oldComment = { id: 1, body: '<b>本文として表示</b>', createdAt, mine: false };
  const ownComment = { id: 2, body: '元ブログで投稿したコメント', createdAt, mine: true };
  let posts = 0;
  const deletes: number[] = [];
  await page.route('**/api/comments*', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      const search = new URL(request.url()).searchParams;
      expect(search.get('slug')).toBe('20261101');
      expect(search.get('anonId')).toBe(legacyId);
      await route.fulfill({ json: { comments: [oldComment, ownComment] } });
    } else if (request.method() === 'POST') {
      const data = request.postDataJSON() as { slug: string; anonId: string; body: string };
      expect(data).toEqual({ slug: '20261101', anonId: legacyId, body: '新しいコメント' });
      posts += 1;
      if (posts === 1) {
        await route.fulfill({ status: 500, json: {} });
        return;
      }
      await route.fulfill({ json: { comment: { id: 3, body: data.body, createdAt, mine: true } } });
    } else {
      expect(request.method()).toBe('DELETE');
      const data = request.postDataJSON() as { anonId: string; commentId: number };
      expect(data.anonId).toBe(legacyId);
      deletes.push(data.commentId);
      await route.fulfill({ json: { ok: true } });
    }
  });

  await page.goto(article);
  const region = page.getByRole('region', { name: 'コメント' });
  const rows = region.getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('2026/11/02');
  await expect(rows.first()).toContainText(oldComment.body);
  await expect(rows.first().locator('b')).toHaveCount(0);
  await expect(rows.first().getByRole('button', { name: '削除' })).toHaveCount(0);
  await expect(rows.last().getByRole('button', { name: '削除' })).toBeVisible();

  const input = region.getByRole('textbox', { name: 'ひとこと' });
  const send = region.getByRole('button', { name: '投稿する' });
  await expect(input).toHaveAttribute('placeholder', '短い感想でもお気軽にどうぞ！');
  await expect(input).toHaveAttribute('maxlength', '255');
  await expect(send).toBeDisabled();
  await input.fill('あ'.repeat(256));
  await expect(region.getByRole('progressbar')).toHaveText('255 / 255');
  await input.fill('新しいコメント');
  await send.click();
  await expect(region.getByText('コメントを投稿できませんでした。')).toBeVisible();
  await expect(input).toHaveValue('新しいコメント');
  await send.click();
  await expect(rows).toHaveCount(3);
  await expect(region.getByRole('progressbar')).toHaveText('0 / 255');
  await rows.last().getByRole('button', { name: '削除' }).click();
  await expect(rows).toHaveCount(2);
  expect(deletes).toEqual([3]);
});

const oldArchiveMonths = [
  '2024-09',
  '2024-03',
  '2023-11',
  '2022-10',
  '2022-07',
  '2022-03',
  '2021-11',
  '2020-11',
  '2020-05',
  '2019-12',
  '2019-06',
  '2019-05',
  '2019-04',
];

for (const [index, month] of oldArchiveMonths.entries()) {
  test(`旧記事一覧の${index + 1}ページ目から${month}の記事を開ける`, async ({ request }) => {
    const response = await request.get(`/blog/pages/${index + 1}/`);

    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain(
      `http-equiv="refresh" content="0;url=/blog/#month-${month}"`,
    );
  });
}

test('旧ポートフォリオから自己紹介を開ける', async ({ page }) => {
  await page.route('https://**/*', (request) => request.abort());

  await page.goto('/portfolio/');

  await expect(page).toHaveURL('/me/');
});

test('旧職歴ページから自己紹介の職歴を開ける', async ({ page }) => {
  await page.route('https://**/*', (request) => request.abort());

  await page.goto('/resume/');

  await expect(page).toHaveURL('/me/#career');
  await expect(page.locator('#career')).toBeVisible();
});

test('被リンクがある旧英語記事から同じ英語記事の保存先を開ける', async ({ request }) => {
  const slug = 'intro_to_LLVM-JIT_compilation_of_javascript_with_LLVM_Rust_inkwell';
  const archive =
    'https://github.com/silverbirder/silverbirder.github.io/blob/8e30c96d4e23c20c7296565301a103373fdefea4';
  const destination = `${archive}/apps/docs/src/routes/en-US/blog/contents/${slug}/index.mdx`;

  const response = await request.get(`/en-US/blog/contents/${slug}/`);

  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain(`http-equiv="refresh" content="0;url=${destination}"`);
});

test('旧RSSから同じ記事を購読できる', async ({ request }) => {
  const current = await request.get('/rss.xml');

  const legacy = await request.get('/feed.xml');

  expect(legacy.ok()).toBe(true);
  const feed = await legacy.text();
  expect(feed).toBe(await current.text());
  expect(feed).toContain('<atom:link href="https://silverbirder.github.io/rss.xml" rel="self"');
});

test('旧favicon URLで3サイズのICOを取得できる', async ({ request }) => {
  const response = await request.get('/favicon.ico');

  expect(response.ok()).toBe(true);
  const icon = await response.body();
  expect([...icon.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
  expect([icon[6], icon[22], icon[38]]).toEqual([32, 48, 96]);
});

test('サイトマップには移動用の旧URLを追加しない', async ({ request }) => {
  const response = await request.get('/sitemap.xml');

  const sitemap = await response.text();
  expect(sitemap).not.toMatch(
    /<loc>[^<]*(?:\/blog\/pages\/|\/portfolio\/|\/resume\/|\/en-US\/|\/feed\.xml)/,
  );
});

test.describe('記事の初期表示', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 760 } });

  test('スマホでは読み込みの最初から3つの操作が並ぶ', async ({ page }) => {
    const actions = page.locator('.article-actions');

    await page.goto('/blog/contents/20261101/');

    await expect(actions.getByRole('button')).toHaveText(['いいね', 'シェア', '応援']);
    const buttons = await actions.getByRole('button').all();
    await Promise.all(buttons.map((button) => expect(button).toBeVisible()));
  });
});

test('スマホでは3つの丸ボタンの真上に白い吹き出しを表示する', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.route('https://**/*', (request) => request.abort());
  await page.goto('/blog/contents/20261101/');
  await expect(page.getByRole('button', { name: 'シェア', exact: true })).toBeVisible();
  const buttons = page.locator('.article-actions .glass-button');

  const appearance = await buttons.evaluateAll((elements) =>
    elements.map((button) => {
      const message = button.nextElementSibling?.querySelector('.article-action-hint');
      if (!message) return null;
      const buttonRect = button.getBoundingClientRect();
      const messageRect = message.getBoundingClientRect();
      const tail = getComputedStyle(message, '::after');
      return {
        centered:
          Math.abs(
            buttonRect.left + buttonRect.width / 2 - (messageRect.left + messageRect.width / 2),
          ) < 0.5,
        round: getComputedStyle(button).borderRadius === '50%',
        glassOpacity: getComputedStyle(button).getPropertyValue('--glass-surface-opacity').trim(),
        background: getComputedStyle(message).backgroundColor,
        outlinedTail: tail.borderRightStyle === 'solid' && tail.borderBottomStyle === 'solid',
      };
    }),
  );

  expect(appearance).toEqual(
    Array.from({ length: 3 }, () => ({
      centered: true,
      round: true,
      glassOpacity: '70%',
      background: 'rgb(255, 255, 255)',
      outlinedTail: true,
    })),
  );
});

test('スマホとPCではいいね済みの親指を青く塗りつぶす', async ({ page }) => {
  const article = '/blog/contents/20261101/';
  await page.setViewportSize({ width: 390, height: 760 });
  await page.route('https://**/*', (request) => request.abort());
  await page.route('**' + article, async (route) => {
    const response = await route.fetch();
    const origin = new URL(route.request().url()).origin;
    const body = (await response.text())
      .replace(/ data-like-origin="[^"]*"/u, '')
      .replace(/ data-endpoint="[^"]*"/u, ` data-endpoint="${origin}/api/likes"`);
    await route.fulfill({ response, body });
  });
  await page.route('**/api/likes*', (route) => route.fulfill({ json: { count: 2, liked: true } }));

  await page.goto(article);

  const like = page.getByRole('button', { name: 'いいね、2件', exact: true });
  await expect(like.locator('.glass-thumb')).toHaveCSS('fill', 'rgb(36, 91, 136)');
  await page.setViewportSize({ width: 1280, height: 820 });
  await expect(like.locator('.glass-thumb')).toHaveCSS('fill', 'rgb(36, 91, 136)');
});

test.describe('記事の応援', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('https://**/*', (request) => request.abort());
    await page.goto('/blog/contents/20261101/');
    await page.getByRole('button', { name: '応援', exact: true }).click();
  });

  test('お礼と応援の案内を一つの吹き出しに表示する', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'ブログを応援する' });
    const greeting = dialog.locator('.support-greeting p');

    await expect(greeting).toHaveText(
      /^記事を読んでいただき、ありがとうございます！\s*ギフトカードで応援していただけると、次の記事を書く励みになります\.\.\.。\s*よろしくお願いしますッ！$/u,
    );
    await expect(greeting.locator('br')).toHaveCount(2);
  });

  test('宛先をコピーするとチェックマークを表示する', async ({ context, page }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const dialog = page.getByRole('dialog', { name: 'ブログを応援する' });
    const copy = dialog.getByRole('button', { name: 'メールアドレスをコピー' });

    await copy.click();

    await expect
      .poll(async () => ({
        address: await page.evaluate(() => navigator.clipboard.readText()),
        checked: await copy.locator('.support-copy-check').isVisible(),
      }))
      .toEqual({ address: 't43951147@gmail.com', checked: true });
  });

  test('ギフトカードを贈れる金額を案内する', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'ブログを応援する' });

    await expect(dialog.getByText('※ 150円から（1円単位）', { exact: true })).toBeVisible();
  });

  test('宛先の案内からAmazonのギフトカード商品を開ける', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'ブログを応援する' });
    const gift = dialog.getByRole('region', { name: 'ギフトカードの宛先' });

    await expect(gift.getByRole('link', { name: 'Amazonでギフトカードを贈る' })).toHaveAttribute(
      'href',
      'https://www.amazon.co.jp/dp/B06X982RQ9',
    );
  });
});

// Renders every raster copy of the icon from apps/client/public/icon.svg.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// `require` finds a globally installed Playwright through NODE_PATH; `import` does not.
const { chromium } = createRequire(import.meta.url)('playwright');

const SVG = 'apps/client/public/icon.svg';
const PNG = 'apps/client/public/icon.png';
const EMAIL_LOGO = 'libs/auth/src/email/logo.ts';

const main = async () => {
  const svg = readFileSync(SVG, 'utf8');
  const browser = await chromium.launch();
  const render = async (size) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${svg}`);
    return page.screenshot({ omitBackground: true });
  };

  writeFileSync(PNG, await render(256));

  const base64 = (await render(120)).toString('base64');
  const source = readFileSync(EMAIL_LOGO, 'utf8');
  const image = /'iVBORw0KGgo[A-Za-z0-9+/=]+'/;
  if (!image.test(source)) throw new Error(`No PNG found in ${EMAIL_LOGO}`);
  writeFileSync(EMAIL_LOGO, source.replace(image, `'${base64}'`));

  await browser.close();
};

await main();

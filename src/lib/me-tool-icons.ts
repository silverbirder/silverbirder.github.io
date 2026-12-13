import { createHash } from 'node:crypto';
import tools from './me-tools.json';

export const meToolIconSize = 96;
export const meRibbonTileSize = 64;
export const meRibbonColumns = 14;
export const meRibbonQuality = 76;

const meToolIcons = tools.map(({ name, icon }) => {
  const bytes = Buffer.from(icon.slice(icon.indexOf(',') + 1), 'base64');
  const hash = createHash('sha256')
    .update(`webp-lossless-${meToolIconSize}`)
    .update(bytes)
    .digest('hex');
  return { name, hash, bytes };
});

const featuredNames = [
  'React',
  'Web Components',
  'TypeScript',
  'Cucumber',
  'Playwright',
  'Storybook',
  'Testcontainers',
  'SonarQube',
  'Sentry',
  'GitHub Actions',
  'Node.js',
  'Python',
  'Ruby',
  'GraphQL',
  'OpenAPI',
  'MySQL',
  'Docker',
  'Kubernetes',
  'Jenkins',
  'Google Cloud',
  'Terraform',
  'BigQuery',
  'Digdag',
  'Ansible',
];

export const meFeaturedIcons = featuredNames
  .map((name) => meToolIcons.find((tool) => tool.name === name))
  .filter((tool) => tool !== undefined);
const featuredHashes = new Set(meFeaturedIcons.map(({ hash }) => hash));
export const meRibbonIcons = meToolIcons.filter(({ hash }) => !featuredHashes.has(hash));
export const meRibbonRows = Math.ceil(meRibbonIcons.length / meRibbonColumns);
export const meRibbonHash = createHash('sha256')
  .update(`webp-ribbon-${meRibbonColumns}-${meRibbonTileSize}-${meRibbonQuality}`)
  .update(meRibbonIcons.map(({ hash }) => hash).join(''))
  .digest('hex');

export function meRibbonIconPosition(index: number) {
  return { column: index % meRibbonColumns, row: Math.floor(index / meRibbonColumns) };
}

export function meToolIconHref(hash: string) {
  return `${import.meta.env.BASE_URL}profile-icons/${hash}.webp`;
}

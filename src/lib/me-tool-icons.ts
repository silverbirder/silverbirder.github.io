import { createHash } from 'node:crypto';
import tools from './me-tools.json';

export const meToolIconSize = 96;

export const meToolIcons = tools.map(({ name, icon }) => {
  const bytes = Buffer.from(icon.slice(icon.indexOf(',') + 1), 'base64');
  const hash = createHash('sha256').update(`webp-${meToolIconSize}`).update(bytes).digest('hex');
  return { name, hash, bytes };
});

export function meToolIconHref(hash: string) {
  return `${import.meta.env.BASE_URL}profile-icons/${hash}.webp`;
}

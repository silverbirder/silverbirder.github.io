const isoTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;

export function articleModifiedAt(publishedAt: string, modifiedAt?: string) {
  if (!modifiedAt || !isoTimestamp.test(modifiedAt)) return undefined;
  const day = new Date(modifiedAt.slice(0, 10));
  if (day.getUTCDate() !== Number(modifiedAt.slice(8, 10))) return undefined;
  const time = Date.parse(modifiedAt);
  const publication = Date.parse(publishedAt);
  if (!Number.isFinite(time) || !Number.isFinite(publication) || time < publication)
    return undefined;
  return new Date(time).toISOString();
}

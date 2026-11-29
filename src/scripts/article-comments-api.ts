export interface ArticleComment {
  id: number;
  body: string;
  createdAt: string;
  mine: boolean;
}

const storageKey = 'comments:anon-id';

export function commentIdentity(create = false) {
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing || !create) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(storageKey, id);
    return id;
  } catch {
    return null;
  }
}

function isComment(item: unknown): item is ArticleComment {
  if (!item || typeof item !== 'object') return false;
  const { id, body, createdAt, mine } = item as Partial<ArticleComment>;
  return (
    Number.isSafeInteger(id) &&
    typeof body === 'string' &&
    typeof createdAt === 'string' &&
    Number.isFinite(Date.parse(createdAt)) &&
    typeof mine === 'boolean'
  );
}

async function requireSuccess(response: Response) {
  if (!response.ok) throw new Error('Comment request failed');
  return response;
}

export async function readComments(endpoint: string, slug: string) {
  const url = new URL(endpoint);
  url.searchParams.set('slug', slug);
  const anonId = commentIdentity();
  if (anonId) url.searchParams.set('anonId', anonId);

  const response = await requireSuccess(await fetch(url, { cache: 'no-store' }));
  const { comments } = (await response.json()) as { comments?: unknown };
  if (!Array.isArray(comments) || !comments.every(isComment)) {
    throw new Error('Invalid comments');
  }
  return comments;
}

export async function sendComment(endpoint: string, slug: string, anonId: string, body: string) {
  const response = await requireSuccess(
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, anonId, body }),
    }),
  );
  const { comment } = (await response.json()) as { comment?: unknown };
  if (!isComment(comment)) throw new Error('Invalid comment');
  return comment;
}

export async function removeComment(endpoint: string, anonId: string, commentId: number) {
  await requireSuccess(
    await fetch(endpoint, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anonId, commentId }),
    }),
  );
}

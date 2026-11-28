import { connectArticleLikeMotion } from './article-like-motion';

function likeAnonId(slug: string) {
  const key = `silverbirder-github-io:${slug.replace(/[^a-zA-Z0-9-_]/g, '_')}`;
  const fallback = crypto.randomUUID();

  try {
    const saved: unknown = JSON.parse(localStorage.getItem('likes') ?? 'null');
    const records =
      saved && typeof saved === 'object' && !Array.isArray(saved)
        ? (saved as Record<string, unknown>)
        : {};
    const id = records[key] ?? localStorage.getItem(`likes:${key}`);
    if (typeof id === 'string' && id) return id;

    localStorage.setItem('likes', JSON.stringify({ ...records, [key]: fallback }));
  } catch {
    // ブラウザーでストレージを使えない場合も、ページを開いている間は操作できる。
  }

  return fallback;
}

function isLikeState(value: unknown): value is { count: number; liked: boolean } {
  if (!value || typeof value !== 'object') return false;

  const { count, liked } = value as { count?: unknown; liked?: unknown };
  return (
    typeof count === 'number' &&
    Number.isSafeInteger(count) &&
    count >= 0 &&
    typeof liked === 'boolean'
  );
}

function connectLike(root: HTMLElement) {
  const { slug, title, endpoint, likeOrigin } = root.dataset;
  if (likeOrigin && location.origin !== likeOrigin) return;
  const button = root.querySelector('button');
  const count = root.querySelector('[data-like-count]');
  const status = root.querySelector<HTMLElement>('[data-like-status]');
  if (!slug || !endpoint || !button || !count || !status) return;

  connectArticleLikeMotion(root, button);

  const anonId = likeAnonId(slug);
  const readUrl = new URL(endpoint);
  readUrl.search = new URLSearchParams({ slug, anonId }).toString();
  let loaded = false;
  let pending = false;

  const update = async (toggle = false) => {
    if (pending) return;
    pending = true;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    try {
      const response =
        toggle && loaded
          ? await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ slug, anonId, title }),
            })
          : await fetch(readUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('Likes request failed');

      const result: unknown = await response.json();
      if (!isLikeState(result)) throw new Error('Invalid likes response');

      count.textContent = String(result.count);
      button.setAttribute('aria-label', 'いいね、' + result.count + '件');
      button.setAttribute('aria-pressed', String(result.liked));
      status.hidden = true;
      loaded = true;
    } catch {
      status.hidden = false;
      loaded = false;
    } finally {
      pending = false;
      button.removeAttribute('aria-busy');
      button.removeAttribute('aria-disabled');
      button.disabled = false;
    }
  };

  button.addEventListener('click', () => void update(true));
  void update();
}

document.querySelectorAll<HTMLElement>('[data-article-like]').forEach(connectLike);

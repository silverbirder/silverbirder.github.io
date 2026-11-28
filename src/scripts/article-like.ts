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

type LikeState = { count: number; liked: boolean };

function optimisticLike({ count, liked }: LikeState): LikeState {
  const change = liked ? -1 : 1;
  return {
    count: Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, count + change)),
    liked: !liked,
  };
}

function isLikeState(value: unknown): value is LikeState {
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
  let confirmed: LikeState | undefined;
  let pending = false;

  const show = ({ count: total, liked }: LikeState) => {
    count.textContent = String(total);
    button.setAttribute('aria-label', 'いいね、' + total + '件');
    button.setAttribute('aria-pressed', String(liked));
  };

  const update = async (toggle = false) => {
    if (pending) return;
    pending = true;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    const previous = toggle ? confirmed : undefined;
    if (previous) show(optimisticLike(previous));
    try {
      const response = previous
        ? await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug, anonId, title }),
          })
        : await fetch(readUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('Likes request failed');

      const result: unknown = await response.json();
      if (!isLikeState(result)) throw new Error('Invalid likes response');

      confirmed = result;
      show(result);
      status.hidden = true;
    } catch {
      if (previous) show(previous);
      status.hidden = false;
      confirmed = undefined;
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

import { showArticleActionFeedback } from './article-action-feedback';
import { connectArticleGlassMotion } from './article-glass-motion';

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
  const previewCount = import.meta.env.DEV ? Number(root.dataset.likePreviewCount) : NaN;
  const preview = import.meta.env.DEV && Number.isSafeInteger(previewCount);
  if (!preview && likeOrigin && location.origin !== likeOrigin) return;
  const button = root.querySelector('button');
  const count = root.querySelector('[data-like-count]');
  const status = root.querySelector<HTMLElement>('[data-like-status]');
  if (!slug || !endpoint || !button || !count || !status) return;

  connectArticleGlassMotion(root, button);

  const anonId = likeAnonId(slug);
  const readUrl = new URL(endpoint);
  readUrl.search = new URLSearchParams({ slug, anonId }).toString();
  let confirmed: LikeState | undefined;
  let desiredLiked = false;
  let pending = false;

  const show = ({ count: total, liked }: LikeState, pressed = liked) => {
    const change = pressed ? 1 : -1;
    const visibleCount =
      pressed === liked ? total : Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, total + change));
    count.textContent = visibleCount > 0 ? String(visibleCount) : '';
    button.setAttribute('aria-label', 'いいね、' + visibleCount + '件');
    button.setAttribute('aria-pressed', String(pressed));
  };

  const request = async () => {
    if (preview) {
      return { count: previewCount + Number(desiredLiked), liked: desiredLiked };
    }

    const response = confirmed
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug, anonId, title }),
        })
      : await fetch(readUrl, { cache: 'no-store' });
    const result: unknown = response.ok ? await response.json() : null;
    if (!isLikeState(result)) throw new Error('Invalid likes response');
    return result;
  };

  const update = async () => {
    if (pending) return;
    pending = true;
    button.setAttribute('aria-busy', 'true');
    try {
      const result = await request();
      if (!confirmed || result.liked === confirmed.liked) desiredLiked = result.liked;
      confirmed = result;
      show(result, desiredLiked);
      status.hidden = true;
    } catch {
      if (confirmed) show(confirmed);
      confirmed = undefined;
      status.hidden = false;
    }

    pending = false;
    if (confirmed && confirmed.liked !== desiredLiked) {
      void update();
      return;
    }
    button.removeAttribute('aria-busy');
    button.disabled = false;
  };

  button.addEventListener('click', () => {
    if (confirmed) {
      desiredLiked = !desiredLiked;
      show(confirmed, desiredLiked);
      showArticleActionFeedback(root, desiredLiked ? 'ｻﾝｷｭｰ!' : 'ｽﾏﾝﾅ!');
    }
    void update();
  });
  void update();
}

document.querySelectorAll<HTMLElement>('[data-article-like]').forEach(connectLike);

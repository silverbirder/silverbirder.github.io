import { showArticleActionFeedback } from './article-action-feedback';
import { connectArticleGlassMotion } from './article-glass-motion';

function connectShare(root: HTMLElement) {
  const { title, url } = root.dataset;
  const button = root.querySelector('button');
  if (!button || !url) return;

  const data = { title, url };
  const useNativeShare = 'share' in navigator && (navigator.canShare?.(data) ?? true);
  connectArticleGlassMotion(root, button);

  button.addEventListener('click', () => {
    const result = useNativeShare ? navigator.share(data) : navigator.clipboard?.writeText(url);
    void result?.then(
      () => showArticleActionFeedback(root, useNativeShare ? 'ｻﾝｷｭｰ!' : 'ｺﾋﾟｰ!'),
      () => undefined,
    );
  });
}

document.querySelectorAll<HTMLElement>('[data-article-share]').forEach(connectShare);

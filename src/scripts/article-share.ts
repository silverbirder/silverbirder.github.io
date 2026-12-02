import { showArticleActionFeedback } from './article-action-feedback';
import { connectArticleGlassMotion } from './article-glass-motion';

function connectShare(root: HTMLElement) {
  const { title, url } = root.dataset;
  const button = root.querySelector('button');
  if (!button || !url || !navigator.share) return;

  const data = { title, url };
  if (navigator.canShare && !navigator.canShare(data)) return;

  root.hidden = false;
  connectArticleGlassMotion(root, button);

  button.addEventListener('click', () => {
    showArticleActionFeedback(root, 'ｻﾝｷｭｰ!');
    void navigator.share(data).catch(() => undefined);
  });
}

document.querySelectorAll<HTMLElement>('[data-article-share]').forEach(connectShare);

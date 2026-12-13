import { connectArticleGlassMotion } from './article-glass-motion';

const COPY_FEEDBACK_DURATION_MS = 1500;

function connectSupport(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-support-trigger]');
  const dialog = root.querySelector('dialog');
  const copy = root.querySelector<HTMLButtonElement>('[data-support-copy]');
  const status = root.querySelector<HTMLElement>('[role="status"]');
  const { recipient } = root.dataset;
  if (!trigger || !dialog || !copy || !status || !recipient) return;

  connectArticleGlassMotion(root, trigger);

  let feedbackTimer: number | undefined;
  let latestCopyAttempt = 0;

  const clearCopyFeedback = () => {
    window.clearTimeout(feedbackTimer);
    copy.removeAttribute('data-copied');
    status.removeAttribute('data-copy-error');
    status.textContent = '';
  };

  trigger.addEventListener('click', () => {
    latestCopyAttempt += 1;
    clearCopyFeedback();
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open) clearCopyFeedback();
  });

  copy.addEventListener('click', async () => {
    const attempt = ++latestCopyAttempt;
    status.textContent = '';
    status.removeAttribute('data-copy-error');

    let failed = false;
    try {
      await navigator.clipboard.writeText(recipient);
    } catch {
      failed = true;
    }

    if (!dialog.open || attempt !== latestCopyAttempt) return;
    clearCopyFeedback();

    if (failed) {
      status.setAttribute('data-copy-error', '');
      status.textContent = 'コピーできませんでした。宛先を選んでコピーしてください。';
      return;
    }

    copy.setAttribute('data-copied', '');
    status.textContent = 'コピーしました';
    feedbackTimer = window.setTimeout(clearCopyFeedback, COPY_FEEDBACK_DURATION_MS);
  });
}

document.querySelectorAll<HTMLElement>('[data-article-support]').forEach(connectSupport);

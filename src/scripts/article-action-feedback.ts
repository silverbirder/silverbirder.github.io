const displayTimeMs = 3000;
const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export function showArticleActionFeedback(root: HTMLElement, message: string) {
  const feedback = root.querySelector<HTMLElement>('[data-action-feedback]');
  if (!feedback) return;

  clearTimeout(timers.get(feedback));
  feedback.textContent = message;
  feedback.dataset.visible = '';
  timers.set(
    feedback,
    setTimeout(() => {
      delete feedback.dataset.visible;
      timers.delete(feedback);
    }, displayTimeMs),
  );
}

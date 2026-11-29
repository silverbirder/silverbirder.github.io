import {
  commentIdentity,
  readComments,
  removeComment,
  sendComment,
  type ArticleComment,
} from './article-comments-api';

const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function mountComments(section: HTMLElement) {
  const { slug, endpoint, siteOrigin } = section.dataset;
  if (!slug || !endpoint || (siteOrigin && location.origin !== siteOrigin)) return;

  const form = section.querySelector('form')!;
  const input = form.querySelector('textarea')!;
  const submit = form.querySelector('button')!;
  const count = form.querySelector<HTMLElement>('.comment-count')!;
  const status = form.querySelector<HTMLElement>('[data-comment-status]')!;
  const loadStatus = section.querySelector<HTMLElement>('[data-comment-load-status]')!;
  const list = section.querySelector<HTMLUListElement>('[data-comment-list]')!;
  const template = section.querySelector('template')!;
  let ready = false;
  let sending = false;

  function updateForm() {
    const length = input.value.length;
    count.setAttribute('aria-valuenow', String(length));
    count.firstElementChild!.textContent = String(length);
    submit.disabled = !ready || sending || !input.value.trim() || length > input.maxLength;
  }

  async function deleteOwnComment(
    comment: ArticleComment,
    row: HTMLLIElement,
    button: HTMLButtonElement,
  ) {
    const anonId = commentIdentity();
    if (!anonId || button.disabled) return;
    button.disabled = true;
    status.textContent = '';
    try {
      await removeComment(endpoint!, anonId, comment.id);
      row.remove();
      list.hidden = list.childElementCount === 0;
      status.textContent = 'コメントを削除しました。';
    } catch {
      status.textContent = 'コメントを削除できませんでした。';
    } finally {
      button.disabled = false;
    }
  }

  function appendComment(comment: ArticleComment) {
    const row = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    const time = row.querySelector('time')!;
    row.querySelector('[data-comment-body]')!.textContent = comment.body;
    time.dateTime = comment.createdAt;
    time.textContent = dateFormatter.format(new Date(comment.createdAt));
    const button = row.querySelector('button')!;
    if (comment.mine) {
      button.hidden = false;
      button.addEventListener('click', () => void deleteOwnComment(comment, row, button));
    }
    list.append(row);
    list.hidden = false;
  }

  async function post() {
    const body = input.value.trim();
    if (!ready || sending || !body || input.value.length > input.maxLength) return;
    const anonId = commentIdentity(true);
    if (!anonId) {
      status.textContent = 'このブラウザで保存が許可されていないため、投稿できません。';
      return;
    }
    sending = true;
    input.readOnly = true;
    status.textContent = '投稿中…';
    updateForm();
    try {
      appendComment(await sendComment(endpoint!, slug!, anonId, body));
      form.reset();
      status.textContent = 'コメントを投稿しました。';
    } catch {
      status.textContent = 'コメントを投稿できませんでした。';
    } finally {
      sending = false;
      input.readOnly = false;
      updateForm();
    }
  }

  input.addEventListener('input', updateForm);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void post();
  });
  loadStatus.textContent = 'コメントを読み込み中…';
  void readComments(endpoint, slug)
    .then((comments) => {
      comments.forEach(appendComment);
      loadStatus.textContent = '';
      ready = true;
      updateForm();
    })
    .catch(() => {
      loadStatus.textContent = 'コメントを読み込めませんでした。ページを再読み込みしてください。';
    });
}

document.querySelectorAll<HTMLElement>('[data-article-comments]').forEach(mountComments);

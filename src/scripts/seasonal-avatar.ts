import { seasonForDate } from '../lib/seasonal-calendar';

const avatars = Array.from(
  document.querySelectorAll<HTMLImageElement>('[data-seasonal-avatar]'),
  (avatar) => ({
    avatar,
    seasonalSource: avatar.dataset.seasonalAvatar,
    defaultSource: avatar.getAttribute('src'),
  }),
);

function showAvatars() {
  const season = seasonForDate();
  for (const { avatar, seasonalSource, defaultSource } of avatars) {
    if (!seasonalSource || !defaultSource) continue;
    const source = season ? `${seasonalSource}#${season}` : defaultSource;
    if (avatar.getAttribute('src') !== source) avatar.src = source;
  }
}

for (const { avatar, defaultSource } of avatars) {
  if (!defaultSource) continue;
  avatar.addEventListener('error', () => {
    if (avatar.getAttribute('src') !== defaultSource) avatar.src = defaultSource;
  });
}

showAvatars();
window.addEventListener('pageshow', showAvatars);

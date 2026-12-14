import { seasonForDate } from '../lib/seasonal-calendar';

const avatar = document.querySelector<HTMLImageElement>('[data-seasonal-avatar]');
const seasonalSource = avatar?.dataset.seasonalAvatar;
const defaultSource = avatar?.getAttribute('src');

if (avatar && seasonalSource && defaultSource) {
  const showAvatar = () => {
    const season = seasonForDate();
    const source = season ? `${seasonalSource}#${season}` : defaultSource;
    if (avatar.getAttribute('src') !== source) avatar.src = source;
  };

  avatar.addEventListener('error', () => {
    if (avatar.getAttribute('src') !== defaultSource) avatar.src = defaultSource;
  });
  showAvatar();
  window.addEventListener('pageshow', showAvatar);
}

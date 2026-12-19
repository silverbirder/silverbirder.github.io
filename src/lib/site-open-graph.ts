export const siteOpenGraphPages = {
  home: { imagePath: 'opengraph-image', title: 'ジブンノート', caption: 'silverbirder' },
  blog: {
    imagePath: 'blog/opengraph-image',
    title: 'ブログ',
    caption: 'ジブンノート / silverbirder',
  },
  reading: {
    imagePath: 'reading/opengraph-image',
    title: '読書感想文',
    caption: 'ジブンノート / silverbirder',
  },
  me: {
    imagePath: 'me/opengraph-image',
    title: '自己紹介',
    caption: 'ジブンノート / silverbirder',
  },
} as const;

export function articleOpenGraphPath(articlePath: string) {
  return `${articlePath}opengraph-image.png`;
}

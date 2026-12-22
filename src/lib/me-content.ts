export const profiles = [
  ['GitHub', 'https://github.com/silverbirder'],
  ['Bluesky', 'https://bsky.app/profile/silverbirder.bsky.social'],
  ['X', 'https://x.com/silverbirder'],
  ['問い合わせ', 'https://forms.gle/rWL2YyVjpcRRjusT9'],
  ['機能要望', 'https://fequest.vercel.app/9'],
] as const;

export const profileDetails = [
  ['好きなこと', '散歩、温泉、甘いもの、漫画、ドライブ、琵琶湖'],
  ['頑張っていること', '毎日ブログ投稿、子育て、UI・UXデザイン'],
  ['得意なこと', 'UI・UXデザイン、開発ハーネスの整備、フルスタック開発'],
  ['開発で心がけること', '標準、枯れた技術、神は細部に宿る'],
  ['目指していること', '手に馴染む UI を作りたい、使う人に喜んでもらいたい。'],
] as const;

export const career = [
  ['システム開発', '正社員', 'Webアプリの開発・保守・運用。設計からリリースまで担当。'],
  ['EC', '正社員', 'フルスタック開発と、大規模アプリの設計・モダナイゼーション。'],
  ['Fintech', '正社員', 'フロントエンドの新機能開発とプロダクト改善。'],
  ['飲食向けSaaS', '業務委託', 'フロントエンドのクロスプラットフォーム開発。'],
  ['宅食', '正社員', '宅食サービスのフルスタック開発。'],
  ['メディア', '業務委託', 'メディアサイトのフロントエンド開発と改善。'],
] as const;

export const books = [
  {
    title: '個性を磨くUI観点',
    cover: 'https://static.zenn.studio/user-upload/book_cover/11137cbdfd.png',
    description: '架空の個人ブログを題材に、文字や余白、形、色、操作など、UIの細部を考える本。',
    amazon: 'https://www.amazon.co.jp/dp/B0HR7Q4N1Y',
    zenn: 'https://zenn.dev/silverbirder/books/ui-craft-techniques',
  },
  {
    title: 'はじめてのWeb Components入門',
    cover:
      'https://res.cloudinary.com/silverbirder/image/upload/v1696334257/silver-birder.github.io/artifacts/Introduction-to-webcomponents-for-beginners.jpg',
    description: 'Web Componentsの基本機能と関連ライブラリを紹介する入門書。',
    amazon: 'https://www.amazon.co.jp/gp/product/B08CY2QCFV/',
  },
] as const;

const walkerIcon = 'https://walker.silverbirder.dev/app-icon.svg';

export const services = [
  {
    name: 'こぶりー',
    image: 'https://kobli.silverbirder.dev/icon-192.png',
    linkFavicon: undefined,
    description: '個人ブログを見つけて、読んで、共有するアプリ。',
    href: 'https://kobli.silverbirder.dev/about',
  },
  {
    name: '散歩コース生成',
    image: walkerIcon,
    linkFavicon: walkerIcon,
    description: '出発地点に戻ってくる散歩コースを探せます。',
    href: 'https://walker.silverbirder.dev/',
  },
] as const;

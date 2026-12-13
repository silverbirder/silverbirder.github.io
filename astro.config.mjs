import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import notebookCodeBlocks from './src/lib/notebook-code-blocks.mjs';
import notebookImageDelivery from './src/lib/notebook-image-delivery.mjs';

const base = process.env.ASTRO_BASE || '/';
const redirectBase = base
  .split('/')
  .filter(Boolean)
  .map((part) => `/${part}`)
  .join('');
const archiveMonth = (month) => `${redirectBase}/blog/#month-${month}`;

const notebookTestFixture = {
  name: 'notebook-test-fixture',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({
        pattern: '/samples/notebook',
        entrypoint: './tests/fixtures/NotebookFixture.astro',
      });
    },
  },
};

export default defineConfig({
  output: 'static',
  integrations: process.env.ASTRO_NOTEBOOK_TEST === '1' ? [notebookTestFixture] : [],
  redirects: {
    // Each old page jumps to the month of its first article in the combined archive.
    '/blog/pages/1': archiveMonth('2024-09'),
    '/blog/pages/2': archiveMonth('2024-03'),
    '/blog/pages/3': archiveMonth('2023-11'),
    '/blog/pages/4': archiveMonth('2022-10'),
    '/blog/pages/5': archiveMonth('2022-07'),
    '/blog/pages/6': archiveMonth('2022-03'),
    '/blog/pages/7': archiveMonth('2021-11'),
    '/blog/pages/8': archiveMonth('2020-11'),
    '/blog/pages/9': archiveMonth('2020-05'),
    '/blog/pages/10': archiveMonth('2019-12'),
    '/blog/pages/11': archiveMonth('2019-06'),
    '/blog/pages/12': archiveMonth('2019-05'),
    '/blog/pages/13': archiveMonth('2019-04'),
    '/portfolio': `${redirectBase}/me/`,
    '/resume': `${redirectBase}/me/#career`,
    '/en-US/blog/contents/intro_to_LLVM-JIT_compilation_of_javascript_with_LLVM_Rust_inkwell':
      'https://github.com/silverbirder/silverbirder.github.io/blob/8e30c96d4e23c20c7296565301a103373fdefea4/apps/docs/src/routes/en-US/blog/contents/intro_to_LLVM-JIT_compilation_of_javascript_with_LLVM_Rust_inkwell/index.mdx',
  },
  markdown: {
    syntaxHighlight: { type: 'shiki', excludeLangs: ['git'] },
    shikiConfig: {
      theme: 'tokyo-night',
      wrap: false,
      langAlias: { Dockerfile: 'dockerfile', feature: 'gherkin' },
    },
    processor: satteri({ hastPlugins: [notebookImageDelivery, notebookCodeBlocks] }),
  },
  trailingSlash: 'always',
  base,
});

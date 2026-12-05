import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import notebookCodeBlocks from './src/lib/notebook-code-blocks.mjs';
import notebookImageDelivery from './src/lib/notebook-image-delivery.mjs';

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
  base: process.env.ASTRO_BASE || '/',
});

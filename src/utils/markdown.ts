import { Marked } from 'marked';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';

const markedInstance = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    code({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
      const highlighted = hljs.highlight(text, { language }).value;
      return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`;
    },
    link({ href, title, text }) {
      const safeHref =
        href && (href.startsWith('https://') || href.startsWith('http://') || href.startsWith('#') || href.startsWith('/'))
          ? href
          : '#';
      const titleAttr = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
      const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
      const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${safeHref}"${titleAttr}${targetAttr}>${text}</a>`;
    },
  },
});

export function renderSafeMarkdown(markdown: string): string {
  const rawHtml = markedInstance.parse(markdown || '') as string;
  if (typeof window === 'undefined') {
    return rawHtml;
  }
  return DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

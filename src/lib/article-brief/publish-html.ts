import type { CarouselSlide } from './carousel';
import { SITE_WRITING_GUIDELINES } from './guidelines';
import { toPublishImageSrc } from './image-paths';
import { KEY_TERM_CSS, linkKeyTermsInHtml, termAnchorId } from './key-terms';
import {
  buildPreviewModel,
  type ArticlePreviewModel,
  type PreviewBlock,
  type PreviewSection,
} from './preview-model';
import { renderRichInline } from './rich-text';
import type { ArticleBriefInput, KeyDefinition } from './schema';
import { renderChartSvg } from './chart-svg';
import { getTableKindOption, tableKindLabel } from './table-kinds';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineHtml(
  text: string,
  definitions: KeyDefinition[] = [],
  usedTerms?: Set<string>,
): string {
  return linkKeyTermsInHtml(
    renderRichInline(text, 'publish'),
    definitions,
    usedTerms,
  );
}

function alignClass(align?: string): string {
  if (align === 'center') return ' text-center';
  if (align === 'right') return ' text-right';
  return '';
}

function isoDate(value?: string): string {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function renderCarouselHtml(
  slides: CarouselSlide[],
  definitions: KeyDefinition[],
  usedTerms: Set<string>,
  seq: { n: number },
): string {
  const carouselId = `blog-carousel-${seq.n++}`;
  const total = slides.length;
  const slideHtml = slides
    .map((slide, index) => {
      const active = index === 0;
      const title = inlineHtml(slide.title || `Slide ${index + 1}`, definitions, usedTerms);
      const body = slide.body.trim()
        ? `\n      <p class="blog-carousel__body">${inlineHtml(slide.body, definitions, usedTerms)}</p>`
        : '';
      const figure = slide.src.trim()
        ? `\n      <figure class="blog-carousel__figure">
        <img src="${escapeHtml(toPublishImageSrc(slide.src))}" alt="${escapeHtml(slide.alt || slide.title || 'Slide image')}" loading="lazy" />
        ${
          slide.caption.trim()
            ? `<figcaption>${escapeHtml(slide.caption.trim())}</figcaption>`
            : ''
        }
      </figure>`
        : '';
      return `    <article class="blog-carousel__slide${active ? ' is-active' : ''}" data-carousel-slide id="${carouselId}-slide-${index + 1}" aria-hidden="${active ? 'false' : 'true'}">
      <p class="blog-carousel__kicker">Slide ${index + 1}</p>
      <h3 class="blog-carousel__title">${title}</h3>${body}${figure}
    </article>`;
    })
    .join('\n');
  const dots = slides
    .map(
      (_, index) =>
        `      <button type="button" class="blog-carousel__dot${index === 0 ? ' is-active' : ''}" data-carousel-dot data-slide-to="${index}" aria-label="Show slide ${index + 1}" aria-selected="${index === 0 ? 'true' : 'false'}"></button>`,
    )
    .join('\n');
  return `                    <div class="blog-carousel" data-blog-carousel id="${carouselId}" aria-roledescription="carousel" aria-label="Article carousel">
  <div class="blog-carousel__chrome">
    <p class="blog-carousel__label"><span data-carousel-step-label>Slide 1 of ${total}</span></p>
  </div>
  <div class="blog-carousel__viewport" data-carousel-viewport tabindex="0">
${slideHtml}
  </div>
  <div class="blog-carousel__controls">
    <button type="button" class="blog-carousel__nav" data-carousel-prev>Previous</button>
    <div class="blog-carousel__dots" role="tablist" aria-label="Carousel slides">
${dots}
    </div>
    <button type="button" class="blog-carousel__nav" data-carousel-next>Next</button>
  </div>
</div>`;
}

function renderBlock(
  block: PreviewBlock,
  definitions: KeyDefinition[],
  usedTerms: Set<string>,
  seq: { n: number },
): string {
  if (block.type === 'image' && block.src) {
    const src = toPublishImageSrc(block.src);
    const alt = escapeHtml(block.alt || '');
    const caption = escapeHtml(block.caption || '');
    return `                    <figure class="my-6">
                        <img
                          src="${escapeHtml(src)}"
                          alt="${alt}"
                          class="w-full rounded-xl border border-slate-800 shadow-lg"
                          loading="lazy"
                        />
                        ${
                          caption
                            ? `<figcaption class="mt-2 text-center text-sm text-slate-400">${caption}</figcaption>`
                            : ''
                        }
                    </figure>`;
  }
  if (block.type === 'carousel' && block.slides?.length) {
    return renderCarouselHtml(block.slides, definitions, usedTerms, seq);
  }
  if (block.type === 'takeaways' && block.items?.length) {
    const items = block.items
      .map(
        (item) => `                            <li class="flex items-start space-x-2">
                                <span class="text-sky-700 font-bold">✓</span>
                                <span>${inlineHtml(item, definitions, usedTerms)}</span>
                            </li>`,
      )
      .join('\n');
    return `                    <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-5 my-6 space-y-3">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">Key Takeaways</h4>
                        <ul class="space-y-2 text-sm text-slate-300">
${items}
                        </ul>
                    </div>`;
  }
  if (block.type === 'answer-first' && block.text) {
    return `                    <div class="bg-sky-400/10 border-l-4 border-sky-400 rounded-r-xl p-5 my-4">
                        <div class="text-xs font-bold uppercase tracking-wider text-sky-700 mb-2">Answer-first</div>
                        <p class="text-slate-200 font-medium leading-relaxed">${inlineHtml(block.text, definitions, usedTerms)}</p>
                    </div>`;
  }
  if (block.type === 'at-a-glance' && block.items?.length) {
    const heading = escapeHtml(block.title?.trim() || 'At a glance');
    const items = block.items
      .map(
        (item) => `                            <li class="flex items-start space-x-2">
                                <span class="text-orange-500 font-bold">•</span>
                                <span>${inlineHtml(item, definitions, usedTerms)}</span>
                            </li>`,
      )
      .join('\n');
    return `                    <div class="bg-slate-900/70 border border-slate-700 rounded-xl p-5 my-6 space-y-3">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-300">${heading}</h4>
                        <ul class="space-y-2 text-sm text-slate-300">
${items}
                        </ul>
                    </div>`;
  }
  if (block.type === 'tldr' && block.text) {
    return `                    <div class="bg-orange-500/10 border-l-4 border-orange-500 rounded-r-xl p-5 my-4">
                        <div class="text-xs font-bold uppercase tracking-wider text-orange-400 mb-2">TL;DR</div>
                        <p class="text-slate-200 font-medium leading-relaxed">${inlineHtml(block.text, definitions, usedTerms)}</p>
                    </div>`;
  }
  if (block.type === 'callout') {
    const pitfall = block.variant === 'pitfall';
    const accent = block.variant === 'accent';
    const boxClass = pitfall
      ? 'border-orange-500/40 bg-orange-500/10'
      : accent
        ? 'border-sky-400/30 bg-slate-900/60'
        : 'border-slate-700 bg-slate-900/80';
    const titleClass = pitfall ? 'text-orange-400' : 'text-charcoal-body';
    const title = block.title
      ? `                        <h4 class="text-sm font-bold ${titleClass} mb-2">${inlineHtml(block.title, definitions, usedTerms)}</h4>`
      : '';
    const bodyParas = (block.text || '')
      .split(/\n{2,}/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map(
        (part) =>
          `                        <p class="text-slate-300 text-sm leading-relaxed${title ? ' mt-2' : ''} first:mt-0">${inlineHtml(part, definitions, usedTerms)}</p>`,
      )
      .join('\n');
    return `                    <div class="rounded-xl border ${boxClass} p-5 my-6 space-y-2">
${title}
${bodyParas || `                        <p class="text-slate-300 text-sm leading-relaxed m-0"></p>`}
                    </div>`;
  }
  if (block.type === 'table' && block.headers?.length) {
    const kind = getTableKindOption(block.tableKind);
    const kindLabel = tableKindLabel(kind.id);
    if (kind.isChart) {
      const svg = renderChartSvg(kind.id, block.headers, block.rows || []);
      return `                    <figure class="my-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4 overflow-x-auto">
                        <figcaption class="text-xs font-bold uppercase tracking-wider text-sky-700 mb-3">${escapeHtml(kindLabel)}</figcaption>
                        <div class="w-full max-w-3xl mx-auto text-charcoal-body">${svg}</div>
                    </figure>`;
    }
    const head = block.headers
      .map(
        (h) =>
          `                                <th class="text-left text-xs uppercase tracking-wider text-sky-700 font-bold px-3 py-2 bg-sky-400/10 border-b border-slate-700">${inlineHtml(h, definitions, usedTerms)}</th>`,
      )
      .join('\n');
    const body = (block.rows || [])
      .map((row) => {
        const cells = block.headers!.map((_, i) => row[i] || '');
        return `                            <tr class="border-b border-slate-800">
${cells
  .map(
    (c) =>
      `                                <td class="px-3 py-2.5 text-sm text-slate-300 align-top">${inlineHtml(c, definitions, usedTerms)}</td>`,
  )
  .join('\n')}
                            </tr>`;
      })
      .join('\n');
    return `                    <div class="my-6 overflow-x-auto rounded-xl border border-slate-800">
                        <p class="text-xs font-bold uppercase tracking-wider text-sky-700 px-3 pt-3">${escapeHtml(kindLabel)}</p>
                        <table class="w-full border-collapse">
                            <thead>
                                <tr>
${head}
                                </tr>
                            </thead>
                            <tbody>
${body}
                            </tbody>
                        </table>
                    </div>`;
  }
  if (block.type === 'list' && block.items?.length) {
    const items = block.items
      .map(
        (item) =>
          `                            <li>${inlineHtml(item, definitions, usedTerms)}</li>`,
      )
      .join('\n');
    return `                    <ul class="list-disc pl-5 my-4 space-y-2 text-slate-300">
${items}
                    </ul>`;
  }
  if (block.type === 'pullquote' && block.text) {
    return `                    <blockquote class="article-pullquote my-8 border-l-4 border-orange-500 pl-5 sm:pl-6 py-1${alignClass(block.align)}">
                        <p class="font-brand-display text-xl sm:text-2xl font-bold leading-snug text-charcoal-body tracking-tight">
                            ${inlineHtml(block.text, definitions, usedTerms)}
                        </p>
                    </blockquote>`;
  }
  return `                    <p${
    block.align && block.align !== 'left'
      ? ` class="${alignClass(block.align).trim()}"`
      : ''
  }>
                        ${inlineHtml(block.text || '', definitions, usedTerms)}
                    </p>`;
}

function renderSection(
  section: PreviewSection,
  _index: number,
  model: ArticlePreviewModel,
  usedTerms: Set<string>,
  seq: { n: number },
): string {
  const definitions = model.keyDefinitions;
  const headingTag = section.level === 2 ? 'h2' : 'h3';
  const headingClass =
    section.level === 2
      ? `font-display text-2xl sm:text-3xl font-bold text-charcoal-body tracking-tight border-b border-slate-800 pb-2${alignClass(section.align)}`
      : `font-display text-xl font-semibold text-charcoal-body mt-6${alignClass(section.align)}`;

  const blocks = section.blocks
    .map((block) => renderBlock(block, definitions, usedTerms, seq))
    .join('\n\n');

  return `                <section id="${escapeHtml(section.id)}" class="space-y-4">
                    <${headingTag} class="${headingClass}">
                        ${escapeHtml(section.heading)}
                    </${headingTag}>
${blocks}
                </section>`;
}

function renderDefinitions(model: ArticlePreviewModel): string {
  if (!model.keyDefinitions.length) return '';
  const rows = model.keyDefinitions
    .map(
      (d) => `                        <div id="${termAnchorId(d.term)}" class="border-b border-slate-800 py-4 last:border-0 scroll-mt-24">
                            <dt class="font-bold text-sky-700">${escapeHtml(d.term)}</dt>
                            <dd class="text-slate-300 mt-1">${inlineHtml(d.definition)}</dd>
                        </div>`,
    )
    .join('\n');
  return `                <section id="key-definitions" class="space-y-4">
                    <h2 class="text-2xl sm:text-3xl font-bold text-charcoal-body tracking-tight border-b border-slate-800 pb-2">
                        Key definitions
                    </h2>
                    <dl class="bg-slate-900/80 border border-slate-800 rounded-xl px-5">
${rows}
                    </dl>
                </section>`;
}

function renderToolBanner(model: ArticlePreviewModel): string {
  if (!model.overrides.has('tool_embed_banner')) return '';
  return `                <aside class="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border border-slate-700/80 rounded-2xl p-6 sm:p-8 my-8 shadow-xl">
                    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                        <div>
                            <span class="text-xs uppercase tracking-widest text-orange-500 font-bold">Interactive Tool</span>
                            <h3 class="text-xl font-bold text-charcoal-body mt-1">Browse abcGEO tools</h3>
                            <p class="text-slate-400 text-sm mt-1">Pair this article with a live utility that demonstrates the same A + B triple.</p>
                        </div>
                        <a href="../tools.html" class="bg-sky-400 hover:bg-sky-500 text-white font-bold px-6 py-3 rounded-xl text-sm transition shrink-0 shadow-lg shadow-sky-400/20">
                            Launch Tools →
                        </a>
                    </div>
                </aside>`;
}

function renderToc(model: ArticlePreviewModel): string {
  if (!model.overrides.has('toc_sidebar')) return '';
  const links = model.sections
    .filter((s) => s.level === 2)
    .map(
      (s, i) =>
        `                        <a href="#${escapeHtml(s.id)}" class="block hover:text-sky-700 transition">${i + 1}. ${escapeHtml(s.heading)}</a>`,
    )
    .join('\n');
  if (!links) return '';
  return `            <aside class="mb-2" aria-label="On this page">
                <div class="lg:sticky lg:top-24 space-y-4 text-xs">
                    <h3 class="text-slate-400 font-bold uppercase tracking-wider mb-3">On This Page</h3>
                    <nav class="space-y-2 border-l border-slate-800 pl-3 text-slate-400">
${links}
                    </nav>
                </div>
            </aside>`;
}

function renderFaqSchema(model: ArticlePreviewModel): string {
  if (!model.overrides.has('faq_schema') || !model.targetQuestion) return '';
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: model.targetQuestion,
        acceptedAnswer: {
          '@type': 'Answer',
          text: model.answerFirstSummary,
        },
      },
    ],
  };
  return `  <script type="application/ld+json">
  ${JSON.stringify(faq)}
  </script>`;
}

export interface PublishedArticleResult {
  html: string;
  filename: string;
  relativePath: string;
  canonical: string;
  title: string;
  description: string;
}

/** Build a complete static blog HTML page from an article brief. */
export function buildPublishedArticleHtml(
  brief: ArticleBriefInput,
  options?: {
    title?: string;
    createdAt?: string;
    updatedAt?: string;
  },
): PublishedArticleResult {
  const model = buildPreviewModel(brief, {
    title: options?.title,
    updatedAt: options?.updatedAt || options?.createdAt,
  });
  const slug = model.slug;
  const filename = `${slug}.html`;
  const relativePath = `blog/${filename}`;
  const canonical = `${SITE_WRITING_GUIDELINES.siteUrl}/${relativePath}`;
  const description = model.answerFirstSummary.slice(0, 160);
  const title = model.title;
  const published = isoDate(options?.createdAt);
  const modified = isoDate(options?.updatedAt || options?.createdAt);
  const year = new Date().getFullYear();

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    mainEntityOfPage: canonical,
    image: [`${SITE_WRITING_GUIDELINES.siteUrl}/assets/og-abcgeo.png`],
    headline: title,
    author: {
      '@type': 'Person',
      name: SITE_WRITING_GUIDELINES.author.name,
      url: SITE_WRITING_GUIDELINES.author.url,
    },
    publisher: {
      '@type': 'Organization',
      name: 'abcGEO',
      url: `${SITE_WRITING_GUIDELINES.siteUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_WRITING_GUIDELINES.siteUrl}/assets/logo.png`,
      },
    },
    datePublished: published,
    dateModified: modified,
    description,
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_WRITING_GUIDELINES.siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: `${SITE_WRITING_GUIDELINES.siteUrl}/blog.html`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: title,
        item: canonical,
      },
    ],
  };

  const showProgress = model.overrides.has('reading_progress');
  const showExec = model.overrides.has('executive_answer_box');
  const showEquation = model.overrides.has('ab_equation_strip');

  // Link each key term only on first appearance across the whole article.
  const usedTerms = new Set<string>();
  const execBodyHtml = showExec
    ? inlineHtml(model.answerFirstSummary, model.keyDefinitions, usedTerms)
    : '';

  const carouselSeq = { n: 1 };
  const hasCarousel = model.sections.some((section) =>
    section.blocks.some((block) => block.type === 'carousel' && block.slides?.length),
  );
  const sectionsHtml = model.sections.length
    ? model.sections
        .map((s, i) => renderSection(s, i, model, usedTerms, carouselSeq))
        .join('\n\n')
    : `                <section class="space-y-4">
                    <p class="text-slate-400 italic">Body content was empty when this post was generated.</p>
                </section>`;

  const html = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
<script type="text/javascript" data-cmp-ab="1" src="https://cdn.consentmanager.net/delivery/autoblocking/5add6cdca2e35.js" data-cmp-host="b.delivery.consentmanager.net" data-cmp-cdn="cdn.consentmanager.net" data-cmp-codesrc="16"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-PMLDXZ244T"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-PMLDXZ244T');
</script>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="twitter:image" content="${SITE_WRITING_GUIDELINES.siteUrl}/assets/og-abcgeo.png" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:title" content="${escapeHtml(title)} | abcGEO" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta property="og:site_name" content="abcGEO" />
  <meta property="og:image" content="${SITE_WRITING_GUIDELINES.siteUrl}/assets/og-abcgeo.png" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:title" content="${escapeHtml(title)} | abcGEO" />
  <link rel="apple-touch-icon" href="../assets/apple-touch-icon.png" />
  <link rel="icon" href="../assets/favicon.png" type="image/png" sizes="64x64" />
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../assets/site.webmanifest" />
  <link rel="canonical" href="${canonical}" />
  <meta name="description" content="${escapeHtml(description)}" />
    <title>${escapeHtml(title)} | abcGEO</title>
    <meta name="theme-color" content="#FF6B4A">
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
    <!-- Self-hosted article styles (CMP blocks the Tailwind Play CDN) -->
    <link rel="stylesheet" href="../css/published-article.css" />
    <link rel="stylesheet" href="../css/site-nav.css" />
${hasCarousel ? '    <link rel="stylesheet" href="../css/blog-carousel.css" />' : ''}
    <link rel="stylesheet" href="../css/author-sidebar.css" />
    <style>
      .font-brand-display { font-family: 'Space Grotesk', system-ui, sans-serif; }
      .font-brand-body { font-family: 'Inter', system-ui, sans-serif; }
      .font-brand-mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
${KEY_TERM_CSS}
    </style>
    <script type="application/ld+json">
    ${JSON.stringify(articleLd, null, 2)}
    </script>
  <script type="application/ld+json">
  ${JSON.stringify(breadcrumbLd)}
  </script>
${renderFaqSchema(model)}
</head>
<body class="bg-bg-soft-gray text-charcoal-body font-sans antialiased min-h-screen flex flex-col justify-between">
${
  showProgress
    ? `
    <div class="fixed top-0 left-0 w-full h-1 bg-slate-800 z-50">
        <div data-reading-progress class="h-full bg-gradient-to-r from-sky-400 via-orange-500 to-emerald-400 w-0"></div>
    </div>`
    : ''
}

    <header class="site-header">
        <div class="nav-inner">
            <a href="../index.html" class="logo" aria-label="abcGEO home">
                <img class="logo-img" src="../assets/logo-lockup.png" alt="" width="983" height="152" decoding="async" />
            </a>
            <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav">
                <span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span>
                <span data-nav-toggle-label>Menu</span>
            </button>
            <nav class="nav-links" id="primary-nav" data-nav-links aria-label="Primary">
                <a class="nav-home" href="../index.html">Home</a>
                <div class="nav-group" data-nav-group>
                    <button class="nav-group__trigger" type="button" aria-expanded="false" aria-haspopup="true">Framework</button>
                    <ul class="nav-group__menu">
                        <li><a href="../framework.html">A + B = GEO</a></li>
                        <li><a href="../blog.html">Blog</a></li>
                        <li><a href="../blog/the-a-plus-b-geo-framework.html">Framework deep dive</a></li>
                    </ul>
                </div>
                <div class="nav-group" data-nav-group>
                    <button class="nav-group__trigger" type="button" aria-expanded="false" aria-haspopup="true">Tools</button>
                    <ul class="nav-group__menu">
                        <li><a href="../tools.html">Tools hub</a></li>
                        <li><a href="../templates.html">Templates</a></li>
                        <li><a href="../tools/instastack.html">INSTASTACK</a></li>
                        <li><a href="../tools/citationscape.html">Citationscape</a></li>
                    </ul>
                </div>
                <div class="nav-group" data-nav-group>
                    <button class="nav-group__trigger" type="button" aria-expanded="false" aria-haspopup="true">Services</button>
                    <ul class="nav-group__menu">
                        <li><a href="../link-building.html">Link building</a></li>
                        <li><a href="../contact.html">Contact</a></li>
                    </ul>
                </div>
                <div class="nav-group" data-nav-group>
                    <button class="nav-group__trigger" type="button" aria-expanded="false" aria-haspopup="true">Case Studies</button>
                    <ul class="nav-group__menu">
                        <li><a href="../blog/daikin-a-plus-b-geo-case-study.html">Daikin A + B = GEO</a></li>
                        <li><a href="../framework.html#daikin-case-study">Daikin on the framework page</a></li>
                        <li><a href="../blog/ai-search-citation-audit-2026.html">2026 citation audit</a></li>
                    </ul>
                </div>
            </nav>
        </div>
    </header>

    <main class="max-w-6xl mx-auto px-4 py-10 flex-grow">
        <header class="max-w-3xl mx-auto mb-8">
            <div class="flex flex-wrap items-center gap-3 mb-4">
                <span class="bg-sky-400/10 border border-sky-400/20 text-sky-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    A+B=GEO Strategy
                </span>
                <span class="text-slate-500 text-xs">•</span>
                <span class="text-slate-400 text-xs font-medium">${model.readMinutes} min read</span>
                <span class="text-slate-500 text-xs">•</span>
                <span class="text-slate-400 text-xs font-medium">Updated ${escapeHtml(model.updatedLabel)}</span>
            </div>
            <h1 class="font-display text-3xl sm:text-4xl md:text-5xl font-black text-charcoal-body tracking-tight leading-tight mb-4">
                ${escapeHtml(title)}
            </h1>
            <p class="text-base sm:text-lg text-slate-400 leading-relaxed">
                ${escapeHtml(model.deck)}
            </p>
        </header>
${
  showExec || showEquation
    ? `
        <section class="max-w-3xl mx-auto mb-12 space-y-4">
${
  showExec
    ? `            <div class="relative bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 border-2 border-sky-400/40 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-sky-500/10">
                <div class="flex items-center space-x-2 mb-4 border-b border-slate-800/80 pb-4">
                    <span class="inline-block w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse"></span>
                    <h2 class="text-xs font-black uppercase tracking-widest text-sky-700">
                        Executive Answer / AI Quick Summary
                    </h2>
                </div>
                <h3 class="text-lg sm:text-xl font-extrabold text-charcoal-body mb-3">Target Question: <span class="text-sky-700">${escapeHtml(model.targetQuestion)}</span></h3>
                <p class="text-slate-200 font-medium text-base sm:text-lg leading-relaxed">
                    ${execBodyHtml}
                </p>
            </div>`
    : ''
}
${
  showEquation
    ? `            <div class="flex items-center justify-center sm:justify-start">
                <div class="text-xs font-mono bg-slate-900 border border-slate-700/80 px-4 py-2 rounded-xl text-slate-300 flex items-center gap-2 flex-wrap shadow-md">
                    <span class="text-slate-500 font-bold">Article formula</span>
                    <span class="text-slate-500">→</span>
                    <span class="text-sky-700 font-bold">Entity (A)</span>
                    <span class="text-slate-500">+</span>
                    <span class="text-orange-400 font-bold">Verb (B)</span>
                    <span class="text-slate-500">=</span>
                    <span class="text-emerald-700 font-bold">GEO Result</span>
                </div>
            </div>`
    : ''
}
        </section>`
    : ''
}

        <div class="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 max-w-6xl mx-auto items-start">
            <div class="min-w-0 space-y-10">
${renderToc(model)}
            <article class="space-y-10 text-slate-300 text-base sm:text-lg leading-relaxed">
${sectionsHtml}

${renderToolBanner(model)}

${renderDefinitions(model)}
            </article>
            </div>

            <aside class="author-sidebar" aria-labelledby="author-sidebar-heading">
              <div class="author-sidebar__inner">
                <p class="author-sidebar__eyebrow">About the Author</p>
                <img
                  class="author-sidebar__photo"
                  src="../images/kayla-lafleur.jpg"
                  alt="Kayla LaFleur, Founder and Author, seated at a desk in a professional office setting."
                  width="116"
                  height="116"
                />
                <h2 id="author-sidebar-heading" class="author-sidebar__name">Kayla LaFleur</h2>
                <p class="author-sidebar__role">GEO &amp; SEO Specialist</p>
                <div class="author-sidebar__block">
                  <h3 class="author-sidebar__block-title">Key Frameworks:</h3>
                  <ul>
                    <li>Creator of the A+B=GEO Formula</li>
                    <li>Extractable RAG Authority Architecture</li>
                    <li>Conversion-driven Technical Schema</li>
                  </ul>
                </div>
                <div class="author-sidebar__block">
                  <h3 class="author-sidebar__block-title">Knows About:</h3>
                  <ul>
                    <li>Technical SEO &amp; GEO Strategy</li>
                    <li>Generative Engine Optimization</li>
                    <li>Schema.org Structured Data</li>
                  </ul>
                </div>
                <a class="author-sidebar__cta" href="../author/kayla-lafleur.html">Read full bio &amp; connect</a>
              </div>
            </aside>
        </div>
    </main>

    <footer class="border-t border-slate-800 bg-slate-950 py-8 mt-16 text-slate-500">
        <div class="mx-auto flex max-w-5xl flex-wrap items-baseline justify-center gap-x-4 gap-y-2 px-4 text-xs sm:justify-between">
            <p>&copy; ${year} abcGEO. All rights reserved. Pioneering Generative Engine Optimization.</p>
            <nav class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.65rem] tracking-wide" aria-label="Legal">
                <a class="transition hover:text-slate-300" href="../privacy.html">Privacy Policy</a>
                <a class="transition hover:text-slate-300" href="../terms.html">Terms</a>
                <a class="transition hover:text-slate-300" href="../sitemap.xml">Sitemap</a>
            </nav>
        </div>
    </footer>
${
  showProgress
    ? `    <script>
      (function () {
        var bar = document.querySelector('[data-reading-progress]');
        if (!bar) return;
        var onScroll = function () {
          var el = document.documentElement;
          var max = el.scrollHeight - el.clientHeight;
          var pct = max > 0 ? (el.scrollTop / max) * 100 : 0;
          bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      })();
    </script>`
    : ''
}
    <script src="../js/main.js"></script>
${
  hasCarousel
    ? `    <script src="../js/blog-carousel.js"></script>`
    : ''
}
</body>
</html>
`;

  return { html, filename, relativePath, canonical, title, description };
}

export function buildBlogIndexCard(input: {
  title: string;
  slug: string;
  description: string;
}): string {
  const href = `blog/${input.slug}.html`;
  const desc = escapeHtml(input.description.slice(0, 180));
  return `          <article class="post-card reveal">
            <span class="card-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5M8 17h6"/></svg>
            </span>
            <span class="kicker">GEO</span>
            <h3><a href="${href}">${escapeHtml(input.title)}</a></h3>
            <p>${desc}</p>
            <a class="read-link" href="${href}">Read article →</a>
          </article>
`;
}

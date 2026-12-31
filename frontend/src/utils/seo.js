import { useEffect } from 'react';

export const SITE_URL = 'https://calendar.sreedevss.in';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Updates document title, meta tags, canonical URL, Open Graph, Twitter cards,
 * and JSON-LD structured data for the current route.
 */
export function useSEO({
  title,
  description,
  canonicalPath = '/',
  robots = 'index, follow',
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  jsonLd = null,
}) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }

    const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = cleanPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${cleanPath.replace(/\/+$/, '')}`;
    const imageUrl = ogImage?.startsWith('http') ? ogImage : `${SITE_URL}${ogImage}`;

    if (description) {
      upsertMeta('name', 'description', description);
    }
    upsertMeta('name', 'robots', robots);
    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:title', title);
    if (description) upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', 'CEAL Calendar');
    upsertMeta('property', 'og:image', imageUrl);

    // Twitter / X
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    if (description) upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);

    // JSON-LD
    let scriptEl = document.getElementById('seo-jsonld');
    if (jsonLd) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.type = 'application/ld+json';
        scriptEl.id = 'seo-jsonld';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(jsonLd);
    }
  }, [title, description, canonicalPath, robots, ogType, ogImage, jsonLd]);
}

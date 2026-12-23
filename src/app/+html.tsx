import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { AUTHOR_NAME, AUTHOR_URL, SITE_NAME, SITE_URL } from '@/components/public/site';
import { about } from '@/lib/i18n/en/about';

// expo-router/head tags don't reach the static HTML (the page isn't "focused" while it is
// exported), so the SEO tags every public page shares live here. <Head> in a page still sets
// its own title in the browser. Signed-in pages are disallowed in robots.txt.
const jsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      description: about.metaDescription,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: ['en', 'ms'],
      areaServed: { '@type': 'Country', name: 'Malaysia' },
      featureList: about.features,
      author: { '@type': 'Person', '@id': `${AUTHOR_URL}/#person`, name: AUTHOR_NAME, url: AUTHOR_URL },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/about#faq`,
      mainEntity: about.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ],
}).replace(/</g, '\\u003c');

// Web-only root HTML (static export): PWA manifest, theme colour, icons.
export default function Root({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <title>{about.title}</title>
        <meta name="description" content={about.metaDescription} />
        <meta name="author" content={AUTHOR_NAME} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="format-detection" content="telephone=no, email=no, address=no" />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:locale" content="en_MY" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:title" content={about.title} />
        <meta property="og:description" content={about.metaDescription} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={about.title} />
        <meta name="twitter:description" content={about.metaDescription} />
        <meta name="twitter:image" content={`${SITE_URL}/og.png`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <meta name="theme-color" content="#eab308" />
        <meta name="application-name" content={SITE_NAME} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <ScrollViewStyleReset />
        {headNodes}
        <style dangerouslySetInnerHTML={{ __html: 'html,body{background:#fffbea} :focus-visible{outline:3px solid #854d0e;outline-offset:2px}' }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

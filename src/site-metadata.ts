import type { Metadata } from 'next';
import site from '../data/campus-site.json';

export function campusMetadata(page: 'home' | 'classic' | 'model'): Metadata {
  const { path, title, description } = site.pages[page];
  const { path: imageUrl, width, height, alt } = site.image;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: path,
      siteName: site.name,
      locale: 'en_MY',
      title,
      description,
      images: [{ url: imageUrl, width, height, alt, type: 'image/jpeg' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: imageUrl, alt }],
    },
  };
}

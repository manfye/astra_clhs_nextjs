import type { MetadataRoute } from 'next';
import site from '../../data/campus-site.json';

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(site.pages).map(({ path }) => ({ url: new URL(path, site.origin).href }));
}

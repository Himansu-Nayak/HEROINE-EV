import type { MetadataRoute } from 'next';
import { resolveSiteUrl } from '@/lib/config/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = resolveSiteUrl();
  const routes = [
    '',
    '/menu',
    '/vehicles',
    '/vehicles/pulse-s',
    '/vehicles/apex-gt',
    '/vehicles/veloce-urban',
    '/vehicles/compare',
    '/pricing',
    '/accessories',
    '/test-ride',
    '/test-ride/book',
    '/test-ride/pass',
    '/dealers',
    '/charging',
    '/charging/locator',
    '/charging/coverage',
    '/charging/calculator',
    '/vehicles/configure',
    '/contact/inquiry',
    '/academy',
    '/ownership',
    '/ownership/service/book',
    '/ownership/service-centres',
    '/ownership/warranty',
    '/ownership/roadside',
    '/ownership/support',
    '/technology',
    '/about',
    '/about/sustainability',
    '/about/investors',
    '/newsroom',
    '/careers',
    '/reserve',
    '/privacy',
    '/terms',
    '/compliance',
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date('2026-12-19'),
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}

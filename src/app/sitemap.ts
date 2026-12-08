import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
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
    '/dealers/indiranagar',
    '/charging',
    '/charging/locator',
    '/charging/calculator',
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
    lastModified: new Date('2026-11-30'),
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}

import { describe, it, expect } from 'vitest';
import { catalogPayload } from '../lib/catalog-payload';
import { GET } from '../app/api/catalog/route';

/**
 * The home page bakes the catalog into the prerendered intake form and the API
 * answers revalidation from the same projection. These tests pin the contract
 * so the two can never drift apart.
 */
describe('catalog payload (prerendered form + /api/catalog)', () => {
  it('API response is exactly the payload the home page is prerendered with', async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=3600, s-maxage=86400');
    expect(await res.json()).toEqual(catalogPayload());
  });

  it('has the shape the intake form renders on first paint', () => {
    const c = catalogPayload();
    expect(c.categories.length).toBeGreaterThan(0);
    expect(c.metros.length).toBeGreaterThan(0);
    expect(c.tiers.map((t) => t.id)).toEqual(['budget', 'mid', 'premium']);
    for (const cat of c.categories) {
      expect(cat.id).toBeTruthy();
      expect(cat.label).toBeTruthy();
      expect(['gas', 'electric']).toContain(cat.defaultFuel);
      // The form defaults the failed-part field to "not sure" and lists the rest.
      expect(Array.isArray(cat.components)).toBe(true);
    }
    // Stable across calls: the same build renders the same first field.
    expect(catalogPayload()).toEqual(c);
  });

  it('ids are unique so the form state can never address two items at once', () => {
    const c = catalogPayload();
    const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
    expect(new Set(ids(c.categories)).size).toBe(c.categories.length);
    for (const cat of c.categories) {
      expect(new Set(ids(cat.components)).size).toBe(cat.components.length);
    }
    expect(new Set(c.metros.map((m) => m.slug)).size).toBe(c.metros.length);
  });
});

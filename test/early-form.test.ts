import { describe, it, expect } from 'vitest';
import { initialForm, earlyForm, EARLY_INPUT_SCRIPT, type EarlyForm } from '../lib/early-form';
import { catalogPayload } from '../lib/catalog-payload';

/**
 * The intake form is prerendered, so it can take input before the page's
 * JavaScript loads. These tests pin that such input is not lost at hydration.
 */
const catalog = catalogPayload();
const recorded = (values: Record<string, string>): EarlyForm => ({ values, stop: () => {} });

describe('values typed before hydration survive into the form', () => {
  it('with nothing typed the form starts from its defaults', () => {
    const f = initialForm(catalog, null);
    expect(f).toEqual(initialForm(catalog, recorded({})));
    expect(f.category).toBe(catalog.categories[0].id);
    expect(f.age).toBe('');
    expect(f.quote).toBe('');
    expect(f.locationMode).toBe('metro');
    expect(f.metro).toBe(catalog.metros[0].slug);
    expect(f.component).toBe('not_sure');
    expect(f.tier).toBe('mid');
    expect(f.warranty).toBe(false);
    expect(f.energyStar).toBe(true);
  });

  it('keeps what the visitor typed and chose before the scripts loaded', () => {
    const other = catalog.categories[1];
    const component = other.components[0];
    const metro = catalog.metros[1];
    const f = initialForm(catalog, recorded({
      appliance: other.id,
      age: '9',
      quote: '410',
      component: component.id,
      'metro-select': metro.slug,
      upc: '012345678905',
    }));
    expect(f).toMatchObject({
      category: other.id,
      component: component.id,
      fuel: other.defaultFuel,
      age: '9',
      quote: '410',
      metro: metro.slug,
      locationMode: 'metro',
      upc: '012345678905',
    });
  });

  it('falls back to the defaults for picks the catalog does not know', () => {
    const first = catalog.categories[0];
    const f = initialForm(catalog, recorded({ appliance: 'no-such-appliance', component: 'ghost-part', 'metro-select': 'nowhere' }));
    expect(f.category).toBe(first.id);
    expect(f.component).toBe('not_sure');
    expect(f.metro).toBe(catalog.metros[0].slug);
  });

  it('a typed ZIP switches the location mode and is kept to five digits', () => {
    const f = initialForm(catalog, recorded({ 'zip-input': '60ab601-1' }));
    expect(f.locationMode).toBe('zip');
    expect(f.zip).toBe('60601');
    expect(f.metro).toBe(catalog.metros[0].slug);
  });

  it('there is no record on the server', () => {
    expect(earlyForm()).toBeNull();
  });
});

describe('the inline recorder', () => {
  function run() {
    const listeners: Array<[string, (e: unknown) => void]> = [];
    let removed = 0;
    const document = {
      addEventListener: (type: string, fn: (e: unknown) => void) => listeners.push([type, fn]),
      removeEventListener: () => { removed++; },
    };
    const w: { __rrEarlyForm?: EarlyForm } = {};
    new Function('window', 'document', EARLY_INPUT_SCRIPT)(w, document);
    return { listeners, removed: () => removed, w };
  }

  it('records only fields inside the calculator card, and stops on request', () => {
    const { listeners, removed, w } = run();
    expect(typeof w.__rrEarlyForm?.stop).toBe('function');
    const on = (type: string) => listeners.find(([t]) => t === type)![1];
    on('input')({ target: { id: 'quote', value: '300', closest: () => ({}) } });
    on('change')({ target: { id: 'appliance', value: 'dishwasher', closest: () => ({}) } });
    on('input')({ target: { id: 'site-search', value: 'x', closest: () => null } });
    on('input')({ target: { id: '', value: 'y', closest: () => ({}) } });
    on('input')({ target: null });
    expect(w.__rrEarlyForm?.values).toEqual({ quote: '300', appliance: 'dishwasher' });
    w.__rrEarlyForm!.stop();
    expect(removed()).toBe(2);
    expect(w.__rrEarlyForm).toBeUndefined();
  });

  it('installs once', () => {
    const { listeners, w } = run();
    new Function('window', 'document', EARLY_INPUT_SCRIPT)(w, { addEventListener: () => { throw new Error('second install'); }, removeEventListener: () => {} });
    expect(listeners.length).toBe(2);
  });
});

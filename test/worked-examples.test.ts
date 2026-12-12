import { describe, it, expect } from 'vitest';
import { calculateDecision } from '../src/core/decision.js';
import { WORKED_EXAMPLE_SPECS, buildWorkedExamples, toCard } from '../lib/worked-examples.js';

const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

describe('homepage worked-example cards', () => {
  it('every card shows the same gap and gauge the calculator gives for its inputs', async () => {
    const cards = await buildWorkedExamples();
    expect(cards).toHaveLength(WORKED_EXAMPLE_SPECS.length);
    for (const [i, spec] of WORKED_EXAMPLE_SPECS.entries()) {
      const result = await calculateDecision(spec.input);
      const card = cards[i];
      expect(card.context).toBe(spec.context);
      expect(card.detail).toContain(dollars(Math.abs(result.npc.advantageOfReplacing)));
      expect(card.value).toBe(result.gaugePosition);
      expect(card.tone).toBe(result.verdict);
      expect(card.verdict.toLowerCase()).toContain(result.verdict === 'replace' ? 'replac' : 'repair');
    }
  });

  it('a close call reads "Lean toward" with the gap, and a withheld verdict fails loudly', async () => {
    const base = await calculateDecision(WORKED_EXAMPLE_SPECS[2].input);
    const close = toCard('close', { ...base, verdict: 'repair', verdictHeadline: 'Lean toward repairing (it’s close).' });
    expect(close.verdict).toBe('Lean toward repairing');
    expect(close.detail).toContain(dollars(Math.abs(base.npc.advantageOfReplacing)));
    expect(() => toCard('withheld', { ...base, verdict: 'uncertain', gaugePosition: null })).toThrow();
  });

  it('a recall override keeps the card on repair even when the money favors replacing', async () => {
    const base = await calculateDecision(WORKED_EXAMPLE_SPECS[1].input);
    expect(base.npc.advantageOfReplacing).toBeGreaterThan(0);
    const card = toCard('recall', { ...base, verdict: 'repair', gaugePosition: 15, verdictHeadline: 'Open recall — pursue the free manufacturer remedy first.' });
    expect(card.tone).toBe('repair');
    expect(card.value).toBe(15);
  });

  it('the fridge card reads Repair it, $511 less over 13 years (Mid-range, age 5, $260, Chicago)', async () => {
    const [fridge] = await buildWorkedExamples();
    expect(fridge.verdict).toBe('Repair it');
    expect(fridge.detail).toBe('Keeping it costs $511 less over 13 years.');
  });
});

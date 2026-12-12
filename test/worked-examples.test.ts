import { describe, it, expect } from 'vitest';
import { calculateDecision } from '../src/core/decision.js';
import { WORKED_EXAMPLE_SPECS, buildWorkedExamples } from '../lib/worked-examples.js';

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
      expect(card.tone).toBe(result.npc.advantageOfReplacing >= 0 ? 'replace' : 'repair');
    }
  });

  it('the fridge card reads Repair it, $511 less over 13 years (Mid-range, age 5, $260, Chicago)', async () => {
    const [fridge] = await buildWorkedExamples();
    expect(fridge.verdict).toBe('Repair it');
    expect(fridge.detail).toBe('Keeping it costs $511 less over 13 years.');
  });
});

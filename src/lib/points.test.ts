import { describe, expect, it } from 'vitest';
import { splitSentences } from './points';

describe('splitSentences', () => {
  it('splits at sentence ends', () => {
    expect(splitSentences('Extrude pushes a region out. The operation decides the result.')).toEqual(['Extrude pushes a region out.', 'The operation decides the result.']);
  });

  it('keeps decimals and abbreviations inside a sentence', () => {
    expect(splitSentences('Use a 6.6 mm hole, e.g. for M6. Then check it.')).toEqual(['Use a 6.6 mm hole, e.g. for M6.', 'Then check it.']);
    expect(splitSentences('Approx. 5 mm is fine. Ø5 holes are common.')).toEqual(['Approx. 5 mm is fine.', 'Ø5 holes are common.']);
  });

  it('starts sentences at prose markup', () => {
    expect(splitSentences('Press **Sketch** [[Shift+S]]. **Then** pick Top. {{dim:len}} is the length.')).toEqual(['Press **Sketch** [[Shift+S]].', '**Then** pick Top.', '{{dim:len}} is the length.']);
  });

  it('leaves a single sentence alone', () => {
    expect(splitSentences('One sentence only.')).toEqual(['One sentence only.']);
    expect(splitSentences('   ')).toEqual([]);
  });
});

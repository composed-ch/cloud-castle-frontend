import en from '../assets/i18n/en.json';
import de from '../assets/i18n/de.json';

describe('translations', () => {
  it('have the same keys in English and German', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });
});

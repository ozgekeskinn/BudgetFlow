import { describe, expect, it } from 'vitest';

import { FormControl, Validators } from '@angular/forms';

import { shouldShowError } from './form.utils';

describe('shouldShowError', () => {
  it('untouched ve pristine alanlarda hata göstermez', () => {
    const control = new FormControl('', Validators.required);

    expect(shouldShowError(control)).toBe(false);
  });

  it('touched ve invalid alanlarda hata gösterir', () => {
    const control = new FormControl('', Validators.required);

    control.markAsTouched();

    expect(shouldShowError(control)).toBe(true);
  });

  it('dirty ve invalid alanlarda hata gösterir', () => {
    const control = new FormControl('', Validators.required);

    control.markAsDirty();

    expect(shouldShowError(control)).toBe(true);
  });

  it('geçerli alanlarda hata göstermez', () => {
    const control = new FormControl('Geçerli değer', Validators.required);

    control.markAsTouched();

    expect(shouldShowError(control)).toBe(false);
  });
});

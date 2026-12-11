import type { AbstractControl } from '@angular/forms';

export function shouldShowError(control: AbstractControl): boolean {
  return control.invalid && (control.touched || control.dirty);
}

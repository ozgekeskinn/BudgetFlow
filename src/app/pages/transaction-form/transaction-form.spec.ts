import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactionForm } from './transaction-form';
import { TransactionService } from '../../services/transaction-service';
import { ToastService } from '../../services/toast-service';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  type TransactionType,
} from '../../models/transaction.model';
import { STORAGE_KEYS } from '../../constants/storage-keys';

// Test isolation: her test temiz storage ile başlar ve mock verileri yükler.
beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  localStorage.removeItem(STORAGE_KEYS.BUDGETS);
  localStorage.removeItem(STORAGE_KEYS.GOALS);
});


describe('TransactionForm', () => {
  let fixture: ComponentFixture<TransactionForm>;
  let component: TransactionForm;
  let service: TransactionService;
  let router: Router;
  let toastService: ToastService;

  async function setup(id: string | null = null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [TransactionForm],
      providers: [provideRouter([]), {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
      }],
    }).compileComponents();
    fixture = TestBed.createComponent(TransactionForm);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(TransactionService);
    router = TestBed.inject(Router);
    toastService = TestBed.inject(ToastService);
    // Component testlerinde gerçek rota geçişi yerine kontrollü Promise sonucu.
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await render();
    // Native dialog API, jsdom ortamında fixture bazında taklit edilir.
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>('dialog.modal');
    if (dialog) {
      Object.defineProperties(dialog, {
        showModal: { configurable: true, writable: true, value: vi.fn(() => dialog.setAttribute('open', '')) },
        close: { configurable: true, writable: true, value: vi.fn(() => dialog.removeAttribute('open')) },
      });
    }
  }

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function getElement<T extends HTMLElement>(selector: string): T {
    const element = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!element) throw new Error(`Element bulunamadı: ${selector}`);
    return element;
  }

  function errorMessages(): string[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.transaction-form__error'))
      .map((element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim());
  }

  function submitAlert(): HTMLElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.transaction-form__submit-error',
    );
  }

  function categoryOptions(): string[] {
    return Array.from(getElement<HTMLSelectElement>('#category').options).map((option) => option.value);
  }

  async function changeInput(selector: string, value: string): Promise<void> {
    const input = getElement<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await render();
  }

  async function changeSelect(selector: string, value: string): Promise<void> {
    const select = getElement<HTMLSelectElement>(selector);
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await render();
  }

  async function blur(selector: string): Promise<void> {
    getElement<HTMLElement>(selector).dispatchEvent(new Event('blur'));
    await render();
  }

  async function submit(): Promise<void> {
    // Gerçek form submit olayını Angular FormGroupDirective üzerinden çalıştırır.
    getElement<HTMLFormElement>('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await render();
  }

  function fillValidForm(): void {
    component.transactionForm.setValue({
      description: 'Market alışverişi', amount: 750, type: 'expense', category: 'groceries', date: '2026-12-07',
    });
  }

  afterEach(() => {
    toastService?.dismiss();
    vi.restoreAllMocks();
  });

  describe('Form mimarisi ve mevcut davranışlar', () => {
    it('component oluşturulur', async () => {
      await setup();
      expect(component).toBeTruthy();
    });

    it('başlangıç değerlerini doğru oluşturur', async () => {
      await setup();
      expect(component.transactionForm.getRawValue()).toEqual({
        description: '', amount: null, type: 'expense', category: '', date: '',
      });
      expect(component.transactionForm.invalid).toBe(true);
      expect(component.transactionForm.pristine).toBe(true);
      expect(component.transactionForm.untouched).toBe(true);
    });

    it('create modunda doğru başlığı ve açıklamayı gösterir', async () => {
      await setup();
      expect(component.isEditMode).toBe(false);
      expect(component.transactionId).toBeNull();
      expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Ekle');
      expect(getElement('.page__description').textContent?.trim()).toBe('Yeni bir gelir veya gider kaydı oluştur.');
      expect((fixture.nativeElement as HTMLElement).querySelector('.transaction-form__edit-info')).toBeNull();
    });

    it('edit modunda ID ve başlığı gösterir', async () => {
      await setup('2');
      expect(component.isEditMode).toBe(true);
      expect(component.transactionId).toBe('2');
      expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Düzenle');
      expect(getElement('.transaction-form__edit-info').textContent).toContain('2');
    });

    it('controls getterı orijinal FormControl nesnelerini döndürür', async () => {
      await setup();
      expect(component.controls).toBe(component.transactionForm.controls);
    });

    it('label elemanları ilgili input/select ile eşleşir', async () => {
      await setup();
      for (const id of ['description', 'type', 'amount', 'category', 'date']) {
        const label = getElement<HTMLLabelElement>(`label[for="${id}"]`);
        expect(label.htmlFor).toBe(id);
        expect(label.control).toBe(getElement(`#${id}`));
      }
    });

    it('HTML değerlerini typed form modeline aktarır', async () => {
      await setup();
      await changeInput('#description', 'Freelance proje');
      await changeInput('#amount', '850.50');
      await changeSelect('#type', 'income');
      await changeSelect('#category', 'freelance');
      await changeInput('#date', '2026-12-07');
      expect(component.transactionForm.getRawValue()).toEqual({
        description: 'Freelance proje', amount: 850.5, type: 'income', category: 'freelance', date: '2026-12-07',
      });
      expect(component.transactionForm.valid).toBe(true);
    });

    it('programatik form değerlerini HTML alanlarına aktarır', async () => {
      await setup();
      component.transactionForm.setValue({
        description: 'Maaş', amount: 35000, type: 'income', category: 'salary', date: '2026-12-01',
      });
      await render();
      expect(getElement<HTMLInputElement>('#description').value).toBe('Maaş');
      expect(getElement<HTMLInputElement>('#amount').value).toBe('35000');
      expect(getElement<HTMLSelectElement>('#type').value).toBe('income');
      expect(getElement<HTMLSelectElement>('#category').value).toBe('salary');
      expect(getElement<HTMLInputElement>('#date').value).toBe('2026-12-01');
    });

    it('number input temizlendiğinde model null olur', async () => {
      await setup();
      await changeInput('#amount', '150');
      await changeInput('#amount', '');
      expect(component.controls.amount.value).toBeNull();
      expect(component.controls.amount.errors).toEqual({ required: true });
    });

    it('form reset edildiğinde varsayılan değerler ve gider kategorileri geri gelir', async () => {
      await setup();
      await changeSelect('#type', 'income');
      await changeSelect('#category', 'salary');
      await changeInput('#description', 'Maaş');
      component.transactionForm.reset();
      await render();
      expect(component.transactionForm.getRawValue()).toEqual({
        description: '', amount: null, type: 'expense', category: '', date: '',
      });
      expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...EXPENSE_CATEGORIES]);
      expect(component.transactionForm.pristine).toBe(true);
      expect(component.transactionForm.untouched).toBe(true);
      expect(errorMessages()).toEqual([]);
    });

    it('Kaydet ve İptal aktiftir, button tipleri doğrudur', async () => {
      await setup();
      const save = getElement<HTMLButtonElement>('.transaction-form__submit-button');
      const cancel = getElement<HTMLButtonElement>('.transaction-form__cancel-button');
      expect(save.type).toBe('submit');
      expect(save.disabled).toBe(false);
      expect(cancel.type).toBe('button');
      expect(cancel.disabled).toBe(false);
    });
  });

  describe('Observable, Signals ve dinamik kategoriler', () => {
    it('başlangıçta gider seçeneklerini ve placeholderı gösterir', async () => {
      await setup();
      expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...EXPENSE_CATEGORIES]);
      expect(getElement<HTMLSelectElement>('#category').options[0].textContent?.trim()).toBe('Kategori seçiniz');
    });

    it('gelir seçildiğinde yalnızca gelir seçenekleri oluşur', async () => {
      await setup();
      await changeSelect('#type', 'income');
      expect(component.availableCategories()).toEqual(INCOME_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...INCOME_CATEGORIES]);
    });

    it('gider kategorisini Türkçe gösterir ve teknik value değerini korur', async () => {
      await setup();
      const options = Array.from(getElement<HTMLSelectElement>('#category').options);
      expect(options.find(o => o.value === 'groceries')?.textContent?.trim()).toBe('Market');
      expect(categoryOptions()).toEqual(['', ...EXPENSE_CATEGORIES]);
    });
    it('gelir kategorilerini Türkçe gösterir ve teknik value değerini korur', async () => {
      await setup();
      await changeSelect('#type', 'income');
      const options = Array.from(getElement<HTMLSelectElement>('#category').options);
      expect(options.find(o => o.value === 'salary')?.textContent?.trim()).toBe('Maaş');
      expect(options.find(o => o.value === 'investment')?.textContent?.trim()).toBe('Yatırım');
      expect(categoryOptions()).toEqual(['', ...INCOME_CATEGORIES]);
    });
    it('yeniden gider seçildiğinde gider seçenekleri geri gelir', async () => {
      await setup();
      await changeSelect('#type', 'income');
      await changeSelect('#type', 'expense');
      expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...EXPENSE_CATEGORIES]);
    });

    it('programatik type.setValue değişikliğine tepki verir', async () => {
      await setup();
      component.controls.type.setValue('income');
      await render();
      expect(categoryOptions()).toEqual(['', ...INCOME_CATEGORIES]);
    });

    it('giderden gelire geçerken eski kategori temizlenir', async () => {
      await setup();
      await changeSelect('#category', 'rent');
      await changeSelect('#type', 'income');
      expect(component.controls.category.value).toBe('');
      expect(getElement<HTMLSelectElement>('#category').value).toBe('');
      expect(component.controls.category.errors).toEqual({ required: true });
      expect(component.transactionForm.hasError('categoryMismatch')).toBe(false);
    });

    it('gelirden gidere geçerken eski kategori temizlenir', async () => {
      await setup();
      await changeSelect('#type', 'income');
      await changeSelect('#category', 'salary');
      await changeSelect('#type', 'expense');
      expect(component.controls.category.value).toBe('');
      expect(getElement<HTMLSelectElement>('#category').value).toBe('');
    });

    it('aynı işlem türü tekrar atanırsa geçerli kategoriyi korur', async () => {
      await setup();
      component.controls.category.setValue('rent');
      component.controls.type.setValue('expense');
      expect(component.controls.category.value).toBe('rent');
    });

    it('kategori zaten boşsa gereksiz category valueChanges yayını yapmaz', async () => {
      await setup();
      const listener = vi.fn();
      const subscription = component.controls.category.valueChanges.subscribe(listener);
      try {
        component.controls.type.setValue('income');
        expect(component.controls.category.value).toBe('');
        expect(listener).not.toHaveBeenCalled();
      } finally {
        subscription.unsubscribe();
      }
    });

    it('otomatik temizleme önceki dirty/touched durumlarını korur', async () => {
      await setup();
      await changeSelect('#category', 'rent');
      await blur('#category');
      await changeSelect('#type', 'income');
      expect(component.controls.category.value).toBe('');
      expect(component.controls.category.dirty).toBe(true);
      expect(component.controls.category.touched).toBe(true);
      expect(errorMessages()).toContain('Lütfen bir kategori seçiniz.');
    });

    it('açıklama değiştiğinde kategori sinyalini değiştirmez', async () => {
      await setup();
      const before = component.availableCategories();
      await changeInput('#description', 'Yeni açıklama');
      expect(component.availableCategories()).toBe(before);
    });

    it('component yok edildiğinde type aboneliği sonlanır', async () => {
      await setup();
      const typeControl = component.controls.type;
      const before = component.availableCategories();
      fixture.destroy();
      typeControl.setValue('income');
      expect(component.availableCategories()).toBe(before);
    });
  });

  describe('shouldShowError ve HTML hata mesajları', () => {
    it.each([
      [true, false, false, false],
      [true, true, false, true],
      [true, false, true, true],
      [true, true, true, true],
      [false, true, true, false],
    ])('invalid=%s, touched=%s, dirty=%s => %s', async (invalid, touched, dirty, expected) => {
      await setup();
      const control = new FormControl('');
      if (invalid) control.setErrors({ testError: true });
      if (touched) control.markAsTouched();
      if (dirty) control.markAsDirty();
      expect(component.shouldShowError(control)).toBe(expected);
    });

    it('ilk açılışta geçersiz formda hata mesajlarını gizler', async () => {
      await setup();
      expect(component.transactionForm.invalid).toBe(true);
      expect(errorMessages()).toEqual([]);
    });

    it('açıklama required mesajını blur sonrasında gösterir', async () => {
      await setup();
      await blur('#description');
      expect(errorMessages()).toEqual(['İşlem açıklaması zorunludur.']);
    });

    it('boşluk açıklamasında whitespace mesajı, geçerli açıklamada hata yoktur', async () => {
      await setup();
      await changeInput('#description', '   ');
      expect(errorMessages()).toEqual(['Açıklama yalnızca boşluklardan oluşamaz.']);
      await changeInput('#description', 'Market');
      expect(errorMessages()).toEqual([]);
      await changeInput('#description', '');
      expect(errorMessages()).toEqual(['İşlem açıklaması zorunludur.']);
    });

    it('tutar required mesajını blur sonrasında gösterir', async () => {
      await setup();
      await blur('#amount');
      expect(errorMessages()).toEqual(['İşlem tutarı zorunludur.']);
    });

    it.each(['0', '-500'])('geçersiz tutar mesajını gösterir: %s', async (value) => {
      await setup();
      await changeInput('#amount', value);
      expect(errorMessages()).toEqual(['İşlem tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.']);
      await changeInput('#amount', '0.50');
      expect(errorMessages()).toEqual([]);
    });

    it('normal select etkileşiminde olmayan invalidType hatasını programatik olarak gösterir', async () => {
      await setup();
      component.controls.type.setValue('transfer' as TransactionType);
      component.controls.type.markAsTouched();
      await render();
      expect(component.controls.type.errors).toEqual({ invalidType: true });
      expect(errorMessages()).toEqual(['Geçersiz işlem türü.']);
      component.controls.type.setValue('income');
      await render();
      expect(errorMessages()).toEqual([]);
    });

    it('programatik boş type değerinde required mesajını gösterir', async () => {
      await setup();
      component.controls.type.setValue('' as TransactionType);
      component.controls.type.markAsTouched();
      await render();
      expect(errorMessages()).toEqual(['İşlem türü zorunludur.']);
    });

    it('kategori seçilmediğinde required mesajı görünür ve geçerli seçimle kaybolur', async () => {
      await setup();
      await blur('#category');
      expect(errorMessages()).toEqual(['Lütfen bir kategori seçiniz.']);
      await changeSelect('#category', 'rent');
      expect(errorMessages()).toEqual([]);
    });

    it('boş tarih alanında required mesajı görünür', async () => {
      await setup();
      await blur('#date');
      expect(errorMessages()).toEqual(['İşlem tarihi zorunludur.']);
      await changeInput('#date', '2026-12-07');
      expect(errorMessages()).toEqual([]);
    });

    it('programatik format hatasında pattern mesajını gösterir', async () => {
      await setup();
      component.controls.date.setValue('07/12/2026');
      component.controls.date.markAsTouched();
      await render();
      expect(component.controls.date.hasError('pattern')).toBe(true);
      expect(errorMessages()).toEqual(['Tarih YYYY-MM-DD formatında olmalıdır.']);
    });

    it('programatik geçersiz takvim tarihinde invalidDate mesajını gösterir', async () => {
      await setup();
      component.controls.date.setValue('2026-02-30');
      component.controls.date.markAsTouched();
      await render();
      expect(component.controls.date.errors).toEqual({ invalidDate: true });
      expect(errorMessages()).toEqual(['Geçersiz işlem tarihi.']);
      component.controls.date.setValue('2024-02-29');
      await render();
      expect(errorMessages()).toEqual([]);
    });
  });

  describe('Cross-field Validation', () => {
    it('uyumsuz kategori hatası yalnızca FormGroup üzerinde bulunur', async () => {
      await setup();
      component.controls.type.setValue('income');
      // type değişiminden SONRA yanlış kategori atayarak otomatik temizlemeyi aşarız.
      component.controls.category.setValue('rent');
      expect(component.transactionForm.errors).toEqual({ categoryMismatch: true });
      expect(component.controls.category.errors).toBeNull();
      expect(component.transactionForm.invalid).toBe(true);
    });

    it('ilgili iki alan da untouched/pristine ise cross-field mesajı görünmez', async () => {
      await setup();
      component.controls.type.setValue('income');
      component.controls.category.setValue('rent');
      await render();
      expect(component.transactionForm.hasError('categoryMismatch')).toBe(true);
      expect(errorMessages()).toEqual([]);
    });

    it.each([
      ['type', 'touched'], ['type', 'dirty'], ['category', 'touched'], ['category', 'dirty'],
    ] as const)('%s alanı %s olduğunda cross-field mesajı görünür', async (field, state) => {
      await setup();
      component.controls.type.setValue('income');
      component.controls.category.setValue('rent');
      const control = component.controls[field];
      if (state === 'touched') control.markAsTouched();
      else control.markAsDirty();
      await render();
      expect(errorMessages()).toEqual(['Seçilen kategori işlem türüyle uyumlu değildir.']);
      component.controls.category.setValue('salary');
      await render();
      expect(errorMessages()).toEqual([]);
    });

    it('uyumsuz gider kategorisini de yakalar ve boş kategoride yalnızca required gösterir', async () => {
      await setup();
      component.controls.category.setValue('salary');
      component.controls.category.markAsTouched();
      await render();
      expect(errorMessages()).toEqual(['Seçilen kategori işlem türüyle uyumlu değildir.']);
      component.controls.category.setValue('');
      await render();
      expect(errorMessages()).toEqual(['Lütfen bir kategori seçiniz.']);
    });
  });

  describe('ngSubmit, onSubmit ve markAllAsTouched', () => {
    it('boş form gönderildiğinde dört required mesajı çıkar ve Service çağrılmaz', async () => {
      await setup();
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(Object.values(component.controls).every((control) => control.touched)).toBe(true);
      expect(component.transactionForm.invalid).toBe(true);
      expect(errorMessages()).toHaveLength(4);
      expect(errorMessages()).toEqual(expect.arrayContaining([
        'İşlem açıklaması zorunludur.', 'İşlem tutarı zorunludur.',
        'Lütfen bir kategori seçiniz.', 'İşlem tarihi zorunludur.',
      ]));
      expect(add).not.toHaveBeenCalled();
    });

    it('Kaydet butonu gerçek click olayıyla onSubmit metodunu çağırır', async () => {
      await setup();
      const spy = vi.spyOn(component, 'onSubmit');
      getElement<HTMLButtonElement>('.transaction-form__submit-button').click();
      await render();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('negatif tutar içeren form gönderilemez', async () => {
      await setup();
      fillValidForm();
      component.controls.amount.setValue(-500);
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.invalid).toBe(true);
      expect(errorMessages()).toEqual(['İşlem tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.']);
      expect(add).not.toHaveBeenCalled();
    });

    it('diğer alanlar geçerli olsa bile uyumsuz kategori gönderilemez', async () => {
      await setup();
      fillValidForm();
      component.controls.category.setValue('salary');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.invalid).toBe(true);
      expect(errorMessages()).toEqual(['Seçilen kategori işlem türüyle uyumlu değildir.']);
      expect(add).not.toHaveBeenCalled();
    });

    it('geçerli form bütün değerleri bir kez Service katmanına gönderir', async () => {
      await setup();
      fillValidForm();
      const add = vi.spyOn(service, 'addTransaction');
      const before = service.getAll();
      await submit();
      expect(component.transactionForm.valid).toBe(true);
      expect(errorMessages()).toEqual([]);
      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith({
        description: 'Market alışverişi', amount: 750, type: 'expense', category: 'groceries', date: '2026-12-07',
      });
      expect(service.getAll()).toHaveLength(before.length + 1);
    });

    it('başarısız gönderim sonrası hatalar düzeltilince form gönderilebilir', async () => {
      await setup();
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(add).not.toHaveBeenCalled();
      fillValidForm();
      await render();
      expect(errorMessages()).toEqual([]);
      await submit();
      expect(add).toHaveBeenCalledTimes(1);
    });
  });

  describe('TransactionInput data mapping', () => {
    it('gelir formundan tip uyumlu ve ID içermeyen TransactionInput oluşturur', async () => {
      await setup();
      await changeInput('#description', 'Freelance proje');
      await changeInput('#amount', '1250.50');
      await changeSelect('#type', 'income');
      await changeSelect('#category', 'freelance');
      await changeInput('#date', '2026-12-08');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.valid).toBe(true);
      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith({
        description: 'Freelance proje', amount: 1250.5, type: 'income',
        category: 'freelance', date: '2026-12-08',
      });
      expect(add.mock.calls[0][0]).not.toHaveProperty('id');
    });

    it('gider formunda ondalıklı tutarı ve kategori değerini korur', async () => {
      await setup();
      fillValidForm();
      component.controls.amount.setValue(0.5);
      component.controls.category.setValue('rent');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.valid).toBe(true);
      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith({
        description: 'Market alışverişi', amount: 0.5, type: 'expense',
        category: 'rent', date: '2026-12-07',
      });
      expect(add.mock.calls[0][0]).not.toHaveProperty('id');
    });

    it('gelir türüyle gider kategorisinin gönderilmesini engeller', async () => {
      await setup();
      fillValidForm();
      component.controls.type.setValue('income');
      component.controls.category.setValue('rent');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.hasError('categoryMismatch')).toBe(true);
      expect(errorMessages()).toEqual(['Seçilen kategori işlem türüyle uyumlu değildir.']);
      expect(add).not.toHaveBeenCalled();
    });
  });

  describe('Create Transaction ve Error Handling', () => {
    const fallbackMessage = 'İşlem oluşturulurken hata oluştu.';

    it('başlangıçta submitError null ve kayıt hatası containerı yoktur', async () => {
      await setup();
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
    });

    it('gerçek Service ile iki yeni işlem oluşturur ve artan ID değerleri atar', async () => {
      await setup();
      const before = service.getAll();
      const nextId = before.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      fillValidForm();
      const expense = component.transactionForm.getRawValue();
      await submit();
      component.transactionForm.setValue({
        description: 'Freelance proje', amount: 5000, type: 'income',
        category: 'freelance', date: '2026-12-08',
      });
      const income = component.transactionForm.getRawValue();
      await submit();
      expect(service.getAll()).toHaveLength(before.length + 2);
      expect(service.getById(nextId)).toEqual({ ...expense, id: nextId });
      expect(service.getById(nextId + 1)).toEqual({ ...income, id: nextId + 1 });
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
    });

    it('geçersiz form Service listesini değiştirmez ve alan hatalarını gösterir', async () => {
      await setup();
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(add).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      expect(errorMessages()).toHaveLength(4);
      expect(submitAlert()).toBeNull();
    });

    it('edit modunda geçerli form yeni kayıt oluşturmaz, mevcut kaydı günceller', async () => {
      await setup('2');
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.transactionForm.valid).toBe(true);
      expect(add).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before.map(t => t.id === 2 ? { ...input, id: 2 } : t));
    });

    it('Service Error mesajını Signal ve erişilebilir HTML üzerinde gösterir, veriyi korur', async () => {
      await setup();
      fillValidForm();
      const formBefore = component.transactionForm.getRawValue();
      const before = service.getAll();
      const failure = new Error('Test amaçlı kayıt hatası.');
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const add = vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => { throw failure; });
      await submit();
      expect(add).toHaveBeenCalledTimes(1);
      expect(component.submitError()).toBe(failure.message);
      expect(submitAlert()?.getAttribute('role')).toBe('alert');
      expect(getElement('.transaction-form__submit-error-title').textContent?.trim()).toBe('İşlem kaydedilemedi');
      expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe(failure.message);
      expect(component.transactionForm.getRawValue()).toEqual(formBefore);
      expect(getElement<HTMLInputElement>('#description').value).toBe(formBefore.description);
      expect(getElement<HTMLInputElement>('#amount').value).toBe(String(formBefore.amount));
      expect(getElement<HTMLSelectElement>('#type').value).toBe(formBefore.type);
      expect(getElement<HTMLSelectElement>('#category').value).toBe(formBefore.category);
      expect(getElement<HTMLInputElement>('#date').value).toBe(formBefore.date);
      expect(component.transactionForm.valid).toBe(true);
      expect(errorMessages()).toEqual([]);
      expect(service.getAll()).toEqual(before);
      expect(logError).toHaveBeenCalledWith('İşlem oluşturulurken hata oluştu.', failure);
    });

    it.each([
      { name: 'string', value: 'Test hatası' },
      { name: 'number', value: 500 },
      { name: 'null', value: null },
    ])('Error olmayan $name fırlatıldığında varsayılan mesajı gösterir', async ({ value }) => {
      await setup();
      fillValidForm();
      const before = service.getAll();
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const add = vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => { throw value; });
      await submit();
      expect(add).toHaveBeenCalledTimes(1);
      expect(component.submitError()).toBe(fallbackMessage);
      expect(submitAlert()?.getAttribute('role')).toBe('alert');
      expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe(fallbackMessage);
      expect(service.getAll()).toEqual(before);
      expect(logError).toHaveBeenCalledWith(fallbackMessage, value);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('ilk kayıt hatasından sonra başarılı tekrar gönderim eski hatayı temizler ve tek kayıt oluşturur', async () => {
      await setup();
      fillValidForm();
      const before = service.getAll();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      // Yalnızca ilk çağrı hata verir; sonraki çağrı gerçek Service metodunu çalıştırır.
      const add = vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => { throw new Error('İlk hata'); });
      await submit();
      expect(component.submitError()).toBe('İlk hata');
      expect(submitAlert()).not.toBeNull();
      expect(service.getAll()).toEqual(before);
      await submit();
      expect(add).toHaveBeenCalledTimes(2);
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
      expect(service.getAll()).toHaveLength(before.length + 1);
    });

    it('önceki Service hatası geçersiz formun yeniden gönderiminde de temizlenir', async () => {
      await setup();
      fillValidForm();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => { throw new Error('İlk hata'); });
      await submit();
      expect(submitAlert()).not.toBeNull();
      component.controls.amount.setValue(null);
      await submit();
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
      expect(errorMessages()).toEqual(['İşlem tutarı zorunludur.']);
      expect(add).toHaveBeenCalledTimes(1);
      expect(service.getAll()).toEqual(before);
    });

    it('art arda iki kayıt hatası oluştuğunda yalnızca son mesajı gösterir', async () => {
      await setup();
      fillValidForm();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction')
        .mockImplementationOnce(() => { throw new Error('Birinci hata'); })
        .mockImplementationOnce(() => { throw new Error('İkinci hata'); });
      await submit();
      expect(component.submitError()).toBe('Birinci hata');
      await submit();
      expect(component.submitError()).toBe('İkinci hata');
      expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe('İkinci hata');
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('.transaction-form__submit-error')).toHaveLength(1);
      expect(add).toHaveBeenCalledTimes(2);
      expect(service.getAll()).toEqual(before);
    });
  });
  describe('Router Navigation ve Cancel Button', () => {
    const target = ['/transactions'];

    it('başarılı gider kaydından sonra yalnızca bir kez yönlendirir; kayıt yönlendirmeden önce tamamlanır', async () => {
      await setup();
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const add = vi.spyOn(service, 'addTransaction');
      const navigate = vi.mocked(router.navigate);
      let recordsAtNavigation: ReturnType<TransactionService['getAll']> | undefined;
      navigate.mockImplementationOnce(async () => {
        recordsAtNavigation = service.getAll();
        return true;
      });
      await component.onSubmit();
      expect(add).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(target);
      expect(add.mock.invocationCallOrder[0]).toBeLessThan(navigate.mock.invocationCallOrder[0]);
      expect(recordsAtNavigation).toHaveLength(before.length + 1);
      expect(recordsAtNavigation).toContainEqual({ ...input, id: Math.max(0, ...before.map(t => t.id)) + 1 });
      expect(component.submitError()).toBeNull();
    });

    it('başarılı gelir formu gerçek submit olayıyla listeye yönlendirme ister', async () => {
      await setup();
      component.transactionForm.setValue({
        description: 'Freelance proje', amount: 5000, type: 'income',
        category: 'freelance', date: '2026-12-08',
      });
      const before = service.getAll().length;
      await submit();
      expect(service.getAll()).toHaveLength(before + 1);
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
    });

    it('geçersiz formda kayıt ve yönlendirme yapılmaz', async () => {
      await setup();
      const add = vi.spyOn(service, 'addTransaction');
      const before = service.getAll();
      await component.onSubmit();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      expect(Object.values(component.controls).every(c => c.touched)).toBe(true);
    });

    it('edit modunda yeni kayıt oluşturmaz ve güncelleme tamamlandıktan sonra yönlendirir', async () => {
      await setup('2');
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      const navigate = vi.mocked(router.navigate);
      let recordsAtNavigation: ReturnType<TransactionService['getAll']> | undefined;
      navigate.mockImplementationOnce(async () => {
        recordsAtNavigation = service.getAll();
        return true;
      });
      await component.onSubmit();
      expect(add).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(target);
      expect(update.mock.invocationCallOrder[0]).toBeLessThan(navigate.mock.invocationCallOrder[0]);
      expect(recordsAtNavigation).toEqual(before.map(t => t.id === 2 ? { ...input, id: 2 } : t));
      expect(service.getAll()).toEqual(recordsAtNavigation);
    });

    it('Service hata fırlattığında yönlendirme yapılmaz ve form korunur', async () => {
      await setup();
      fillValidForm();
      const input = component.transactionForm.getRawValue();
      const before = service.getAll();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => {
        throw new Error('Kayıt hatası');
      });
      await component.onSubmit();
      await render();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component.submitError()).toBe('Kayıt hatası');
      expect(submitAlert()?.textContent).toContain('Kayıt hatası');
      expect(component.transactionForm.getRawValue()).toEqual(input);
      expect(service.getAll()).toEqual(before);
    });

    it('navigate false döndürürse kayıt korunur ve yalnızca yönlendirme uyarısı oluşur', async () => {
      await setup();
      fillValidForm();
      const before = service.getAll().length;
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.mocked(router.navigate).mockResolvedValueOnce(false);
      await component.onSubmit();
      await render();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(service.getAll()).toHaveLength(before + 1);
      expect(warn).toHaveBeenCalledWith('İşlem kaydedildi ancak yönlendirme tamamlanamadı.');
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
    });

    it('navigate Promise reject olursa kayıt korunur ve kayıt hatası gösterilmez', async () => {
      await setup();
      fillValidForm();
      const before = service.getAll().length;
      const failure = new Error('Router hatası');
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(router.navigate).mockRejectedValueOnce(failure);
      await expect(component.onSubmit()).resolves.toBeUndefined();
      await render();
      expect(service.getAll()).toHaveLength(before + 1);
      expect(logError).toHaveBeenCalledWith('İşlem kaydedildi ancak yönlendirme sırasında hata oluştu.', failure);
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
    });

    it('İptal butonu gerçek click ile onCancel çağırır, onSubmit çağırmaz', async () => {
      await setup();
      const cancel = vi.spyOn(component, 'onCancel');
      const submitSpy = vi.spyOn(component, 'onSubmit');
      const add = vi.spyOn(service, 'addTransaction');
      getElement<HTMLButtonElement>('.transaction-form__cancel-button').click();
      await render();
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(submitSpy).not.toHaveBeenCalled();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
    });

    it('dolu formda iptal kayıt oluşturmaz ve model değerlerini değiştirmez', async () => {
      await setup();
      fillValidForm();
      const input = component.transactionForm.getRawValue();
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction');
      await component.onCancel();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(add).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      expect(component.transactionForm.getRawValue()).toEqual(input);
    });

    it('boş formda iptal doğrulama mesajlarını tetiklemez ve alanları touched yapmaz', async () => {
      await setup();
      const add = vi.spyOn(service, 'addTransaction');
      expect(component.transactionForm.invalid).toBe(true);
      await component.onCancel();
      await render();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(component.transactionForm.untouched).toBe(true);
      expect(component.transactionForm.pristine).toBe(true);
      expect(errorMessages()).toEqual([]);
      expect(add).not.toHaveBeenCalled();
    });

    it('Service hata mesajı bulunan formda da iptal yönlendirmesi yapılabilir', async () => {
      await setup();
      fillValidForm();
      const before = service.getAll();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const add = vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => {
        throw new Error('Kayıt hatası');
      });
      await component.onSubmit();
      expect(component.submitError()).toBe('Kayıt hatası');
      expect(router.navigate).not.toHaveBeenCalled();
      await component.onCancel();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(add).toHaveBeenCalledTimes(1);
      expect(service.getAll()).toEqual(before);
    });

    it('iptal yönlendirmesi false döndürürse doğru uyarı yazılır ve kayıt oluşmaz', async () => {
      await setup();
      const before = service.getAll();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.mocked(router.navigate).mockResolvedValueOnce(false);
      await component.onCancel();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(warn).toHaveBeenCalledWith('İptal işlemi tamamlanamadı.');
      expect(service.getAll()).toEqual(before);
      expect(component.submitError()).toBeNull();
    });

    it('iptal yönlendirmesi reject olursa doğru hata mesajı yazılır ve kayıt oluşmaz', async () => {
      await setup();
      const before = service.getAll();
      const failure = new Error('Router hatası');
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(router.navigate).mockRejectedValueOnce(failure);
      await expect(component.onCancel()).resolves.toBeUndefined();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(target);
      expect(logError).toHaveBeenCalledWith('İptal işlemi sırasında yönlendirme hatası oluştu.', failure);
      expect(service.getAll()).toEqual(before);
      expect(component.submitError()).toBeNull();
    });
  });

  describe('Route parameter parsing and ID validation', () => {
    it('create modunda raw ve parsed ID null olur', async () => {
      await setup();
      expect(component.transactionId).toBeNull();
      expect(component.parsedTransactionId).toBeNull();
      expect(component.isEditMode).toBe(false);
    });

    it.each([
      ['1', 1],
      ['5', 5],
      ['999', 999],
      ['9007199254740991', Number.MAX_SAFE_INTEGER],
    ] as const)('geçerli route ID ayrıştırılır: %s', async (raw, expected) => {
      await setup(raw);
      expect(component.transactionId).toBe(raw);
      expect(component.parsedTransactionId).toBe(expected);
      expect(component.isEditMode).toBe(true);
      expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Düzenle');
    });

    it.each([
      'abc', '0', '-5', '2.5', '005', '1e3', '0x10', '9007199254740992',
    ])('geçersiz route ID düzenleme modunu değiştirmez: %s', async (raw) => {
      await setup(raw);
      expect(component.transactionId).toBe(raw);
      expect(component.parsedTransactionId).toBeNull();
      expect(component.isEditMode).toBe(true);
      expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Düzenle');
    });

    it('geçersiz edit ID ile geçerli form gönderilse bile yeni kayıt oluşturmaz', async () => {
      await setup('abc');
      fillValidForm();
      expect(component.transactionForm.valid).toBe(true);
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction');
      await component.onSubmit();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
    });
  });

  describe('Load Existing Transaction', () => {
    it('create modunda mevcut işlem yüklenmez ve getById çağrılmaz', async () => {
      const getById = vi.spyOn(TransactionService.prototype, 'getById');
      await setup();
      expect(component.existingTransaction).toBeUndefined();
      expect(getById).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-5', '9007199254740992'])(
      'geçersiz ID ile getById çağrılmaz: %s',
      async (raw) => {
        const getById = vi.spyOn(TransactionService.prototype, 'getById');
        await setup(raw);
        expect(component.isEditMode).toBe(true);
        expect(component.existingTransaction).toBeUndefined();
        expect(getById).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['1', 1, 'income'],
      ['2', 2, 'expense'],
      ['3', 3, 'expense'],
    ] as const)('mevcut işlem doğru sayısal ID ile bir kez yüklenir: %s', async (raw, id, type) => {
      // Constructor çalışmadan önce spy kurulur; gerçek Service metodu çalışmaya devam eder.
      const getById = vi.spyOn(TransactionService.prototype, 'getById');
      await setup(raw);
      const expected = service.getAll().find((transaction) => transaction.id === id);
      expect(expected).toBeDefined();
      expect(getById).toHaveBeenCalledTimes(1);
      expect(getById).toHaveBeenCalledWith(id);
      expect(component.existingTransaction).toEqual(expected);
      expect(component.existingTransaction?.type).toBe(type);
    });

    it.each([
      ['999', 999],
      ['9007199254740991', Number.MAX_SAFE_INTEGER],
    ] as const)('geçerli ancak bulunmayan ID için undefined döner: %s', async (raw, id) => {
      const getById = vi.spyOn(TransactionService.prototype, 'getById');
      await setup(raw);
      expect(component.isEditMode).toBe(true);
      expect(component.parsedTransactionId).toBe(id);
      expect(getById).toHaveBeenCalledTimes(1);
      expect(getById).toHaveBeenCalledWith(id);
      expect(component.existingTransaction).toBeUndefined();
    });

    it('yüklenen nesne Service kaydından bağımsız bir kopyadır', async () => {
      await setup('1');
      const loaded = component.existingTransaction;
      const original = service.getById(1);
      expect(loaded).toBeDefined();
      expect(original).toBeDefined();
      expect(loaded).toEqual(original);
      expect(loaded).not.toBe(original);
      if (loaded === undefined) throw new Error('Mevcut işlem yüklenmedi.');
      loaded.description = 'Yalnızca component kopyasında değişiklik';
      expect(service.getById(1)).toEqual(original);
    });

    it('mevcut işlemin yüklenmesi hiçbir CRUD yazma metodunu çağırmaz', async () => {
      const add = vi.spyOn(TransactionService.prototype, 'addTransaction');
      const update = vi.spyOn(TransactionService.prototype, 'updateTransaction');
      const remove = vi.spyOn(TransactionService.prototype, 'deleteTransaction');
      await setup('2');
      expect(component.existingTransaction?.id).toBe(2);
      expect(add).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
    });
  });

  describe('Form Population', () => {
    it.each(['1', '2', '3'])('mevcut işlemin beş alanını forma aktarır: %s', async (raw) => {
      await setup(raw);
      const transaction = service.getById(Number(raw));
      if (transaction === undefined) throw new Error('Test işlemi bulunamadı.');
      expect(component.transactionForm.getRawValue()).toEqual({
        description: transaction.description,
        amount: transaction.amount,
        type: transaction.type,
        category: transaction.category,
        date: transaction.date,
      });
      expect(component.transactionForm.valid).toBe(true);
      expect(Object.keys(component.controls)).not.toContain('id');
    });

    it.each(['1', '2', '3'])('yüklenen işlem HTML alanlarında ve doğru kategori seçeneklerinde görünür: %s', async (raw) => {
      await setup(raw);
      const transaction = service.getById(Number(raw));
      if (transaction === undefined) throw new Error('Test işlemi bulunamadı.');
      const categories = transaction.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      expect(component.availableCategories()).toEqual(categories);
      expect(categoryOptions()).toEqual(['', ...categories]);
      expect(getElement<HTMLInputElement>('#description').value).toBe(transaction.description);
      expect(getElement<HTMLInputElement>('#amount').valueAsNumber).toBe(transaction.amount);
      expect(getElement<HTMLSelectElement>('#type').value).toBe(transaction.type);
      expect(getElement<HTMLSelectElement>('#category').value).toBe(transaction.category);
      expect(getElement<HTMLInputElement>('#date').value).toBe(transaction.date);
    });

    it.each(['1', '2'])('otomatik doldurma formu pristine ve untouched bırakır: %s', async (raw) => {
      await setup(raw);
      expect(component.transactionForm.valid).toBe(true);
      expect(component.transactionForm.pristine).toBe(true);
      expect(component.transactionForm.untouched).toBe(true);
      expect(Object.values(component.controls).every(control => control.pristine && control.untouched)).toBe(true);
      expect(errorMessages()).toEqual([]);
      expect(component.submitError()).toBeNull();
    });

    it.each([null, 'abc', '999'])('mevcut işlem yoksa varsayılan form değerleri korunur: %s', async (raw) => {
      await setup(raw);
      expect(component.existingTransaction).toBeUndefined();
      expect(component.transactionForm.getRawValue()).toEqual({
        description: '', amount: null, type: 'expense', category: '', date: '',
      });
      expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
      expect(component.transactionForm.invalid).toBe(true);
      expect(component.transactionForm.pristine).toBe(true);
      expect(component.transactionForm.untouched).toBe(true);
      expect(errorMessages()).toEqual([]);
    });

    it('yüklenen gelir işlemi gidere çevrilince kategori temizlenir ve gider seçenekleri gösterilir', async () => {
      await setup('1');
      expect(component.controls.category.value).toBe('salary');
      await changeSelect('#type', 'expense');
      expect(component.controls.category.value).toBe('');
      expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...EXPENSE_CATEGORIES]);
      expect(component.transactionForm.invalid).toBe(true);
      await changeSelect('#category', 'groceries');
      expect(component.transactionForm.valid).toBe(true);
    });

    it('yüklenen gider işlemi gelire çevrilince kategori temizlenir ve gelir seçenekleri gösterilir', async () => {
      await setup('2');
      expect(component.controls.category.value).toBe('groceries');
      await changeSelect('#type', 'income');
      expect(component.controls.category.value).toBe('');
      expect(component.availableCategories()).toEqual(INCOME_CATEGORIES);
      expect(categoryOptions()).toEqual(['', ...INCOME_CATEGORIES]);
      expect(component.transactionForm.invalid).toBe(true);
      await changeSelect('#category', 'salary');
      expect(component.transactionForm.valid).toBe(true);
    });

    it('doldurulan formun düzenlenmesi yüklenen nesneyi ve Service kaydını değiştirmez', async () => {
      await setup('1');
      const original = service.getById(1);
      expect(original).toBeDefined();
      await changeInput('#description', 'Yeni açıklama');
      await changeInput('#amount', '12345');
      expect(component.controls.description.value).toBe('Yeni açıklama');
      expect(component.controls.amount.value).toBe(12345);
      expect(component.transactionForm.dirty).toBe(true);
      expect(component.existingTransaction).toEqual(original);
      expect(service.getById(1)).toEqual(original);
    });

    it('düzenleme formunda değişiklikten sonra iptal Service kayıtlarını korur', async () => {
      await setup('2');
      const before = service.getAll();
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      const remove = vi.spyOn(service, 'deleteTransaction');
      await changeInput('#description', 'İptal edilecek değişiklik');
      await component.onCancel();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
      expect(add).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
    });
  });


  describe('Not Found & Invalid ID Handling', () => {
    it.each([null, '1', '2'])('hata olmayan route için form görünür: %s', async (raw) => {
      await setup(raw);
      const root = fixture.nativeElement as HTMLElement;
      expect(component.loadError()).toBeNull();
      expect(root.querySelector('.transaction-form__load-error')).toBeNull();
      expect(root.querySelector('form.transaction-form__form')).not.toBeNull();
      expect(root.querySelector('button[type="submit"]')).not.toBeNull();
      expect(component.isEditMode).toBe(raw !== null);
      if (raw === null) {
        expect(root.querySelector('.transaction-form__edit-info')).toBeNull();
        expect(component.transactionForm.invalid).toBe(true);
      } else {
        expect(root.querySelector('.transaction-form__edit-info')).not.toBeNull();
        expect(component.transactionForm.valid).toBe(true);
      }
    });

    it.each(['abc', '0', '-5', '005', '9007199254740992'])(
      'geçersiz ID için doğru hata ekranını gösterir ve formu DOM dışında tutar: %s',
      async (raw) => {
        await setup(raw);
        const root = fixture.nativeElement as HTMLElement;
        expect(component.loadError()).toBe('invalid-id');
        expect(component.isEditMode).toBe(true);
        expect(component.parsedTransactionId).toBeNull();
        expect(component.existingTransaction).toBeUndefined();
        expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Düzenle');
        const alert = getElement('.transaction-form__load-error--invalid');
        expect(alert.getAttribute('role')).toBe('alert');
        expect(alert.querySelector('.transaction-form__load-error-icon')?.getAttribute('aria-hidden')).toBe('true');
        expect(alert.querySelector('.transaction-form__load-error-title')?.textContent?.trim()).toBe("Geçersiz İşlem ID'si");
        expect(alert.querySelector('.transaction-form__load-error-message')?.textContent?.trim()).toBe("Girilen işlem ID'si geçerli bir pozitif tam sayı değildir.");
        expect(root.querySelector('.transaction-form__load-error--not-found')).toBeNull();
        expect(root.querySelector('form')).toBeNull();
        expect(root.querySelector('button[type="submit"]')).toBeNull();
        expect(root.querySelector('.transaction-form__edit-info')).toBeNull();
      },
    );

    it.each(['999', '9007199254740991'])(
      'geçerli ancak bulunamayan ID için doğru hata ekranını gösterir: %s',
      async (raw) => {
        await setup(raw);
        const root = fixture.nativeElement as HTMLElement;
        expect(component.loadError()).toBe('not-found');
        expect(component.parsedTransactionId).toBe(Number(raw));
        expect(component.existingTransaction).toBeUndefined();
        expect(getElement('.page__title').textContent?.trim()).toBe('İşlem Düzenle');
        const alert = getElement('.transaction-form__load-error--not-found');
        expect(alert.getAttribute('role')).toBe('alert');
        expect(alert.querySelector('.transaction-form__load-error-icon')?.getAttribute('aria-hidden')).toBe('true');
        expect(alert.querySelector('.transaction-form__load-error-title')?.textContent?.trim()).toBe('İşlem Bulunamadı');
        expect(alert.querySelector('.transaction-form__load-error-message')?.textContent?.trim()).toBe('Düzenlemek istediğiniz işlem mevcut değil veya silinmiş olabilir.');
        expect(root.querySelector('.transaction-form__load-error--invalid')).toBeNull();
        expect(root.querySelector('form')).toBeNull();
        expect(root.querySelector('button[type="submit"]')).toBeNull();
        expect(root.querySelector('.transaction-form__edit-info')).toBeNull();
      },
    );

    it.each(['abc', '999'])('hata ekranındaki geri dönüş butonu gerçek click ile listeye yönlendirir: %s', async (raw) => {
      await setup(raw);
      const before = service.getAll();
      const cancel = vi.spyOn(component, 'onCancel');
      const submitSpy = vi.spyOn(component, 'onSubmit');
      const button = getElement<HTMLButtonElement>('.transaction-form__back-button');
      expect(button.type).toBe('button');
      expect(button.textContent?.trim()).toBe('İşlemlerime Dön');
      button.click();
      await render();
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(submitSpy).not.toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
      expect(service.getAll()).toEqual(before);
    });

    it.each(['abc', '999'])('yükleme hatasında geçersiz form gönderimi touched durumunu değiştirmez: %s', async (raw) => {
      await setup(raw);
      const originalError = component.loadError();
      const before = service.getAll();
      const touch = vi.spyOn(component.transactionForm, 'markAllAsTouched');
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      const remove = vi.spyOn(service, 'deleteTransaction');
      expect(originalError).not.toBeNull();
      expect(component.transactionForm.invalid).toBe(true);
      await component.onSubmit();
      expect(touch).not.toHaveBeenCalled();
      expect(component.transactionForm.untouched).toBe(true);
      expect(component.loadError()).toBe(originalError);
      expect(add).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
    });

    it.each(['abc', '999'])('yükleme hatasında geçerli programatik form da kaydedilmez: %s', async (raw) => {
      await setup(raw);
      const originalError = component.loadError();
      const before = service.getAll();
      fillValidForm();
      expect(component.transactionForm.valid).toBe(true);
      component.submitError.set('Önceki kayıt hatası');
      const getRaw = vi.spyOn(component.transactionForm, 'getRawValue');
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      const remove = vi.spyOn(service, 'deleteTransaction');
      await component.onSubmit();
      expect(getRaw).not.toHaveBeenCalled();
      expect(component.loadError()).toBe(originalError);
      expect(component.submitError()).toBe('Önceki kayıt hatası');
      expect(add).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
    });
  });

  describe('Create & Update Mode Management - Regression', () => {
    it.each(['null-amount', 'empty-category', 'incompatible-category'] as const)(
      'mapping null döndürürse Service ve Router çağrılmaz: %s',
      async (scenario) => {
        await setup();
        fillValidForm();
        const before = service.getAll();
        const raw = component.transactionForm.getRawValue();
        // Normal validator kontrollerinden bağımsız olarak mapping guard yolunu sınar.
        // Form geçerli kalır; yalnızca bir sonraki getRawValue sonucu kontrollü değiştirilir.
        const mappingData = scenario === 'null-amount'
          ? { ...raw, amount: null }
          : scenario === 'empty-category'
            ? { ...raw, category: '' as const }
            : { ...raw, category: 'salary' as const };
        const getRaw = vi.spyOn(component.transactionForm, 'getRawValue')
          .mockReturnValueOnce(mappingData);
        const add = vi.spyOn(service, 'addTransaction');
        const update = vi.spyOn(service, 'updateTransaction');
        const remove = vi.spyOn(service, 'deleteTransaction');
        expect(component.transactionForm.valid).toBe(true);
        await component.onSubmit();
        expect(getRaw).toHaveBeenCalledTimes(1);
        expect(add).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
        expect(remove).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
        expect(service.getAll()).toEqual(before);
        expect(component.submitError()).toBeNull();
      },
    );

    it('create modunda ortak mapping çalışır ve yalnızca addTransaction çağrılır', async () => {
      await setup();
      fillValidForm();
      const input = component.transactionForm.getRawValue();
      const before = service.getAll();
      const getRaw = vi.spyOn(component.transactionForm, 'getRawValue');
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      expect(component.isEditMode).toBe(false);
      await component.onSubmit();
      expect(getRaw).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith(input);
      expect(update).not.toHaveBeenCalled();
      expect(service.getAll()).toHaveLength(before.length + 1);
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
      expect(component.submitError()).toBeNull();
    });

    it('edit modunda ortak mapping çalışır ve yalnızca updateTransaction çağrılır', async () => {
      await setup('2');
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const getRaw = vi.spyOn(component.transactionForm, 'getRawValue');
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      expect(component.isEditMode).toBe(true);
      expect(component.transactionForm.valid).toBe(true);
      await component.onSubmit();
      expect(getRaw).toHaveBeenCalledTimes(1);
      expect(add).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(2, input);
      expect(update.mock.calls[0][1]).not.toHaveProperty('id');
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
      expect(service.getAll()).toEqual(before.map(t => t.id === 2 ? { ...input, id: 2 } : t));
      expect(component.submitError()).toBeNull();
    });
  });

  describe('Update Transaction - gerçek güncelleme ve hata yönetimi', () => {
    const missingMessage = 'Güncellenecek işlem bulunamadı.';
    const fallbackMessage = 'İşlem güncellenirken hata oluştu.';

    it.each(['1', '2'])('gerçek form submit ile mevcut işlem alanlarını ve ID değerini koruyarak günceller: %s', async (raw) => {
      await setup(raw);
      const id = Number(raw);
      const before = service.getAll();
      const original = service.getById(id);
      const add = vi.spyOn(service, 'addTransaction');
      const update = vi.spyOn(service, 'updateTransaction');
      await changeInput('#description', 'Güncellenmiş işlem');
      await changeInput('#amount', '41250.50');
      await changeInput('#date', '2026-12-08');
      const input = component.transactionForm.getRawValue();
      await submit();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(id, input);
      expect(add).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before.map(t => t.id === id ? { ...input, id } : t));
      expect(service.getById(id)).toEqual({ ...input, id });
      expect(component.existingTransaction).toEqual(original);
      expect(component.submitError()).toBeNull();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
    });

    it.each([
      { id: '2', type: 'income', category: 'freelance' },
      { id: '1', type: 'expense', category: 'groceries' },
    ] as const)('işlem türü değiştiğinde eski kategori temizlenir ve yeni tür kaydedilir: $type', async ({ id, type, category }) => {
      await setup(id);
      const before = service.getAll();
      const update = vi.spyOn(service, 'updateTransaction');
      const add = vi.spyOn(service, 'addTransaction');
      await changeSelect('#type', type);
      expect(component.controls.category.value).toBe('');
      expect(component.availableCategories()).toEqual(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);
      await changeSelect('#category', category);
      expect(component.transactionForm.valid).toBe(true);
      const input = component.transactionForm.getRawValue();
      await submit();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(Number(id), input);
      expect(add).not.toHaveBeenCalled();
      expect(service.getById(Number(id))).toEqual({ ...input, id: Number(id), type, category });
      expect(service.getAll()).toHaveLength(before.length);
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
    });

    it.each(['amount', 'description', 'date', 'category'] as const)('edit modunda geçersiz form alanı güncellemeyi engeller: %s', async (field) => {
      await setup('2');
      const before = service.getAll();
      const update = vi.spyOn(service, 'updateTransaction');
      const add = vi.spyOn(service, 'addTransaction');
      switch (field) {
        case 'amount': component.controls.amount.setValue(-500); break;
        case 'description': component.controls.description.setValue(''); break;
        case 'date': component.controls.date.setValue('2026-02-30'); break;
        case 'category': component.controls.category.setValue('salary'); break;
      }
      expect(component.transactionForm.invalid).toBe(true);
      await submit();
      expect(Object.values(component.controls).every(control => control.touched)).toBe(true);
      expect(errorMessages().length).toBeGreaterThan(0);
      expect(update).not.toHaveBeenCalled();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      expect(component.submitError()).toBeNull();
    });

    it('form açıldıktan sonra kayıt gerçekten silinirse undefined sonucu yönetilir', async () => {
      await setup('2');
      const original = service.getById(2);
      expect(original).toBeDefined();
      expect(service.deleteTransaction(2)).toBe(true);
      const before = service.getAll();
      await changeInput('#description', 'Silinen kayıt için değişiklik');
      const input = component.transactionForm.getRawValue();
      const update = vi.spyOn(service, 'updateTransaction');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(2, input);
      expect(update.mock.results[0].value).toBeUndefined();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component.submitError()).toBe(missingMessage);
      expect(component.loadError()).toBeNull();
      expect(submitAlert()?.getAttribute('role')).toBe('alert');
      expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe(missingMessage);
      expect(getElement<HTMLInputElement>('#description').value).toBe(input.description);
      expect(component.transactionForm.getRawValue()).toEqual(input);
      expect(service.getById(2)).toBeUndefined();
      expect(service.getAll()).toEqual(before);
    });

    it('Service Error fırlatırsa gerçek mesaj gösterilir ve form korunur', async () => {
      await setup('1');
      await changeInput('#amount', '42000');
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const failure = new Error('Test güncelleme hatası.');
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const update = vi.spyOn(service, 'updateTransaction').mockImplementationOnce(() => { throw failure; });
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith(1, input);
      expect(add).not.toHaveBeenCalled();
      expect(component.submitError()).toBe(failure.message);
      expect(submitAlert()?.getAttribute('role')).toBe('alert');
      expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe(failure.message);
      expect(logError).toHaveBeenCalledWith(fallbackMessage, failure);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component.transactionForm.getRawValue()).toEqual(input);
      expect(getElement<HTMLInputElement>('#amount').value).toBe('42000');
      expect(service.getAll()).toEqual(before);
    });

    it.each([{ name: 'string', value: 'Hata' }, { name: 'number', value: 500 }, { name: 'null', value: null }])(
      'Error olmayan $name fırlatıldığında Update Mode genel mesajı gösterilir', async ({ value }) => {
        await setup('2');
        const before = service.getAll();
        const input = component.transactionForm.getRawValue();
        const update = vi.spyOn(service, 'updateTransaction').mockImplementationOnce(() => { throw value; });
        const add = vi.spyOn(service, 'addTransaction');
        const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
        await submit();
        expect(update).toHaveBeenCalledTimes(1);
        expect(update).toHaveBeenCalledWith(2, input);
        expect(add).not.toHaveBeenCalled();
        expect(component.submitError()).toBe(fallbackMessage);
        expect(getElement('.transaction-form__submit-error-message').textContent?.trim()).toBe(fallbackMessage);
        expect(logError).toHaveBeenCalledWith(fallbackMessage, value);
        expect(router.navigate).not.toHaveBeenCalled();
        expect(service.getAll()).toEqual(before);
      },
    );

    it('ilk güncelleme hatasından sonra tekrar gönderim başarılıysa hata temizlenir', async () => {
      await setup('2');
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const update = vi.spyOn(service, 'updateTransaction').mockImplementationOnce(() => { throw new Error('İlk güncelleme hatası'); });
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(component.submitError()).toBe('İlk güncelleme hatası');
      expect(router.navigate).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      await submit();
      expect(update).toHaveBeenCalledTimes(2);
      expect(add).not.toHaveBeenCalled();
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
      expect(service.getAll()).toEqual(before.map(t => t.id === 2 ? { ...input, id: 2 } : t));
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
    });

    it.each(['false', 'reject'] as const)('başarılı güncelleme yönlendirme hatasında da korunur: %s', async (scenario) => {
      await setup('2');
      fillValidForm();
      const before = service.getAll();
      const input = component.transactionForm.getRawValue();
      const failure = new Error('Router hatası');
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      if (scenario === 'false') vi.mocked(router.navigate).mockResolvedValueOnce(false);
      else vi.mocked(router.navigate).mockRejectedValueOnce(failure);
      await expect(component.onSubmit()).resolves.toBeUndefined();
      await render();
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/transactions']);
      expect(service.getAll()).toEqual(before.map(t => t.id === 2 ? { ...input, id: 2 } : t));
      expect(component.submitError()).toBeNull();
      expect(submitAlert()).toBeNull();
      if (scenario === 'false') expect(warn).toHaveBeenCalledWith('İşlem kaydedildi ancak yönlendirme tamamlanamadı.');
      else expect(logError).toHaveBeenCalledWith('İşlem kaydedildi ancak yönlendirme sırasında hata oluştu.', failure);
    });
  });
  describe('Validation Modal & Success Toast integration', () => {
    it('create formunda kapalı hata modalı doğru başlık ve açıklama ile hazırdır', async () => {
      await setup();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      expect(dialog.open).toBe(false);
      expect(dialog.getAttribute('data-type')).toBe('error');
      expect(getElement('.modal__title').textContent?.trim()).toBe('İşlem kaydedilemedi!');
      expect(getElement('.modal__message').textContent?.trim()).toBe('Formda eksik veya hatalı bilgiler bulunuyor. Lütfen ilgili alanları kontrol ederek tekrar deneyiniz.');
      expect(dialog.querySelector('.modal__cancel-button')).toBeNull();
      expect(dialog.closest('form')).toBeNull();
      expect((fixture.nativeElement as HTMLElement).querySelector('.transaction-form__validation-alert')).toBeNull();
    });

    it('geçersiz create submit modalı açar; kayıt, toast ve yönlendirme yapmaz', async () => {
      await setup();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      const add = vi.spyOn(service, 'addTransaction');
      await submit();
      expect(dialog.open).toBe(true);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
      expect(errorMessages()).toContain('İşlem açıklaması zorunludur.');
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(toastService.notification()).toBeNull();
    });

    it('geçersiz edit submit modalı açar ve güncellemeyi engeller', async () => {
      await setup('2');
      component.controls.amount.setValue(0);
      const update = vi.spyOn(service, 'updateTransaction');
      await submit();
      expect(getElement<HTMLDialogElement>('dialog.modal').open).toBe(true);
      expect(update).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(toastService.notification()).toBeNull();
    });

    it('Tamam modalı kapatır, alan hataları kalır ve form tekrar gönderilebilir', async () => {
      await setup();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      await submit();
      getElement<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(dialog.open).toBe(false);
      expect(errorMessages()).toContain('İşlem açıklaması zorunludur.');
      await submit();
      expect(dialog.open).toBe(true);
      expect(dialog.showModal).toHaveBeenCalledTimes(2);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('native cancel event modalı kapatır ve hataları korur', async () => {
      await setup();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      await submit();
      const event = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(event);
      await render();
      expect(event.defaultPrevented).toBe(true);
      expect(dialog.open).toBe(false);
      expect(errorMessages()).toContain('İşlem açıklaması zorunludur.');
      expect(toastService.notification()).toBeNull();
    });

    it('modal zaten açıkken tekrar geçersiz submit ikinci showModal çağrısı yapmaz', async () => {
      await setup();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      await component.onSubmit();
      await component.onSubmit();
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
    });

    it.each(['abc', '999'])('yükleme hatasında modal oluşturulmaz ve toast gösterilmez: %s', async (id) => {
      await setup(id);
      expect((fixture.nativeElement as HTMLElement).querySelector('app-modal')).toBeNull();
      await component.onSubmit();
      expect(toastService.notification()).toBeNull();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it.each([
      { id: null, message: 'Yeni işlem kaydınız oluşturuldu.' },
      { id: '2', message: 'İşlem kaydınız başarıyla güncellendi.' },
    ])('başarılı create/edit kaydı yönlendirmeden önce doğru toast gösterir: $id', async ({ id, message }) => {
      await setup(id);
      fillValidForm();
      const dialog = getElement<HTMLDialogElement>('dialog.modal');
      const success = vi.spyOn(toastService, 'success');
      await submit();
      expect(success).toHaveBeenCalledTimes(1);
      expect(success).toHaveBeenCalledWith(message);
      expect(success.mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(router.navigate).mock.invocationCallOrder[0]);
      expect(toastService.notification()).toEqual({ type: 'success', title: 'İşlem başarılı!', message });
      expect(dialog.showModal).not.toHaveBeenCalled();
      expect(dialog.open).toBe(false);
    });

    it.each([null, '2'])('service hata verirse başarı toastı gösterilmez: %s', async (id) => {
      await setup(id);
      fillValidForm();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      if (id === null) vi.spyOn(service, 'addTransaction').mockImplementationOnce(() => { throw new Error('Test hatası'); });
      else vi.spyOn(service, 'updateTransaction').mockImplementationOnce(() => { throw new Error('Test hatası'); });
      await submit();
      expect(component.submitError()).toBe('Test hatası');
      expect(toastService.notification()).toBeNull();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('bulunamayan güncelleme kaydı başarı toastı oluşturmaz', async () => {
      await setup('2');
      service.deleteTransaction(2);
      await submit();
      expect(component.submitError()).toBe('Güncellenecek işlem bulunamadı.');
      expect(toastService.notification()).toBeNull();
    });

    it('geçerli kayıt sonrası yönlendirme başarısız olsa da başarı bildirimi kaydı doğru yansıtır', async () => {
      await setup();
      fillValidForm();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.mocked(router.navigate).mockResolvedValueOnce(false);
      await submit();
      expect(toastService.notification()?.type).toBe('success');
      expect(component.submitError()).toBeNull();
    });

    it('form componenti yok edildiğinde root toast bildirimi kaybolmaz', async () => {
      await setup();
      fillValidForm();
      await submit();
      fixture.destroy();
      expect(toastService.notification()?.message).toBe('Yeni işlem kaydınız oluşturuldu.');
    });
  });
});

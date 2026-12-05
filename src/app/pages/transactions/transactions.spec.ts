import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import { Transactions } from './transactions';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../../models/transaction.model';

describe('Transactions', () => {
  let component: Transactions;
  let fixture: ComponentFixture<Transactions>;
  let compiled: HTMLElement;

  // Her testten önce yeni bir component oluşturulur.
  // Böylece testler birbirlerinin durumlarından etkilenmez.
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Transactions],
    }).compileComponents();

    fixture = TestBed.createComponent(Transactions);
    component = fixture.componentInstance;
    compiled = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  // COMPONENT CREATION TEST
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // COMPONENT LOGIC TESTS
  // UT-01: Component başlangıç durumunu kontrol eder.
  it('should initialize with all transactions and no active filters', () => {
    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions).toHaveLength(12);
    expect(component.availableCategories).toHaveLength(15);
    expect(component.hasActiveFilters).toBe(false);
  });

  // UT-02: Yalnızca gelir işlemlerinin getirildiğini kontrol eder.
  it('should filter income transactions', () => {
    // Act
    component.onTypeChange('income');

    // Assert
    expect(component.selectedType()).toBe('income');
    expect(component.filteredTransactions).toHaveLength(4);

    expect(
      component.filteredTransactions.every((transaction) => transaction.type === 'income'),
    ).toBe(true);

    // Filtreleme kaynak diziyi değiştirmemeli.
    expect(component.transactions).toHaveLength(12);
  });

  // UT-03: Yalnızca gider işlemlerinin getirildiğini kontrol eder.
  it('should filter expense transactions', () => {
    component.onTypeChange('expense');

    expect(component.selectedType()).toBe('expense');
    expect(component.filteredTransactions).toHaveLength(8);

    expect(
      component.filteredTransactions.every((transaction) => transaction.type === 'expense'),
    ).toBe(true);

    expect(component.transactions).toHaveLength(12);
  });

  // UT-04: İşlem türü seçilmeden kategori filtrelemesini kontrol eder.
  it('should filter transactions by category only', () => {
    component.onCategoryChange('salary');

    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('salary');
    expect(component.filteredTransactions).toHaveLength(3);

    expect(
      component.filteredTransactions.every((transaction) => transaction.category === 'salary'),
    ).toBe(true);
  });

  // UT-05: İşlem türü ve kategori filtrelerinin birlikte doğru çalıştığını kontrol eder.
  it('should filter transactions by type and category', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('rent');

    expect(component.filteredTransactions).toHaveLength(2);

    expect(
      component.filteredTransactions.every(
        (transaction) => transaction.type === 'expense' && transaction.category === 'rent',
      ),
    ).toBe(true);

    expect(component.transactions).toHaveLength(12);
  });

  // UT-06: Geçerli bir kategori seçilmesine rağmen eşleşen işlem bulunmadığı durumu kontrol eder.
  it('should return an empty array when no transactions match', () => {
    component.onTypeChange('income');
    component.onCategoryChange('investment');

    expect(component.selectedCategory()).toBe('investment');
    expect(component.filteredTransactions).toEqual([]);
    expect(component.transactions).toHaveLength(12);
  });

  // UT-07: İşlem türüne bağlı kategori seçeneklerini kontrol eder.
  it('should return available categories based on selected type', () => {
    // Başlangıç: Bütün kategoriler
    expect(component.availableCategories).toEqual([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]);

    expect(component.availableCategories).toHaveLength(15);

    // Yalnızca gelir kategorileri
    component.onTypeChange('income');

    expect(component.availableCategories).toEqual(INCOME_CATEGORIES);
    expect(component.availableCategories).toHaveLength(5);
    expect(component.availableCategories).not.toContain('rent');

    // Yalnızca gider kategorileri
    component.onTypeChange('expense');

    expect(component.availableCategories).toEqual(EXPENSE_CATEGORIES);
    expect(component.availableCategories).toHaveLength(10);
    expect(component.availableCategories).not.toContain('salary');

    // Tekrar bütün kategoriler
    component.onTypeChange('all');

    expect(component.availableCategories).toHaveLength(15);
  });

  // BUSINESS RULE TESTS
  // UT-08: Geçersiz işlem türünün kabul edilmediğini kontrol eder.
  it('should reject an invalid transaction type', () => {
    // Arrange
    component.onTypeChange('income');
    component.onCategoryChange('salary');

    // Act
    component.onTypeChange('invalid-type');

    // Assert
    expect(component.selectedType()).toBe('income');
    expect(component.selectedCategory()).toBe('salary');
    expect(component.filteredTransactions).toHaveLength(3);
  });

  // UT-09: Geçersiz kategori değerinin kabul edilmediğini kontrol eder.
  it('should reject an invalid transaction category', () => {
    component.onCategoryChange('salary');

    component.onCategoryChange('invalid-category');

    expect(component.selectedCategory()).toBe('salary');
    expect(component.filteredTransactions).toHaveLength(3);
  });

  // UT-10: İşlem türüyle uyumsuz bir kategorinin seçilmesine izin verilmediğini kontrol eder.
  it('should reject categories incompatible with selected type', () => {
    component.onTypeChange('income');
    component.onCategoryChange('salary');

    // rent bir gider kategorisidir.
    component.onCategoryChange('rent');

    expect(component.selectedCategory()).toBe('salary');

    component.onTypeChange('expense');
    component.onCategoryChange('rent');

    // salary bir gelir kategorisidir.
    component.onCategoryChange('salary');

    expect(component.selectedCategory()).toBe('rent');
  });

  // UT-11: İşlem türü değiştiğinde geçersiz hale gelen  kategori seçiminin sıfırlandığını kontrol eder.
  it('should reset incompatible category when transaction type changes', () => {
    component.onTypeChange('income');
    component.onCategoryChange('salary');

    expect(component.selectedCategory()).toBe('salary');

    component.onTypeChange('expense');

    expect(component.selectedType()).toBe('expense');
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions).toHaveLength(8);

    // Tersi durumda da aynı kural geçerli olmalı.
    component.onCategoryChange('rent');
    component.onTypeChange('income');

    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions).toHaveLength(4);
  });

  // UT-12: İşlem türü değişse bile geçerliliğini koruyan kategori seçiminin silinmediğini kontrol eder.
  it('should preserve compatible category when transaction type changes', () => {
    component.onCategoryChange('salary');
    component.onTypeChange('income');

    expect(component.selectedCategory()).toBe('salary');
    expect(component.filteredTransactions).toHaveLength(3);

    component.onTypeChange('all');

    expect(component.selectedCategory()).toBe('salary');
    expect(component.filteredTransactions).toHaveLength(3);
  });

  // ACTIVE FILTER AND RESET TESTS
  // UT-13: Tek veya iki filtre aktif olduğunda hasActiveFilters getter'ının doğru çalışmasını kontrol eder.
  it('should correctly detect active filters', () => {
    // Hiçbir filtre aktif değil.
    expect(component.hasActiveFilters).toBe(false);

    // Yalnızca işlem türü aktif.
    component.onTypeChange('income');

    expect(component.hasActiveFilters).toBe(true);
    component.resetFilters();

    // Yalnızca kategori aktif.
    component.onCategoryChange('salary');

    expect(component.hasActiveFilters).toBe(true);

    // Her iki filtre aktif.
    component.onTypeChange('income');

    expect(component.hasActiveFilters).toBe(true);

    // Bütün filtreler temizlendi.
    component.resetFilters();

    expect(component.hasActiveFilters).toBe(false);
  });

  // UT-14: Filtrelerin başlangıç durumuna döndüğünü ve kaynak işlem dizisinin değişmediğini kontrol eder.
  it('should reset all filters without modifying transactions', () => {
    const originalTransactions = structuredClone(component.transactions);

    component.onTypeChange('expense');
    component.onCategoryChange('rent');

    expect(component.filteredTransactions).toHaveLength(2);

    component.resetFilters();

    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');
    expect(component.hasActiveFilters).toBe(false);
    expect(component.availableCategories).toHaveLength(15);
    expect(component.filteredTransactions).toHaveLength(12);

    expect(component.transactions).toEqual(originalTransactions);
  });

  // DOM HELPER FUNCTIONS
  // HTML üzerinden bir select elementine erişir.
  function getSelect(selector: string): HTMLSelectElement {
    const select = compiled.querySelector<HTMLSelectElement>(selector);

    if (!select) {
      throw new Error(`Select element not found: ${selector}`);
    }

    return select;
  }

  // Kullanıcının dropdown üzerinden seçim yapmasını simüle eder.
  async function changeSelect(selector: string, value: string): Promise<void> {
    const select = getSelect(selector);

    select.value = value;

    // Gerçek kullanıcı etkileşimindeki change event'ini tetikler.
    select.dispatchEvent(new Event('change', { bubbles: true }));

    fixture.detectChanges();
    await fixture.whenStable();
  }

  // HTML üzerindeki bir butona tıklanmasını simüle eder.
  async function clickButton(selector: string): Promise<void> {
    const button = compiled.querySelector<HTMLButtonElement>(selector);

    if (!button) {
      throw new Error(`Button not found: ${selector}`);
    }

    button.click();

    fixture.detectChanges();
    await fixture.whenStable();
  }

  // DOM TESTS
  // DOM-01: Sayfanın ilk açılışındaki HTML çıktısını kontrol eder.
  it('should render all transactions initially without reset button', () => {
    const cards = compiled.querySelectorAll('app-transaction-card');

    const resetButton = compiled.querySelector('.transactions__reset-button');

    const resultCount = compiled.querySelector('.transactions__result-count');

    expect(cards).toHaveLength(12);
    expect(resetButton).toBeNull();
    expect(resultCount?.textContent).toContain('12 işlem bulundu.');

    expect(getSelect('#transaction-type-filter').value).toBe('all');

    expect(getSelect('#transaction-category-filter').value).toBe('all');
  });

  // DOM-02: Dropdown üzerinden filtre değiştirildiğinde HTML çıktısının güncellendiğini kontrol eder.
  it('should update transaction cards and categories on dropdown change', async () => {
    // Kullanıcı gelir türünü seçiyor.
    await changeSelect('#transaction-type-filter', 'income');

    expect(component.selectedType()).toBe('income');

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(4);

    const categorySelect = getSelect('#transaction-category-filter');

    // 5 gelir kategorisi + Tüm kategoriler seçeneği
    expect(categorySelect.options).toHaveLength(6);

    const optionValues = Array.from(categorySelect.options).map((option) => option.value);

    expect(optionValues).toContain('salary');
    expect(optionValues).not.toContain('rent');

    // Kullanıcı maaş kategorisini seçiyor.
    await changeSelect('#transaction-category-filter', 'salary');

    expect(component.selectedCategory()).toBe('salary');

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(3);

    expect(compiled.querySelector('.transactions__result-count')?.textContent).toContain(
      '3 işlem bulundu.',
    );

    // Kullanıcı gelirden gider türüne geçiyor.
    await changeSelect('#transaction-type-filter', 'expense');

    expect(component.selectedCategory()).toBe('all');

    expect(getSelect('#transaction-category-filter').value).toBe('all');

    expect(getSelect('#transaction-category-filter').options).toHaveLength(11);

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(8);
  });

  // DOM-03: Sonuç bulunmadığında Empty State'in doğru görüntülendiğini kontrol eder.
  it('should display empty state when no transactions match', async () => {
    await changeSelect('#transaction-type-filter', 'income');

    await changeSelect('#transaction-category-filter', 'investment');

    const cards = compiled.querySelectorAll('app-transaction-card');

    const emptyState = compiled.querySelector('.transactions__empty');

    const emptyTitle = compiled.querySelector('.transactions__empty-title');

    expect(cards).toHaveLength(0);
    expect(emptyState).not.toBeNull();
    expect(emptyTitle?.textContent).toContain('İşlem bulunamadı');

    expect(compiled.querySelector('.transactions__result-count')?.textContent).toContain(
      '0 işlem bulundu.',
    );

    expect(compiled.querySelector('.transactions__empty-button')).not.toBeNull();
  });

  // DOM-04: Hem filtre panelindeki hem de Empty State içerisindeki temizleme butonlarını kontrol eder.
  it('should reset filters through both reset buttons', async () => {
    // Filtre panelindeki butonu test et.
    await changeSelect('#transaction-type-filter', 'expense');

    await changeSelect('#transaction-category-filter', 'rent');

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(2);

    await clickButton('.transactions__reset-button');

    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(12);

    expect(compiled.querySelector('.transactions__reset-button')).toBeNull();

    // Empty State içerisindeki butonu test et.
    await changeSelect('#transaction-type-filter', 'income');

    await changeSelect('#transaction-category-filter', 'investment');

    expect(compiled.querySelector('.transactions__empty')).not.toBeNull();

    await clickButton('.transactions__empty-button');

    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');

    expect(getSelect('#transaction-type-filter').value).toBe('all');

    expect(getSelect('#transaction-category-filter').value).toBe('all');

    expect(getSelect('#transaction-category-filter').options).toHaveLength(16);

    expect(compiled.querySelectorAll('app-transaction-card')).toHaveLength(12);

    expect(compiled.querySelector('.transactions__empty')).toBeNull();

    expect(compiled.querySelector('.transactions__reset-button')).toBeNull();
  });
});

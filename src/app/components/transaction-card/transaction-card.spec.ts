import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TransactionCard } from './transaction-card';
import { type Transaction } from '../../models/transaction.model';

registerLocaleData(localeTr);


describe('TransactionCard', () => {
  let fixture: ComponentFixture<TransactionCard>;
  let component: TransactionCard;

  const income: Transaction = {
    id: 1, description: 'Aralık maaşı', amount: 35000,
    type: 'income', category: 'salary', date: '2026-12-01',
  };
  const expense: Transaction = {
    id: 2, description: 'Market alışverişi', amount: 1250,
    type: 'expense', category: 'groceries', date: '2026-12-02',
  };

  function editButton(): HTMLButtonElement {
    const button = (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.transaction-card__edit-button');
    if (!button) throw new Error('Düzenle butonu bulunamadı.');
    return button;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TransactionCard] }).compileComponents();
    fixture = TestBed.createComponent(TransactionCard);
    component = fixture.componentInstance;
    // Required signal input doğrudan atanmaz; Angular üzerinden güncellenir.
    fixture.componentRef.setInput('transaction', income);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  function displayedText(selector: string): string {
    return (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim() ?? '';
  }

  it('renders a Turkish income category and a formatted positive amount', () => {
    expect(displayedText('.transaction-card__category')).toBe('Maaş');
    expect(displayedText('.transaction-card__amount')).toBe('+35.000,00 ₺');
  });

  it('renders a Turkish expense category and a formatted negative sign', () => {
    fixture.componentRef.setInput('transaction', expense);
    fixture.detectChanges();
    expect(displayedText('.transaction-card__category')).toBe('Market');
    expect(displayedText('.transaction-card__amount')).toBe('−1.250,00 ₺');
  });

  it('updates both pipe outputs when the required input changes', () => {
    fixture.componentRef.setInput('transaction', { ...expense, category: 'food', amount: 42.5 });
    fixture.detectChanges();
    expect(displayedText('.transaction-card__category')).toBe('Yeme İçme');
    expect(displayedText('.transaction-card__amount')).toBe('−42,50 ₺');
  });

  it('renders a readable Turkish date and preserves the ISO datetime attribute', () => {
    expect(displayedText('.transaction-card__date')).toBe('01 Aralık 2026');
    const dateElement = (fixture.nativeElement as HTMLElement).querySelector('time');
    expect(dateElement?.getAttribute('datetime')).toBe(income.date);
    expect(component.transaction().date).toBe(income.date);
  });

  it('updates the formatted date when the transaction input changes', () => {
    fixture.componentRef.setInput('transaction', expense);
    fixture.detectChanges();
    expect(displayedText('.transaction-card__date')).toBe('02 Aralık 2026');
    expect((fixture.nativeElement as HTMLElement).querySelector('time')?.getAttribute('datetime')).toBe(expense.date);
  });

  it('preserves raw numeric amount and category in the signal input', () => {
    expect(component.transaction().amount).toBe(35000);
    expect(component.transaction().category).toBe('salary');
  });
  it('should render an enabled edit button with type button', () => {
    expect(editButton().textContent?.trim()).toBe('Düzenle');
    expect(editButton().type).toBe('button');
    expect(editButton().disabled).toBe(false);
  });

  it('should emit the numeric transaction ID when onEdit is called', () => {
    const listener = vi.fn();
    const subscription = component.editRequested.subscribe(listener);
    try {
      component.onEdit();
      expect(listener).toHaveBeenCalledExactlyOnceWith(1);
    } finally {
      subscription.unsubscribe();
    }
  });

  it('should emit the income ID when its edit button is clicked', () => {
    const listener = vi.fn();
    const subscription = component.editRequested.subscribe(listener);
    try {
      editButton().click();
      expect(listener).toHaveBeenCalledExactlyOnceWith(income.id);
    } finally {
      subscription.unsubscribe();
    }
  });

  it('should emit the expense ID when its edit button is clicked', () => {
    fixture.componentRef.setInput('transaction', expense);
    fixture.detectChanges();
    const listener = vi.fn();
    const subscription = component.editRequested.subscribe(listener);
    try {
      editButton().click();
      expect(listener).toHaveBeenCalledExactlyOnceWith(expense.id);
    } finally {
      subscription.unsubscribe();
    }
  });

  it('should emit the latest ID after the input changes', () => {
    const listener = vi.fn();
    const subscription = component.editRequested.subscribe(listener);
    try {
      editButton().click();
      fixture.componentRef.setInput('transaction', expense);
      fixture.detectChanges();
      editButton().click();
      expect(listener.mock.calls).toEqual([[income.id], [expense.id]]);
    } finally {
      subscription.unsubscribe();
    }
  });

  // Delete output: önceki edit testleri korunur.
  function deleteButton(): HTMLButtonElement {
    const button = (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.transaction-card__delete-button');
    if (!button) throw new Error('Sil butonu bulunamadı.');
    return button;
  }

  it('should render an enabled delete button with type button', () => {
    expect(deleteButton().textContent?.trim()).toBe('Sil');
    expect(deleteButton().type).toBe('button');
    expect(deleteButton().disabled).toBe(false);
  });

  it('should emit the ID when onDelete is called', () => {
    const listener = vi.fn();
    const subscription = component.deleteRequested.subscribe(listener);
    try {
      component.onDelete();
      expect(listener).toHaveBeenCalledExactlyOnceWith(income.id);
    } finally { subscription.unsubscribe(); }
  });

  it('should emit the income ID when its delete button is clicked', () => {
    const listener = vi.fn();
    const subscription = component.deleteRequested.subscribe(listener);
    try {
      deleteButton().click();
      expect(listener).toHaveBeenCalledExactlyOnceWith(income.id);
    } finally { subscription.unsubscribe(); }
  });

  it('should emit the expense ID when its delete button is clicked', () => {
    fixture.componentRef.setInput('transaction', expense);
    fixture.detectChanges();
    const listener = vi.fn();
    const subscription = component.deleteRequested.subscribe(listener);
    try {
      deleteButton().click();
      expect(listener).toHaveBeenCalledExactlyOnceWith(expense.id);
    } finally { subscription.unsubscribe(); }
  });

  it('should emit the latest ID after the input changes', () => {
    const listener = vi.fn();
    const subscription = component.deleteRequested.subscribe(listener);
    try {
      deleteButton().click();
      fixture.componentRef.setInput('transaction', expense);
      fixture.detectChanges();
      deleteButton().click();
      expect(listener.mock.calls).toEqual([[income.id], [expense.id]]);
    } finally { subscription.unsubscribe(); }
  });

  it('should keep edit and delete outputs independent', () => {
    const edit = vi.fn();
    const remove = vi.fn();
    const editSubscription = component.editRequested.subscribe(edit);
    const deleteSubscription = component.deleteRequested.subscribe(remove);
    try {
      deleteButton().click();
      expect(remove).toHaveBeenCalledExactlyOnceWith(income.id);
      expect(edit).not.toHaveBeenCalled();
      editButton().click();
      expect(edit).toHaveBeenCalledExactlyOnceWith(income.id);
      expect(remove).toHaveBeenCalledTimes(1);
    } finally {
      editSubscription.unsubscribe();
      deleteSubscription.unsubscribe();
    }
  });
});

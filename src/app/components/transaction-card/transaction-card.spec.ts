import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TransactionCard } from './transaction-card';
import { MOCK_TRANSACTIONS } from '../../data/mock-transactions';

describe('TransactionCard', () => {
  let component: TransactionCard;
  let fixture: ComponentFixture<TransactionCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransactionCard],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('transaction', MOCK_TRANSACTIONS[0]);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

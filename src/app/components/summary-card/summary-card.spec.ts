import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LucideTarget, LucideWallet } from '@lucide/angular';
import { SummaryCard, type SummaryCardColor } from './summary-card';

describe('SummaryCard', () => {
  let component: SummaryCard;
  let fixture: ComponentFixture<SummaryCard>;
  const colors: SummaryCardColor[] = ['blue', 'green', 'red', 'purple', 'orange'];

  function element<T extends Element = HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }
  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SummaryCard] }).compileComponents();
    fixture = TestBed.createComponent(SummaryCard);
    component = fixture.componentInstance;
    // Required signal inputs must be supplied before the first render.
    fixture.componentRef.setInput('title', 'Toplam Hedef');
    fixture.componentRef.setInput('value', 3);
    fixture.componentRef.setInput('icon', LucideTarget);
    await render();
  });

  it('should create', () => expect(component).toBeTruthy());
  it('should expose supplied signal inputs', () => {
    expect(component.title()).toBe('Toplam Hedef');
    expect(component.value()).toBe(3);
    expect(component.icon()).toBe(LucideTarget);
  });
  it('should render title and numeric value', () => {
    expect(element('.summary-card__title').textContent?.trim()).toBe('Toplam Hedef');
    expect(element('.summary-card__value').textContent?.trim()).toBe('3');
  });
  it('should default to blue without color input', () => {
    expect(component.color()).toBe('blue');
    expect(element('article.summary-card').getAttribute('data-color')).toBe('blue');
  });
  it.each(colors)('should render the %s color variant', async color => {
    fixture.componentRef.setInput('color', color);
    await render();
    expect(component.color()).toBe(color);
    expect(element('article.summary-card').getAttribute('data-color')).toBe(color);
  });
  it.each([0, 42, '38.000 ₺', '1 / 3', '-500 ₺'])('should display value %s without formatting it again', async value => {
    fixture.componentRef.setInput('value', value);
    await render();
    expect(element('.summary-card__value').textContent?.trim()).toBe(String(value));
  });
  it('should update the title and value reactively', async () => {
    fixture.componentRef.setInput('title', 'Toplam Birikim');
    fixture.componentRef.setInput('value', '50.000 ₺');
    await render();
    expect(element('.summary-card__title').textContent?.trim()).toBe('Toplam Birikim');
    expect(element('.summary-card__value').textContent?.trim()).toBe('50.000 ₺');
  });
  it('should render a decorative SVG icon with requested size', () => {
    const svg = element<SVGElement>('.summary-card__icon svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('width')).toBe('24');
    expect(svg.getAttribute('height')).toBe('24');
    expect(svg.children.length).toBeGreaterThan(0);
  });
  it('should update dynamic icon when its input changes', async () => {
    const before = element<SVGElement>('.summary-card__icon svg').innerHTML;
    fixture.componentRef.setInput('icon', LucideWallet);
    await render();
    expect(component.icon()).toBe(LucideWallet);
    expect(element<SVGElement>('.summary-card__icon svg').innerHTML).not.toBe(before);
  });
  it('should display supplied text as text rather than markup', async () => {
    fixture.componentRef.setInput('title', '<strong>Hedef</strong>');
    await render();
    expect(element('.summary-card__title').textContent).toBe('<strong>Hedef</strong>');
    expect(element('.summary-card__title').querySelector('strong')).toBeNull();
  });
});

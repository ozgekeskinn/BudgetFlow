import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MainLayout } from './main-layout';
import { provideRouter } from '@angular/router';
import { afterEach } from 'vitest';
import { STORAGE_KEYS } from '../../constants/storage-keys';

describe('MainLayout', () => {
  let component: MainLayout;
  let fixture: ComponentFixture<MainLayout>;
  let originalAttribute: string | null;

  beforeEach(async () => {
    originalAttribute = document.documentElement.getAttribute('data-theme');
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MainLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    if (originalAttribute === null) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', originalAttribute);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

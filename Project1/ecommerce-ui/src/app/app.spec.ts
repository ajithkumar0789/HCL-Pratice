import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  it('renders the catalog navigation', async () => {
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const screen: HTMLElement = fixture.nativeElement;
    expect(screen.querySelector('h1')?.textContent).toContain('E-Commerce Management System');
    expect(screen.querySelector('a[href="/category"]')?.textContent).toContain('Categories');
    expect(screen.querySelector('a[href="/product"]')?.textContent).toContain('Products');
  });
});

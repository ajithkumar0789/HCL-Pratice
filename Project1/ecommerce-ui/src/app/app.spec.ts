import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';

describe('App', () => {
  it('renders the catalog navigation', async () => {
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([]), provideHttpClient()] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const screen: HTMLElement = fixture.nativeElement;
    expect(screen.querySelector('h1')?.textContent).toContain('E-Commerce Management System');
    expect(screen.querySelector('a[href="/login"]')?.textContent).toContain('Sign in');
    expect(screen.querySelector('a[href="/register"]')?.textContent).toContain('Register');
  });
});

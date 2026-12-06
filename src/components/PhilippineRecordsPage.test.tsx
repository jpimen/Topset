// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PhilippineRecordsPage } from './PhilippineRecordsPage';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('PhilippineRecordsPage', () => {
  it('shows only Philippine national sources and embeds the selected source', () => {
    act(() => root.render(createElement(PhilippineRecordsPage)));
    const categories = host.querySelector('nav[aria-label="Philippine record categories"]');
    expect(host.querySelector('h1')?.textContent).toBe('Powerlifting records');
    expect(categories?.textContent).toContain('Classic / Raw');
    expect(categories?.textContent).toContain('Equipped');
    expect(categories?.textContent).not.toContain('Asian');
    expect(categories?.textContent).not.toContain('World');
    expect(host.querySelector<HTMLIFrameElement>('iframe')?.src).toContain('pubhtml');

    const equipped = [...host.querySelectorAll<HTMLButtonElement>('nav button')]
      .find((button) => button.textContent?.includes('Equipped'));
    act(() => equipped?.click());
    expect(host.querySelector<HTMLIFrameElement>('iframe')?.src).toContain('/preview');
    expect(host.querySelector<HTMLAnchorElement>('a[href*="/edit"]')).not.toBeNull();
  });

  it('reloads the selected source when refresh is requested', () => {
    act(() => root.render(createElement(PhilippineRecordsPage)));
    const before = host.querySelector('iframe');
    const refresh = [...host.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.trim() === 'Refresh records');
    act(() => refresh?.click());
    expect(host.querySelector('iframe')).not.toBe(before);
  });
});
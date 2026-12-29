import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Pager } from './pager';

describe('Pager', () => {
  let fixture: ComponentFixture<Pager>;
  let emitted: number[];

  async function render(pageIndex: number, total: number | undefined): Promise<void> {
    fixture = TestBed.createComponent(Pager);
    fixture.componentRef.setInput('pageIndex', pageIndex);
    fixture.componentRef.setInput('pageSize', 12);
    fixture.componentRef.setInput('total', total);
    emitted = [];
    fixture.componentInstance.pageChange.subscribe((index) => emitted.push(index));
    await fixture.whenStable();
  }

  function range(): string {
    return fixture.nativeElement.querySelector('[role=status]').textContent;
  }

  function button(label: string): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    return buttons.find((b) => b.textContent.trim() === label)!;
  }

  function isDisabled(label: string): boolean {
    return button(label).getAttribute('aria-disabled') === 'true';
  }

  it.each([
    {
      name: 'first page',
      pageIndex: 0,
      total: 30,
      text: '1 a 12 de 30',
      previous: false,
      next: true,
    },
    {
      name: 'middle page',
      pageIndex: 1,
      total: 30,
      text: '13 a 24 de 30',
      previous: true,
      next: true,
    },
    {
      name: 'last page',
      pageIndex: 2,
      total: 30,
      text: '25 a 30 de 30',
      previous: true,
      next: false,
    },
    {
      name: 'full last page',
      pageIndex: 1,
      total: 24,
      text: '13 a 24 de 24',
      previous: true,
      next: false,
    },
    {
      name: 'single page',
      pageIndex: 0,
      total: 5,
      text: '1 a 5 de 5',
      previous: false,
      next: false,
    },
    { name: 'no items', pageIndex: 0, total: 0, text: '0 de 0', previous: false, next: false },
    {
      name: 'no items beyond the end',
      pageIndex: 3,
      total: 0,
      text: '0 de 0',
      previous: false,
      next: false,
    },
    {
      name: 'unknown total',
      pageIndex: 2,
      total: undefined,
      text: '',
      previous: false,
      next: false,
    },
  ])('$name: shows "$text"', async ({ pageIndex, total, text, previous, next }) => {
    await render(pageIndex, total);

    expect(range()).toBe(text);
    expect(isDisabled('Anterior')).toBe(!previous);
    expect(isDisabled('Siguiente')).toBe(!next);
  });

  it('emits the index of the adjacent pages', async () => {
    await render(1, 30);
    button('Anterior').click();
    button('Siguiente').click();

    expect(emitted).toEqual([0, 2]);
  });

  it('goes back to the last page with items from a page beyond the end', async () => {
    await render(98, 30);
    expect(range()).toBe('0 de 30');
    expect(isDisabled('Siguiente')).toBe(true);
    button('Anterior').click();

    expect(emitted).toEqual([2]);
  });

  it('ignores clicks on disabled buttons', async () => {
    await render(0, 0);
    button('Anterior').click();
    button('Siguiente').click();

    expect(emitted).toEqual([]);
  });

  it('keeps the focus on a button that becomes disabled', async () => {
    await render(1, 30);
    button('Siguiente').focus();
    fixture.componentRef.setInput('pageIndex', 2);
    await fixture.whenStable();

    expect(isDisabled('Siguiente')).toBe(true);
    expect(button('Siguiente').disabled).toBe(false);
    expect(document.activeElement).toBe(button('Siguiente'));
  });
});

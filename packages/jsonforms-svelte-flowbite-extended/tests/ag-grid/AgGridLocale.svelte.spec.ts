import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import { flowbiteCells, flowbiteRenderers } from '@chobantonov/jsonforms-svelte-flowbite';
import { flowbiteExtendedCells, flowbiteExtendedRenderers } from '../../src/lib';
import type { GridApi, GridReadyEvent } from 'ag-grid-community';
import type { AgGridWrappedRow } from '@chobantonov/jsonforms-svelte-extended';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { page } from 'vite-plus/test/browser';
import messages from '../../../jsonforms-svelte-renderer-common/src/lib/locale/messages.js';
import '../../../jsonforms-svelte-flowbite/tests/test.css';

afterEach(cleanup);
const schema = {
  type: 'array',
  items: { type: 'object', properties: { name: { type: 'string' }, notes: { type: 'string' } } },
};
const registries = {
  renderers: [...flowbiteExtendedRenderers, ...flowbiteRenderers],
  cells: [...flowbiteExtendedCells, ...flowbiteCells],
};
it('retranslates the short child notice and counts only when enabled', async () => {
  const data = [{ name: 'x' }];
  const hostError = {
    instancePath: '/0/name',
    schemaPath: '#/host',
    keyword: 'host',
    params: {},
    message: 'Host fallback',
  };
  const view = await render(JsonForms, {
    props: {
      data,
      additionalErrors: [hostError],
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: { name: { type: 'string', minLength: 3, title: 'Name' } },
        },
      },
      uischema: {
        type: 'Control',
        scope: '#',
        options: {
          variant: 'ag-grid',
          showValidationIndicator: true,
          showValidationIndicatorCount: true,
        },
      },
      ...registries,
      i18n: {
        locale: 'en',
        translateError: (error: { keyword: string }) =>
          error.keyword === 'host' ? 'Host English' : 'Document English',
      },
    },
  });
  const notice = () => view.container.querySelector<HTMLElement>('[data-array-summary]');
  await expect
    .poll(() => notice()?.querySelector('[data-array-summary-message]')?.textContent?.trim())
    .toBe('2 errors in items.');
  expect(notice()?.textContent).not.toContain('Document English');
  expect(notice()?.textContent).not.toContain('Host English');
  expect(document.querySelector('[data-error-summary]')).toBeNull();
  await view.rerender({
    i18n: {
      locale: 'bg',
      translateError: (error: { keyword: string }) =>
        error.keyword === 'host' ? 'Грешка от сървъра' : 'Грешка в документа',
    },
  });
  await expect
    .poll(() => notice()?.querySelector('[data-array-summary-message]')?.textContent?.trim())
    .toBe('2 грешки в елементите.');
  await view.rerender({ validationMode: 'ValidateAndHide' });
  await expect
    .poll(() => notice()?.querySelector('[data-array-summary-message]')?.textContent?.trim())
    .toBe('1 грешка в елементите.');
  await view.rerender({ validationMode: 'NoValidation' });
  expect(notice()?.querySelector('[data-array-summary-message]')?.textContent?.trim()).toBe(
    '1 грешка в елементите.',
  );
  await view.rerender({ additionalErrors: [] });
  await expect.poll(notice).toBeNull();
  expect(data).toEqual([{ name: 'x' }]);
});

it('refreshes native grid messages without losing sorting, filtering, paging, widths or selection', async () => {
  let api: GridApi<AgGridWrappedRow> | undefined;
  const onchange = vi.fn();
  const onGridReady = (event: GridReadyEvent<AgGridWrappedRow>) => {
    api = event.api;
  };
  const control = (native: Record<string, unknown> = {}) => ({
    type: 'Control',
    scope: '#',
    options: {
      variant: 'ag-grid',
      pagination: { pageSize: 2, pageSizeOptions: [2, 4] },
      agGridOptions: { onGridReady, defaultColDef: { filter: 'agTextColumnFilter' }, ...native },
    },
  });
  const data = Array.from({ length: 12 }, (_, index) => ({
    name: `Name ${String(index).padStart(2, '0')}`,
    notes: 'Preserved',
  }));
  const view = await render(JsonForms, {
    props: {
      schema,
      data,
      uischema: control(),
      ...registries,
      onchange,
      i18n: {
        locale: 'en',
        translate: (key, fallback) => (fallback === 'Name' ? 'English name' : (fallback ?? key)),
      },
    },
  });
  await vi.waitFor(() => expect(api?.getDisplayedRowCount()).toBe(12));
  expect(api!.getColumn('name')!.getColDef().headerName).toBe('English name');
  api!.applyColumnState({ state: [{ colId: 'name', sort: 'desc', width: 260 }] });
  api!.setFilterModel({ name: { filterType: 'text', type: 'contains', filter: 'Name' } });
  api!.getDisplayedRowAtIndex(0)!.setSelected(true);
  api!.paginationGoToPage(2);
  const originalApi = api!;
  const selectedKey = api!.getSelectedNodes()[0].data!.key;
  onchange.mockClear();
  await view.rerender({
    i18n: {
      locale: 'bg',
      translate: (key, fallback) => (fallback === 'Name' ? 'Българско име' : (fallback ?? key)),
    },
  });
  await vi.waitFor(() =>
    expect(view.container.querySelector('[aria-label="Следваща страница"]')).not.toBeNull(),
  );
  await vi.waitFor(() => expect(api !== originalApi && !api?.isDestroyed()).toBe(true));
  expect(originalApi.isDestroyed()).toBe(true);
  expect(api!.getColumn('name')!.getColDef().headerName).toBe('Българско име');
  expect(api!.paginationGetCurrentPage()).toBe(2);
  expect(api!.getColumn('name')!.getActualWidth()).toBe(260);
  expect(api!.getColumn('name')!.getSort()).toBe('desc');
  expect(api!.getFilterModel()).toEqual({
    name: { filterType: 'text', type: 'contains', filter: 'Name' },
  });
  expect(api!.getSelectedNodes().map((node) => node.data!.key)).toEqual([selectedKey]);
  expect(api!.getDisplayedRowAtIndex(0)!.data!.value).toEqual(data[11]);
  expect(onchange).not.toHaveBeenCalled();
  await view.rerender({
    i18n: {
      locale: 'fr',
      translate: (key, fallback) => (key === 'agGrid.nextPage' ? 'Suivant' : (fallback ?? key)),
    },
  });
  await vi.waitFor(() =>
    expect(view.container.querySelector('[aria-label="Suivant"]')).not.toBeNull(),
  );
  await view.rerender({
    uischema: control({ localeText: { nextPage: 'Native next', pageSizeSelectorLabel: '' } }),
  });
  await vi.waitFor(() =>
    expect(view.container.querySelector('[aria-label="Native next"]')).not.toBeNull(),
  );
  expect(view.container.querySelector('.ag-paging-page-size .ag-label')?.textContent).toBe('');
});

it('keeps an isolated row draft open during a language change and refreshes after Apply', async () => {
  let api: GridApi<AgGridWrappedRow> | undefined;
  const onchange = vi.fn();
  const view = await render(JsonForms, {
    props: {
      schema,
      data: [{ name: 'Ada', notes: 'Original' }],
      ...registries,
      onchange,
      i18n: { locale: 'en' },
      uischema: {
        type: 'Control',
        scope: '#',
        options: {
          variant: 'ag-grid',
          columnDefs: [{ field: 'name' }],
          rowDetail: {
            presentation: 'dialog',
            detail: { type: 'Control', scope: '#/properties/notes', label: 'Notes' },
          },
          agGridOptions: {
            onGridReady: (event: GridReadyEvent<AgGridWrappedRow>) => {
              api = event.api;
            },
          },
        },
      },
    },
  });
  await vi.waitFor(() => expect(api?.getDisplayedRowCount()).toBe(1));
  const originalApi = api!;
  await page
    .getByRole('button', {
      name: messages.en['collection.editRowDetails'].replace('{index}', '1'),
      exact: true,
    })
    .click();
  const notes = page.getByRole('textbox', { name: 'Notes', exact: true });
  await notes.fill('Kept draft');
  await view.rerender({ i18n: { locale: 'bg' } });
  await expect
    .element(page.getByRole('button', { name: messages.bg['composite.apply'], exact: true }))
    .toBeVisible();
  await expect.element(notes).toHaveValue('Kept draft');
  expect(originalApi.isDestroyed()).toBe(false);
  await page.getByRole('button', { name: messages.bg['composite.apply'], exact: true }).click();
  await vi.waitFor(() => expect(api !== originalApi && !api?.isDestroyed()).toBe(true));
  expect(originalApi.isDestroyed()).toBe(true);
  await vi.waitFor(() =>
    expect(api!.getDisplayedRowAtIndex(0)?.data?.value).toEqual({
      name: 'Ada',
      notes: 'Kept draft',
    }),
  );
  expect(onchange.mock.lastCall?.[0].data).toEqual([{ name: 'Ada', notes: 'Kept draft' }]);
});

it('defers native grid localization until an invalid numeric cell draft is corrected', async () => {
  let api: GridApi<AgGridWrappedRow> | undefined;
  const view = await render(JsonForms, {
    props: {
      schema: {
        type: 'array',
        items: { type: 'object', properties: { amount: { type: 'integer' } } },
      },
      data: [{ amount: 2 }],
      ...registries,
      i18n: { locale: 'en' },
      uischema: {
        type: 'Control',
        scope: '#',
        options: {
          variant: 'ag-grid',
          agGridOptions: {
            onGridReady: (event: GridReadyEvent<AgGridWrappedRow>) => {
              api = event.api;
            },
          },
        },
      },
    },
  });
  await vi.waitFor(() => expect(api?.getDisplayedRowCount()).toBe(1));
  const originalApi = api!;
  const input = view.container.querySelector<HTMLInputElement>('.ag-cell[col-id="amount"] input')!;
  await page.elementLocator(input).fill('2.5');
  await vi.waitFor(() => expect(input.getAttribute('aria-invalid')).toBe('true'));
  await view.rerender({ i18n: { locale: 'bg' } });
  expect(originalApi.isDestroyed()).toBe(false);
  expect(input.isConnected).toBe(true);
  expect(input.value).toBe('2.5');
  expect(api!.getDisplayedRowAtIndex(0)!.data!.value).toEqual({ amount: 2 });
  await page.elementLocator(input).fill('3');
  await vi.waitFor(() => expect(api !== originalApi && !api?.isDestroyed()).toBe(true));
  expect(api!.getDisplayedRowAtIndex(0)!.data!.value).toEqual({ amount: 3 });
  expect(view.container.querySelector('[aria-label="Следваща страница"]')).not.toBeNull();
});

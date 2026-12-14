import { describe, expect, it } from 'vite-plus/test';
import {
  buttonRendererEntry,
  colorControlRendererEntry,
  cronControlRendererEntry,
  durationControlRendererEntry,
  extendedControlRenderers,
  fileControlRendererEntry,
  nullControlRendererEntry,
  monacoControlRendererEntry,
  skeletonAgGridArrayRendererEntry,
  signatureControlRendererEntry,
} from '../src/lib';
import {
  extendedLayoutRenderers,
  linkRendererEntry,
  markupLabelRendererEntry,
  slotRendererEntry,
  splitLayoutRendererEntry,
  templateLayoutRendererEntry,
  nativeTemplateLayoutRendererEntry,
  templateRendererEntry,
} from '../src/lib/layouts';
import { skeletonExtendedRenderers } from '../src/lib/renderers';

describe('renderers exports', () => {
  it('re-exports control and layout entries via skeletonExtendedRenderers', () => {
    expect(skeletonExtendedRenderers).toHaveLength(16);
    expect(skeletonExtendedRenderers).toContain(linkRendererEntry);
    expect(skeletonExtendedRenderers).toContain(markupLabelRendererEntry);
    expect(skeletonExtendedRenderers).toContain(buttonRendererEntry);
    expect(skeletonExtendedRenderers).toContain(colorControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(cronControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(durationControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(signatureControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(fileControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(monacoControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(nullControlRendererEntry);
    expect(skeletonExtendedRenderers).toContain(skeletonAgGridArrayRendererEntry);
    expect(skeletonExtendedRenderers).toContain(splitLayoutRendererEntry);
    expect(skeletonExtendedRenderers).toContain(templateLayoutRendererEntry);
    expect(skeletonExtendedRenderers).toContain(nativeTemplateLayoutRendererEntry);
    expect(skeletonExtendedRenderers).toContain(templateRendererEntry);
    expect(skeletonExtendedRenderers).toContain(slotRendererEntry);
    expect(skeletonExtendedRenderers).toEqual([
      ...extendedControlRenderers,
      ...extendedLayoutRenderers,
    ]);
  });
});

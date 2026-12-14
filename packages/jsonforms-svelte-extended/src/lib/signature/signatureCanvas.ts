const fallbackWidth = 640;
export const signatureHeight = 240;

const defaultInk = '#182230';
const pngPrefix = 'data:image/png;base64,';
const pngHeader = '\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR';
const maxEncodedLength = 2 * 1024 * 1024;
const maxPixels = 4 * 1024 * 1024;
const maxDimension = 4096;

export function signatureCanvasSize(displayWidth: number) {
  const width = displayWidth || fallbackWidth;
  const scale = Math.min(1, maxDimension / width);
  return {
    width: Math.round(width * scale),
    height: Math.max(1, Math.round(signatureHeight * scale)),
  };
}

export function isSignatureImage(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    value.length > maxEncodedLength ||
    !value.startsWith(pngPrefix)
  ) {
    return false;
  }
  const payload = value.slice(pngPrefix.length);
  if (payload.length < 44 || payload.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) {
    return false;
  }
  const header = atob(payload.slice(0, 32));
  if (!header.startsWith(pngHeader)) return false;
  const bytes = Uint8Array.from(header, (character) => character.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  return (
    width > 0 &&
    height > 0 &&
    width <= maxDimension &&
    height <= maxDimension &&
    width * height <= maxPixels
  );
}

/** Treat only small transparent images made of default ink as a themeable silhouette. */
export function hasDefaultSignatureInk(image: HTMLImageElement): boolean {
  const { naturalWidth: width, naturalHeight: height } = image;
  if (!width || !height || width > maxDimension || height > signatureHeight) {
    return false;
  }
  try {
    const canvas = image.ownerDocument.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return false;
    context.drawImage(image, 0, 0);
    let hasInk = false;
    let hasTransparency = false;
    const pixels = context.getImageData(0, 0, width, height).data;
    const red = parseInt(defaultInk.slice(1, 3), 16);
    const green = parseInt(defaultInk.slice(3, 5), 16);
    const blue = parseInt(defaultInk.slice(5, 7), 16);
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3];
      if (alpha === 0) {
        hasTransparency = true;
        continue;
      }
      // Repeated antialiasing and premultiplication can round edge colors.
      const tolerance = 4 * 255;
      if (
        Math.abs(pixels[i] - red) * alpha > tolerance ||
        Math.abs(pixels[i + 1] - green) * alpha > tolerance ||
        Math.abs(pixels[i + 2] - blue) * alpha > tolerance
      ) {
        return false;
      }
      hasInk = true;
    }
    return hasInk && hasTransparency;
  } catch {
    return false;
  }
}

export interface SignaturePen {
  color: string;
  width: number;
  background?: string;
  themedInk: boolean;
}

function opaqueColor(value: unknown): string | undefined {
  return typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)
    ? value
    : undefined;
}

export function resolveSignaturePen(options: Record<string, unknown>): SignaturePen {
  const color = opaqueColor(options.signaturePenColor);
  const background = opaqueColor(options.signatureBackgroundColor);
  const width = options.signatureStrokeWidth;
  return {
    color: color ?? defaultInk,
    width: typeof width === 'number' && width >= 1 && width <= 12 ? width : 3,
    background,
    themedInk: !color && !background,
  };
}

interface Point {
  x: number;
  y: number;
}

/** A fixed backing store preserves the drawing when CSS resizes the surface. */
export function mountSignatureCanvas(
  canvas: HTMLCanvasElement,
  canDraw: () => boolean,
  onInk: (hasInk: boolean) => void,
  pen: SignaturePen,
) {
  let context: CanvasRenderingContext2D | null;
  try {
    context = canvas.getContext('2d');
  } catch {
    context = null;
  }
  if (!context) return undefined;
  const drawing = context;
  drawing.fillStyle = pen.color;
  drawing.strokeStyle = pen.color;
  drawing.lineWidth = (pen.width * canvas.height) / signatureHeight;
  drawing.lineCap = 'round';
  let pointer: number | undefined;
  let last: Point | undefined;
  let end: Point | undefined;

  function point(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return undefined;
    return {
      x: ((event.clientX - bounds.left) * canvas.width) / bounds.width,
      y: ((event.clientY - bounds.top) * canvas.height) / bounds.height,
    };
  }

  function start(event: PointerEvent) {
    if (pointer !== undefined || event.button !== 0 || !canDraw()) return;
    const next = point(event);
    if (!next) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    last = end = next;
    drawing.beginPath();
    drawing.arc(next.x, next.y, drawing.lineWidth / 2, 0, Math.PI * 2);
    drawing.fill();
    onInk(true);
  }

  function move(event: PointerEvent) {
    if (pointer !== event.pointerId || !canDraw()) return;
    const samples = event.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event]) {
      const next = point(sample);
      if (!next || !last || !end || (next.x === last.x && next.y === last.y)) continue;
      const midpoint = { x: (last.x + next.x) / 2, y: (last.y + next.y) / 2 };
      drawing.beginPath();
      drawing.moveTo(end.x, end.y);
      drawing.quadraticCurveTo(last.x, last.y, midpoint.x, midpoint.y);
      drawing.stroke();
      end = midpoint;
      last = next;
    }
  }

  function stop() {
    const captured = pointer;
    pointer = undefined;
    last = end = undefined;
    if (captured !== undefined && canvas.hasPointerCapture(captured)) {
      canvas.releasePointerCapture(captured);
    }
  }

  function finish(event: PointerEvent) {
    if (pointer !== event.pointerId) return;
    if (last && end && (last.x !== end.x || last.y !== end.y)) {
      drawing.beginPath();
      drawing.moveTo(end.x, end.y);
      drawing.lineTo(last.x, last.y);
      drawing.stroke();
    }
    stop();
  }

  function lift(event: PointerEvent) {
    move(event);
    finish(event);
  }

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('lostpointercapture', finish);

  return {
    clear() {
      stop();
      drawing.clearRect(0, 0, canvas.width, canvas.height);
      onInk(false);
    },
    exportImage() {
      if (!pen.background) return canvas.toDataURL('image/png');
      const image = canvas.ownerDocument.createElement('canvas');
      image.width = canvas.width;
      image.height = canvas.height;
      const output = image.getContext('2d');
      if (!output) throw new Error('Cannot composite signature background');
      output.fillStyle = pen.background;
      output.fillRect(0, 0, image.width, image.height);
      output.drawImage(canvas, 0, 0);
      return image.toDataURL('image/png');
    },
    dispose() {
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', lift);
      canvas.removeEventListener('pointercancel', finish);
      canvas.removeEventListener('lostpointercapture', finish);
      stop();
    },
  };
}

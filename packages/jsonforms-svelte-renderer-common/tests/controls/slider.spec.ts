import { createAjv } from '@jsonforms/core';
import { expect, it } from 'vite-plus/test';
import { sliderState } from '../../src/lib/controls/slider.ts';

it('uses zero-based multiples and exclusive bounds without binary rounding', () => {
  const profile = sliderState({ type: 'number', minimum: 0.1, maximum: 0.6, multipleOf: 0.2 }, 0.3);
  expect([profile.minimum, profile.maximum, profile.step, profile.position]).toEqual([
    0.2, 0.6, 0.2, 0.4,
  ]);
  expect(profile.invalid).toBe(true);
  expect(profile.accepts(0.3)).toBe(false);
  expect(profile.accepts(0.6)).toBe(true);
  const exclusive = sliderState(
    { type: 'number', exclusiveMinimum: -0.4, exclusiveMaximum: 0.4, multipleOf: 0.2 },
    0,
  );
  expect([exclusive.minimum, exclusive.maximum]).toEqual([-0.2, 0.2]);
});
it('intersects fractional multiples with integer values', () => {
  const profile = sliderState({ type: 'integer', minimum: 1, maximum: 10, multipleOf: 1.5 }, 3);
  expect([profile.minimum, profile.maximum, profile.step]).toEqual([3, 9, 3]);
  expect(profile.accepts(4.5)).toBe(false);
});
it('distinguishes missing, zero, null and numeric strings without committing defaults', () => {
  const schema = { type: 'number', minimum: 0, maximum: 10, default: 5 };
  expect(sliderState(schema, undefined)).toMatchObject({
    missing: true,
    invalid: false,
    position: 5,
  });
  expect(sliderState(schema, 0)).toMatchObject({ missing: false, invalid: false, position: 0 });
  for (const value of ['2', null, false, {}, 20])
    expect(sliderState(schema, value).invalid).toBe(true);
});
it('rejects unusable grids and unsupported numeric representation', () => {
  expect(sliderState({ minimum: 1, maximum: 1.5, multipleOf: 2 }, undefined).usable).toBe(false);
  expect(sliderState({ minimum: 0, maximum: 10, multipleOf: 0 }, undefined).usable).toBe(false);
  expect(sliderState({ minimum: 0, maximum: 1e20 }, undefined).usable).toBe(false);
  expect(sliderState({ minimum: 1, maximum: 2, multipleOf: 1e-20 }, undefined).usable).toBe(false);
});

it('anchors a fallback number grid at its lower bound and preserves valid off-grid data', () => {
  const schema = { type: 'number', minimum: 0.1, maximum: 0.9, default: 0.1 };
  const state = sliderState(schema, 0.5);
  expect(state).toMatchObject({
    usable: true,
    singleValue: false,
    minimum: 0.1,
    maximum: 0.9,
    position: 0.5,
    invalid: false,
  });
  expect(state.accepts(0.1)).toBe(true);
  expect(state.accepts(0.5)).toBe(true);
});

it('falls back for interior precision loss even when the endpoints are representable', () => {
  const schema = {
    type: 'number',
    minimum: 0,
    maximum: 600000000000,
    multipleOf: 0.0003,
    default: 0,
  };
  const state = sliderState(schema, 567355943585.8864);
  expect(state).toMatchObject({ usable: false, precisionLimited: true });
  expect(state.accepts(state.position)).toBe(false);
});

it('uses tighter bounds without rounding adjacent bounds onto a multiple', () => {
  const first = sliderState({ minimum: 0.30000000001, maximum: 1, multipleOf: 0.1 }, undefined);
  expect(first.minimum).toBe(0.4);
  const last = sliderState({ minimum: 0, maximum: 0.89999999999, multipleOf: 0.1 }, undefined);
  expect(last.maximum).toBe(0.8);
  const legacy = sliderState(
    {
      minimum: 0,
      maximum: 10,
      exclusiveMinimum: true,
      exclusiveMaximum: true,
      multipleOf: 2,
    } as Parameters<typeof sliderState>[0],
    undefined,
  );
  expect([legacy.minimum, legacy.maximum]).toEqual([2, 8]);
  const tighter = sliderState(
    { minimum: 0, exclusiveMinimum: 4, maximum: 10, multipleOf: 2 },
    undefined,
  );
  expect(tighter.minimum).toBe(6);
});

it('offers exactly the expected negative and fractional grid positions', () => {
  const state = sliderState({ minimum: -1.05, maximum: 1.05, multipleOf: 0.25 }, -0.26);
  const positions = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
  expect([state.minimum, state.maximum, state.step, state.position]).toEqual([-1, 1, 0.25, -0.25]);
  expect(positions.every(state.accepts)).toBe(true);
  expect([-1.25, 1.25, 0.2499999999, NaN, '0.5'].some(state.accepts)).toBe(false);
  const exponent = sliderState({ minimum: 1e-7, maximum: 5e-7, multipleOf: 2e-7 }, undefined);
  expect([exponent.minimum, exponent.maximum, exponent.step]).toEqual([2e-7, 4e-7, 2e-7]);
});

it('keeps a short open interval operable and rejects its endpoints', () => {
  const state = sliderState({ type: 'number', exclusiveMinimum: 0.1, exclusiveMaximum: 0.9 }, 0.5);
  expect(state).toMatchObject({ usable: true, position: 0.5 });
  expect([state.minimum, state.maximum, 0.5].every(state.accepts)).toBe(true);
  expect([0.1, 0.9].some(state.accepts)).toBe(false);
});

it('distinguishes subnormal precision loss and empty grids from usable grids', () => {
  const tiny = sliderState({ minimum: 0, maximum: 5e-323, multipleOf: 5e-324 }, 4.4e-323);
  expect(tiny).toMatchObject({ usable: false, precisionLimited: true });
  expect(sliderState({ minimum: 1, maximum: 1.5, multipleOf: 2 }, 1)).toMatchObject({
    usable: false,
    precisionLimited: false,
  });
  expect(sliderState({ minimum: 0, maximum: 1, multipleOf: 0.0003 }, undefined)).toMatchObject({
    usable: true,
    maximum: 0.9999,
  });
});

it('agrees with schema validation for the entire small decimal grid and its neighbors', () => {
  const schema = { type: 'number', minimum: -1.05, exclusiveMaximum: 1, multipleOf: 0.25 };
  const validate = createAjv({ multipleOfPrecision: 9 }).compile(schema);
  const state = sliderState(schema, undefined);
  const count = (state.maximum - state.minimum) / state.step + 1;
  expect(count).toBe(8);
  for (let index = -1; index <= count; index++) {
    const position = state.minimum + index * state.step;
    const inGrid = index >= 0 && index < count;
    expect(validate(position)).toBe(inGrid);
    expect(state.accepts(position)).toBe(inGrid);
  }
});

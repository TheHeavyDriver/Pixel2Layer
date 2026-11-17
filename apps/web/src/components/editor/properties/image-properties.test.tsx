import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SceneGraphElement } from '@pixel2layer/schema';

import { ImageProperties } from './image-properties';

type ImageElement = Extract<SceneGraphElement, { type: 'image' }>;

function imageElement(filters?: ImageElement['filters']): ImageElement {
  return {
    id: 'img-1',
    type: 'image',
    name: 'Cutout',
    transform: { x: 50, y: 50, scaleX: 1, scaleY: 1, rotation: 0 },
    src: '/api/storage/masked/1.png',
    width: 100,
    height: 80,
    opacity: 1,
    visible: true,
    locked: false,
    confidence: 0.9,
    filters,
  };
}

describe('ImageProperties recolor', () => {
  it('applies a typed hex color at full strength', () => {
    const onUpdate = vi.fn();
    render(<ImageProperties element={imageElement()} onUpdateElement={onUpdate} />);

    const hex = screen.getByTestId('recolor-hex');
    fireEvent.change(hex, { target: { value: '#22C55E' } });
    fireEvent.blur(hex);

    expect(onUpdate).toHaveBeenCalledWith('img-1', {
      filters: { color: '#22C55E', colorStrength: 1 },
    });
  });

  it('applies a color picked from the color wheel', () => {
    const onUpdate = vi.fn();
    render(<ImageProperties element={imageElement()} onUpdateElement={onUpdate} />);

    fireEvent.change(screen.getByTestId('recolor-wheel'), {
      target: { value: '#123456' },
    });

    expect(onUpdate).toHaveBeenCalledWith('img-1', {
      filters: { color: '#123456', colorStrength: 1 },
    });
  });

  it('adjusts the tint strength while keeping other filters', () => {
    const onUpdate = vi.fn();
    render(
      <ImageProperties
        element={imageElement({ brightness: 0.1, color: '#FF0000', colorStrength: 0.5 })}
        onUpdateElement={onUpdate}
      />,
    );

    fireEvent.change(screen.getByTestId('recolor-strength'), { target: { value: '80' } });

    expect(onUpdate).toHaveBeenCalledWith('img-1', {
      filters: { brightness: 0.1, color: '#FF0000', colorStrength: 0.8 },
    });
  });

  it('clears the recolor without touching other filters', () => {
    const onUpdate = vi.fn();
    render(
      <ImageProperties
        element={imageElement({ brightness: 0.1, color: '#FF0000', colorStrength: 0.5 })}
        onUpdateElement={onUpdate}
      />,
    );

    fireEvent.click(screen.getByTestId('recolor-clear'));

    expect(onUpdate).toHaveBeenCalledWith('img-1', { filters: { brightness: 0.1 } });
  });

  it('syncs the hex field when the selected element changes', () => {
    const onUpdate = vi.fn();
    const { rerender } = render(
      <ImageProperties element={imageElement({ color: '#FF0000' })} onUpdateElement={onUpdate} />,
    );
    expect((screen.getByTestId('recolor-hex') as HTMLInputElement).value).toBe('#FF0000');

    rerender(
      <ImageProperties element={imageElement({ color: '#0000FF' })} onUpdateElement={onUpdate} />,
    );
    expect((screen.getByTestId('recolor-hex') as HTMLInputElement).value).toBe('#0000FF');
  });
});

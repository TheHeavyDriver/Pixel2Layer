'use client';

import type { SceneGraphElement } from '@pixel2layer/schema';
import { Field } from './shared';
import { ColorField } from './color-field';

export function FillControls({
  element,
  onUpdateElement,
  styleKey,
}: {
  element: SceneGraphElement;
  onUpdateElement: (id: string, patch: Partial<SceneGraphElement>) => void;
  styleKey: 'fill' | 'stroke';
}) {
  return (
    <>
      <ColorField
        value={element[styleKey]}
        onChange={(hex) => onUpdateElement(element.id, { [styleKey]: hex } as Partial<SceneGraphElement>)}
        ariaLabel={styleKey}
        testIdPrefix={styleKey}
      />
      <Field label="Opacity">
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(element.opacity * 100)}
          onChange={(e) => onUpdateElement(element.id, { opacity: Number(e.target.value) / 100 })}
          className="h-7 w-full accent-[var(--accent-fg)]"
        />
      </Field>
    </>
  );
}

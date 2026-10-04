'use client';

/** A project's drawing and its part in 3D, one at a time, for the landing page. */
import { useState } from 'react';
import { DrawingSheet } from '@/components/drawing/DrawingSheet';
import { Segmented } from '@/components/ui';
import type { DimensionSpec, DrawingSpec } from '@/curriculum/types';
import type { ModelSpec } from '@/lib/model3d/spec';
import { ModelViewer, useWebGL } from './Stage';
import s from './model3d.module.css';

export function PrintAndModel({ drawing, dims, code, title, model }: { drawing: DrawingSpec; dims: DimensionSpec[]; code: string; title: string; model: ModelSpec | null }) {
  const webgl = useWebGL();
  const [view, setView] = useState<'model' | 'drawing'>('model');
  const canShow3D = Boolean(model && webgl);
  return (
    <div className={s.printAndModel}>
      {canShow3D ? (
        <Segmented
          label="View"
          value={view}
          options={[
            { value: 'model', label: '3D model' },
            { value: 'drawing', label: 'Drawing' },
          ]}
          onChange={setView}
        />
      ) : null}
      {canShow3D && view === 'model' ? (
        <ModelViewer spec={model!} label={`${code} ${title}`} />
      ) : (
        <DrawingSheet drawing={drawing} dims={dims} units="metric" code={code} title={title} compact />
      )}
    </div>
  );
}

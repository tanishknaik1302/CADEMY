/**
 * Builds part meshes off the main thread: the booleans, the mesh clean-up and the normals take
 * from a few milliseconds to about a second per part, which would otherwise freeze the page.
 */
import type { ModelSpec } from '@/lib/model3d/spec';
import { buildPartMesh } from './mesh-build';

const ctx = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; spec: ModelSpec }>) => void) | null; postMessage: (msg: unknown, transfer?: Transferable[]) => void };

ctx.onmessage = (e) => {
  const { id, spec } = e.data;
  try {
    const m = buildPartMesh(spec);
    ctx.postMessage({ id, mesh: m }, [m.positions.buffer, m.normals.buffer, m.edges.buffer]);
  } catch (error) {
    ctx.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};

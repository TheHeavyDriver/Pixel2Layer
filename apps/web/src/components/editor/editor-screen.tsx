'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { SceneGraph, SceneGraphElement } from '@pixel2layer/schema';
import { SCENE_GRAPH_SCHEMA_VERSION } from '@pixel2layer/schema';

import { LayersPanel } from '@/components/editor/layers-panel';
import { PropertiesPanel } from '@/components/editor/properties-panel';
import {
  CanvasEditor,
  type CanvasEditorHandle,
} from '@/components/editor/canvas-editor';
import { Toolbar } from '@/components/editor/toolbar';
import { getJob, getProject, getSharedProject } from '@/lib/api';
import { useSceneHistory } from '@/lib/editor/use-scene-history';

interface EditorScreenProps {
  jobId: string | null;
  projectId?: string | null;
  shareToken?: string | null;
  templateId?: string | null;
}

function emptyScene(): SceneGraph {
  return {
    schemaVersion: SCENE_GRAPH_SCHEMA_VERSION,
    canvas: { width: 900, height: 600, background: '#FFFFFF' },
    layers: [],
    confidence: {},
    overallConfidence: 1,
    complexity: null,
  };
}

export function EditorScreen({ jobId, projectId, shareToken, templateId }: EditorScreenProps) {
  const router = useRouter();
  const [initialScene] = useState<SceneGraph>(() => emptyScene());
  const history = useSceneHistory(initialScene);
  const { scene, commit, undo, redo, reset } = history;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(jobId) || Boolean(projectId) || Boolean(shareToken) || Boolean(templateId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const editorRef = useRef<CanvasEditorHandle | null>(null);

  // cloud project state (v0.3 persistence)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(projectId ?? null);
  const [projectName, setProjectName] = useState('Untitled design');
  // shared-project state (v0.5)
  const [shared, setShared] = useState<{ token: string; permission: 'view' | 'edit' } | null>(
    null,
  );

  // load an existing project, finished job, shared design, or a template
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!projectId && !jobId && !shareToken && !templateId) return;
      setLoading(true);
      setLoadError(null);
      try {
        if (shareToken) {
          const sharedProject = await getSharedProject(shareToken);
          if (cancelled) return;
          setShared({ token: shareToken, permission: sharedProject.permission });
          setProjectName(sharedProject.name);
          reset(sharedProject.sceneGraph as unknown as SceneGraph);
        } else if (projectId) {
          const project = await getProject(projectId);
          if (cancelled) return;
          setActiveProjectId(project.id);
          setProjectName(project.name);
          reset(project.sceneGraph as unknown as SceneGraph);
        } else if (templateId) {
          const { getTemplate } = await import('@/lib/api');
          const template = await getTemplate(templateId);
          if (cancelled) return;
          setProjectName(template.name);
          reset(template.sceneGraph as unknown as SceneGraph);
        } else {
          const job = await getJob(jobId!);
          if (cancelled) return;
          const result = job.result as { scene?: SceneGraph } | null;
          reset(result?.scene ? (result.scene as SceneGraph) : emptyScene());
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : 'Failed to load design.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [projectId, jobId, shareToken, templateId, reset]);

  // guard scene schema shape from older payloads
  const safeScene: SceneGraph = {
    ...scene,
    canvas: {
      width: scene.canvas.width || 900,
      height: scene.canvas.height || 600,
      background: scene.canvas.background ?? null,
    },
  };

  const updateElement = useCallback(
    (id: string, patch: Partial<SceneGraphElement>) => {
      commit({
        ...safeScene,
        layers: safeScene.layers.map((el) => (el.id === id ? ({ ...el, ...patch } as SceneGraphElement) : el)),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeScene, commit],
  );

  const updateCanvas = useCallback(
    (patch: Partial<SceneGraph['canvas']>) => {
      commit({
        ...safeScene,
        canvas: { ...safeScene.canvas, ...patch },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeScene, commit],
  );

  const duplicateById = useCallback(
    (id: string) => {
      const src = safeScene.layers.find((l) => l.id === id);
      if (!src) return;
      const copy = JSON.parse(JSON.stringify(src)) as SceneGraphElement;
      copy.id = `${src.type}_${Date.now().toString(36)}`;
      copy.name = `${src.name} copy`;
      commit({ ...safeScene, layers: [...safeScene.layers, copy] });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeScene, commit],
  );

  const deleteById = useCallback(
    (id: string) => {
      commit({ ...safeScene, layers: safeScene.layers.filter((l) => l.id !== id) });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeScene, commit],
  );

  const handleReorder = useCallback(
    (id: string, dir: 1 | -1) => {
      if (!id) return;
      const layers = [...safeScene.layers];
      const fromIdx = layers.findIndex((l) => l.id === id);
      const toIdx = fromIdx + dir;
      if (fromIdx < 0 || toIdx < 0 || toIdx >= layers.length) return;
      const [el] = layers.splice(fromIdx, 1);
      layers.splice(toIdx, 0, el);
      commit({ ...safeScene, layers });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [safeScene, commit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        const prev = undo();
        if (prev) setSelectedIds([]);
      } else if (mod && e.key.toLowerCase() === 'z' && e.shiftKey) {
        e.preventDefault();
        const next = redo();
        if (next) setSelectedIds([]);
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        editorRef.current?.duplicateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        // ignore when typing in an input
        const target = e.target as HTMLElement | null;
        if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
        e.preventDefault();
        editorRef.current?.deleteSelected();
      } else if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        editorRef.current?.groupSelected();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        editorRef.current?.ungroupSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-base">
        <div className="relative flex items-center gap-3 text-[12px] uppercase tracking-[0.14em] text-secondary">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-fg border-t-transparent" />
          Loading design…
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden bg-base px-4">
        <h1 className="relative text-center text-[clamp(1.9rem,4vw,2.5rem)] text-primary">
          Could not open this design
        </h1>
        <p className="relative max-w-md text-center text-[13px] leading-relaxed text-secondary">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="btn btn-primary relative"
        >
          Back to home
        </button>
      </main>
    );
  }

  return (
    <div
      className="flex h-screen flex-col bg-base"
      data-testid="editor-screen"
      style={{ height: '100dvh' }}
    >
      <Toolbar
        scene={safeScene}
        onChange={(next) => commit(next)}
        onUndo={undo}
        onRedo={redo}
        history={history}
        editorRef={editorRef}
        activeProjectId={activeProjectId}
        projectName={projectName}
        shared={shared}
        onProjectChange={(id, name) => {
          setActiveProjectId(id);
          setProjectName(name);
        }}
        onRestoreScene={reset}
        readScene={() => (editorRef.current?.readScene() ?? safeScene) as unknown as Record<string, unknown>}
      />
      <div className="flex min-h-0 flex-1">
        <LayersPanel
          layers={safeScene.layers}
          selectedIds={selectedIds}
          onSelect={(ids) => {
            setSelectedIds(ids);
            editorRef.current?.selectByIds(ids);
          }}
          onToggleVisible={(id) =>
            updateElement(id, { visible: !safeScene.layers.find((l) => l.id === id)?.visible })
          }
          onToggleLocked={(id) =>
            updateElement(id, { locked: !safeScene.layers.find((l) => l.id === id)?.locked })
          }
          onRename={(id, name) => updateElement(id, { name })}
          onDuplicate={duplicateById}
          onDelete={deleteById}
          onReorder={handleReorder}
        />

        <main
          className="canvas-backdrop flex min-w-0 flex-1 items-center justify-center overflow-hidden"
        >
          <CanvasEditor
            ref={editorRef}
            scene={safeScene}
            onChange={(next) => {
              commit(next);
              const live = editorRef.current?.readScene();
              if (live) void live;
            }}
            onSelectionChange={setSelectedIds}
            className="h-full max-h-full w-full max-w-full"
          />
        </main>

        <PropertiesPanel
          scene={safeScene}
          selectedIds={selectedIds}
          onUpdateElement={updateElement}
          onUpdateCanvas={updateCanvas}
        />
      </div>
    </div>
  );
}

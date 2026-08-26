import type Konva from 'konva';

/** Общий доступ к сцене Konva для экспорта картинки. */
export const stageRef: {
  stage: Konva.Stage | null;
  uiLayer: Konva.Layer | null;
  board: { width: number; height: number };
  view: { scale: number; x: number; y: number };
} = {
  stage: null,
  uiLayer: null,
  board: { width: 1600, height: 900 },
  view: { scale: 1, x: 0, y: 0 },
};

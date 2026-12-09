/** Trusted diagram objects, not complete topic templates or generated code. */
export const VISUAL_OBJECTS = ['boat', 'rotor', 'gear', 'slider-crank', 'tank', 'leaf', 'cell', 'server', 'database', 'document', 'light-bulb', 'battery'] as const;
export type VisualObject = typeof VISUAL_OBJECTS[number];
export const OBJECT_PORTS = ['center', 'top', 'right', 'bottom', 'left', 'drive', 'slider', 'engine', 'stern', 'bow', 'nucleus', 'stem', 'tip'] as const;
export type ObjectPort = typeof OBJECT_PORTS[number];

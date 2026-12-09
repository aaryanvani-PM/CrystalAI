export interface VectorMark {
  id: string; type: 'rect' | 'circle' | 'ellipse' | 'line' | 'path' | 'text' | 'object' | 'connector' | 'glyph';
  x?: number; y?: number; width?: number; height?: number; rx?: number;
  cx?: number; cy?: number; r?: number; ry?: number; x2?: number; y2?: number;
  paths?: Array<{ d: string; fill: string; stroke?: string; strokeWidth?: number }>;
  object?: import('./visualObjects').VisualObject; rotation?: number; phase?: number; flipX?: boolean;
  fromId?: string; toId?: string; fromPort?: import('./visualObjects').ObjectPort; toPort?: import('./visualObjects').ObjectPort;
  bend?: number;
  arrow?: 'none' | 'end' | 'both'; route?: 'straight' | 'elbow';
  targetId?: string; targetPort?: import('./visualObjects').ObjectPort; labelSide?: 'top' | 'right' | 'bottom' | 'left';
  d?: string; text?: string; fontSize?: number; anchor?: 'start' | 'middle' | 'end';
  fill?: string; stroke?: string; strokeWidth?: number; opacity?: number;
}
export interface IllustrationModel {
  kind: 'illustration'; width: number; height: number; controlLabel: string;
  states: Array<{ id: string; label: string; caption: string; marks: VectorMark[] }>;
  parts?: Array<{ id: string; label: string; explanation: string; markIds: string[] }>;
  practice?: { prompt: string; targetStateId: string; reflection: string; transfer: string };
}
export interface InterfaceModel {
  endpoint?: string; inputLabel?: string; parameter?: string;
  kind: 'interface'; lab: 'tokens' | 'retrieval' | 'api' | 'cache';
  examples: Array<{ title: string; input: string; output: string }>;
}
export interface LoanModel { kind: 'loan'; principal: number; annualRate: number; years: number; currency: 'USD' | 'INR' | 'EUR' | 'GBP' }
export interface InflationModel { kind: 'inflation'; budget: number; annualRate: number; years: number; currency: 'USD' | 'INR' | 'EUR' | 'GBP' }
export interface BudgetModel { kind: 'budget'; income: number; currency: 'USD' | 'INR' | 'EUR' | 'GBP'; expenses: Array<{ label: string; amount: number }> }
export interface DiceModel { kind: 'dice'; seed: number }
export type VisualLabModel = IllustrationModel | InterfaceModel | LoanModel | InflationModel | BudgetModel | DiceModel;

import React from 'react';
import type { InteractiveExploration } from '../../types/infographic';
import { parseExploration } from '../../utils/explorationValidation';
import { ExamplePlayground } from './ExamplePlayground';

class RenderBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div role="alert" className="rounded-xl border border-amber-600/40 p-4 text-sm text-amber-200">This visual could not be displayed. <button type="button" className="underline" onClick={() => this.setState({ failed: false })}>Try rendering again</button></div>;
    return this.props.children;
  }
}
/** Validate at the last rendering boundary too, including imported or edited documents. */
export function SafeExploration({ exploration, presentation }: { exploration: InteractiveExploration; presentation?: 'context' }) {
  let validated: InteractiveExploration;
  try { validated = parseExploration(exploration); }
  catch { return <p role="alert" className="text-sm text-amber-200">This visual has invalid parameters. Load a valid example or refine the explanation.</p>; }
  return <RenderBoundary key={JSON.stringify(validated)}><ExamplePlayground exploration={validated} presentation={presentation} /></RenderBoundary>;
}

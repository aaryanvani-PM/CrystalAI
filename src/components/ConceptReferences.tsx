import React from 'react';
import type { MinimalInfographicData } from '../types/infographic';

export function ConceptReferences({ data }: { data: MinimalInfographicData }) {
  if (!data.references?.length) return null;
  return <details className="rounded-xl border border-zinc-800 p-3 text-xs text-zinc-400">
    <summary className="cursor-pointer font-medium text-zinc-300">Concept sources</summary>
    <p className="mt-2 leading-relaxed">These references explain the underlying concept. The example simplifies it; its assumptions define what the visual shows.</p>
    {data.reviewedOn && <p className="mt-2">Concept review: {data.reviewedOn}</p>}
    <ul className="mt-2 space-y-2">{data.references.map(source => <li key={source.url}><a className="text-sky-300 underline underline-offset-2 hover:text-sky-200" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ul>
  </details>;
}

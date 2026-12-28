// Programmatic build of impact-graph.json and IMPACT_GRAPH.md (pure Node built-ins).

import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SOURCE_DIR, analyzeProject } from './analyzer.mjs';
import { buildGraph, sortKeysDeep } from './graph.mjs';
import { runChecks } from './detectors.mjs';
import { renderMarkdown } from './markdown.mjs';

export function generateGraphArtifacts(options = {}) {
  const sourceDir = options.sourceDir || DEFAULT_SOURCE_DIR;
  const jsonPath = path.join(sourceDir, 'impact-graph.json');
  const mdPath = path.join(sourceDir, 'IMPACT_GRAPH.md');

  const analysis = options.analysis || analyzeProject({ sourceDir });
  const graphBase = buildGraph(analysis, []);
  const checksResult = runChecks(analysis, graphBase);
  const graph = buildGraph(analysis, checksResult.findings, {
    summaryMetrics: checksResult.summary,
    deadWiringBaseline: checksResult.summary.deadWiring,
  });
  const jsonText = JSON.stringify(sortKeysDeep(graph), null, 2) + '\n';
  const mdText = renderMarkdown(analysis, graph);

  if (options.write !== false) {
    fs.writeFileSync(jsonPath, jsonText, 'utf8');
    fs.writeFileSync(mdPath, mdText, 'utf8');
  }

  return { graph, analysis, checksResult, jsonText, mdText, jsonPath, mdPath };
}

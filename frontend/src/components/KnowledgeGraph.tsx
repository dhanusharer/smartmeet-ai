import React, { useState, useMemo } from 'react';
import { KnowledgeGraphData, KnowledgeGraphNode } from '../types';

interface KnowledgeGraphProps {
  graph: KnowledgeGraphData | null;
  onRefresh: () => void;
}

const TYPE_STYLE: Record<KnowledgeGraphNode['type'], { color: string; bg: string; icon: string; label: string; radius: number }> = {
  meeting: { color: '#2563eb', bg: '#eff6ff', icon: '📅', label: 'Meetings', radius: 22 },
  person: { color: '#059669', bg: '#ecfdf5', icon: '👤', label: 'People', radius: 18 },
  decision: { color: '#7c3aed', bg: '#f5f3ff', icon: '⚖️', label: 'Decisions', radius: 17 },
  task: { color: '#0284c7', bg: '#f0f9ff', icon: '✓', label: 'Tasks', radius: 15 },
  blocker: { color: '#dc2626', bg: '#fef2f2', icon: '⚠️', label: 'Blockers', radius: 19 },
};

export const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({ graph, onRefresh }) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 940;
  const height = 520;
  const cx = width / 2;
  const cy = height / 2;

  // Deterministic concentric clustered radial layout with zero overlaps
  const positioned = useMemo(() => {
    if (!graph) return { nodes: [], posMap: new Map<string, { x: number; y: number }>() };
    const visibleNodes = filterType === 'all' ? graph.nodes : graph.nodes.filter((n) => n.type === filterType);

    const byType: Record<string, KnowledgeGraphNode[]> = {
      meeting: [],
      person: [],
      blocker: [],
      decision: [],
      task: [],
    };
    visibleNodes.forEach((n) => {
      (byType[n.type] || (byType[n.type] = [])).push(n);
    });

    const posMap = new Map<string, { x: number; y: number }>();

    const placeRing = (items: KnowledgeGraphNode[], rx: number, ry: number, startAngle = 0) => {
      const count = items.length;
      if (count === 0) return;
      items.forEach((item, idx) => {
        const angle = startAngle + (idx / count) * Math.PI * 2;
        const x = count === 1 && rx < 110 ? cx : cx + Math.cos(angle) * rx;
        const y = count === 1 && ry < 110 ? cy : cy + Math.sin(angle) * ry;
        posMap.set(item.id, { x, y });
      });
    };

    placeRing(byType.meeting, 105, 78, -Math.PI / 2);
    placeRing(byType.person, 220, 145, -Math.PI / 4);
    placeRing(byType.blocker, 275, 195, Math.PI / 6);
    placeRing(byType.decision, 345, 200, 0.35);
    placeRing(byType.task, 425, 225, 0.15);

    return { nodes: visibleNodes, posMap };
  }, [graph, filterType]);

  const activeId = selectedId || hoveredId;

  const connectedSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeId || !graph) return set;
    set.add(activeId);
    graph.edges.forEach((e) => {
      if (e.source === activeId) set.add(e.target);
      if (e.target === activeId) set.add(e.source);
    });
    return set;
  }, [activeId, graph]);

  if (!graph || graph.nodes.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-stone)' }}>
        No organizational entities indexed yet. Process a meeting to build the live Knowledge Graph.
      </div>
    );
  }

  const visibleEdges = graph.edges.filter(
    (e) => positioned.posMap.has(e.source) && positioned.posMap.has(e.target)
  );
  const selectedNode = graph.nodes.find((n) => n.id === selectedId) || null;
  const selectedConnections = selectedNode
    ? graph.edges
        .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
        .map((e) => {
          const otherId = e.source === selectedNode.id ? e.target : e.source;
          const other = graph.nodes.find((n) => n.id === otherId);
          return { relation: e.relation, node: other };
        })
        .filter((c) => Boolean(c.node))
    : [];

  return (
    <div className="fade-up">
      {/* Top Toolbar & Node Filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            onClick={() => { setFilterType('all'); setSelectedId(null); }}
            style={{
              padding: '6px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: 700,
              background: filterType === 'all' ? '#0f172a' : 'var(--color-surface-subtle)',
              color: filterType === 'all' ? '#fff' : 'var(--color-ink-black)',
              border: '1px solid var(--color-soft-linen)',
            }}
          >
            All ({graph.stats.total_nodes})
          </button>
          {(Object.keys(TYPE_STYLE) as KnowledgeGraphNode['type'][]).map((t) => (
            <button
              key={t}
              onClick={() => { setFilterType(t); setSelectedId(null); }}
              style={{
                padding: '6px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: 700,
                background: filterType === t ? TYPE_STYLE[t].color : 'var(--color-surface-subtle)',
                color: filterType === t ? '#fff' : 'var(--color-ink-black)',
                border: `1px solid ${TYPE_STYLE[t].color}55`,
              }}
            >
              {TYPE_STYLE[t].icon} {TYPE_STYLE[t].label} ({graph.stats[t] || 0})
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '12px', color: 'var(--color-stone)' }}>
          <span><strong>{visibleEdges.length}</strong> live edges</span>
          {selectedId && (
            <button onClick={() => setSelectedId(null)} className="btn-outline-linen" style={{ padding: '4px 10px', fontSize: '11.5px' }}>
              Reset Selection
            </button>
          )}
          <button onClick={onRefresh} className="btn-outline-linen" style={{ padding: '4px 10px', fontSize: '11.5px' }}>
            ↻ Sync Graph
          </button>
        </div>
      </div>

      {/* Main SVG Graph + Inspector Split */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedNode ? '1fr 310px' : '1fr', gap: '16px' }}>
        <div style={{ background: '#0b1120', borderRadius: '14px', border: '1px solid #1e293b', overflow: 'hidden', position: 'relative' }}>
          <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="520" style={{ display: 'block' }}>
            <defs>
              <radialGradient id="graphGlow" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0b1120" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width={width} height={height} fill="url(#graphGlow)" />

            {/* Subtle concentric orbit rings */}
            {[105, 220, 345, 425].map((r, i) => (
              <ellipse
                key={i}
                cx={cx}
                cy={cy}
                rx={r}
                ry={r * 0.56}
                fill="none"
                stroke="#1e293b"
                strokeDasharray="4 6"
              />
            ))}

            {/* Edges */}
            {visibleEdges.map((edge, idx) => {
              const p1 = positioned.posMap.get(edge.source)!;
              const p2 = positioned.posMap.get(edge.target)!;
              const isHighlighted = activeId && (edge.source === activeId || edge.target === activeId);
              const dimmed = activeId && !isHighlighted;
              return (
                <g key={idx}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={edge.relation === 'BLOCKS' ? '#ef4444' : isHighlighted ? '#38bdf8' : '#334155'}
                    strokeWidth={isHighlighted ? 2.4 : edge.relation === 'BLOCKS' ? 1.8 : 1.1}
                    strokeOpacity={dimmed ? 0.14 : isHighlighted ? 0.95 : 0.5}
                    strokeDasharray={edge.relation === 'SIMILAR_TO' ? '5 4' : undefined}
                  />
                  {isHighlighted && (
                    <text
                      x={(p1.x + p2.x) / 2}
                      y={(p1.y + p2.y) / 2 - 4}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="#7dd3fc"
                    >
                      {edge.relation}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {positioned.nodes.map((node) => {
              const pos = positioned.posMap.get(node.id);
              if (!pos) return null;
              const st = TYPE_STYLE[node.type] || TYPE_STYLE.task;
              const isSelected = selectedId === node.id;
              const isRelated = !activeId || connectedSet.has(node.id);
              const shortLabel = node.label.length > 22 ? node.label.slice(0, 20) + '…' : node.label;

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  style={{ cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                  opacity={isRelated ? 1 : 0.2}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                >
                  {isSelected && (
                    <circle r={st.radius + 7} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 3" />
                  )}
                  <circle
                    r={st.radius}
                    fill={st.color}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <text textAnchor="middle" dy="4" fontSize="12">
                    {st.icon}
                  </text>
                  <text
                    y={st.radius + 13}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#e2e8f0"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          <div style={{ position: 'absolute', bottom: '10px', left: '14px', fontSize: '11px', color: '#94a3b8' }}>
            Click any node to inspect relationships & provenance • Live Graph-RAG over SQLite
          </div>
        </div>

        {/* Selected Node Inspector */}
        {selectedNode && (
          <div style={{ background: 'var(--color-surface-subtle)', border: '1px solid var(--color-soft-linen)', borderRadius: '14px', padding: '16px', maxHeight: '520px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: TYPE_STYLE[selectedNode.type].color }}>
                {TYPE_STYLE[selectedNode.type].icon} {selectedNode.type}
              </span>
              <button onClick={() => setSelectedId(null)} style={{ background: 'transparent', color: 'var(--color-stone)', fontSize: '14px' }}>✕</button>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-ink-black)', marginBottom: '10px', lineHeight: 1.35 }}>
              {selectedNode.label}
            </div>

            {Object.keys(selectedNode.meta || {}).length > 0 && (
              <div style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '9px', padding: '10px', marginBottom: '12px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {Object.entries(selectedNode.meta).map(([k, v]) => (
                  v !== null && v !== undefined && v !== '' ? (
                    <div key={k} style={{ color: 'var(--color-ink-black)' }}>
                      <strong style={{ color: 'var(--color-stone)', textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}:</strong> {String(v)}
                    </div>
                  ) : null
                ))}
              </div>
            )}

            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--color-stone)', textTransform: 'uppercase', marginBottom: '8px' }}>
              Connected Entities ({selectedConnections.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {selectedConnections.map((c, i) => (
                <div
                  key={i}
                  onClick={() => c.node && setSelectedId(c.node.id)}
                  style={{ background: 'var(--color-paper-white)', border: '1px solid var(--color-soft-linen)', borderRadius: '8px', padding: '8px 10px', cursor: 'pointer', fontSize: '12px' }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#2563eb' }}>{c.relation}</div>
                  <div style={{ fontWeight: 700, color: 'var(--color-ink-black)' }}>
                    {c.node && TYPE_STYLE[c.node.type].icon} {c.node?.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

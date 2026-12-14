'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsIn,
  ArrowsOut,
  CaretDown,
  CaretRight,
  House,
  Minus,
  Plus,
  UserCircle,
} from '@phosphor-icons/react';

export interface CanvasTreeNode {
  id: string;
  name: string;
  permanentId?: string;
  referralCode: string;
  walletBalance: number;
  accountStatus: string;
  directCount: number;
}

export interface CanvasTx {
  id: string;
  txType: string;
  direction: string;
  amount: number;
  note: string;
  createdAt: string;
}

interface PositionedNode {
  node: CanvasTreeNode;
  x: number;
  y: number;
  parentId: string | null;
}

interface AdminTreeCanvasProps {
  rootNode: CanvasTreeNode;
  initialChildren: CanvasTreeNode[];
  onSelectNode: (node: CanvasTreeNode, transactions?: CanvasTx[]) => void;
}

const NODE_W = 224;
const NODE_H = 90;
const H_GAP = 32;
const V_GAP = 72;

export function AdminTreeCanvas({
  rootNode,
  initialChildren,
  onSelectNode,
}: AdminTreeCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [nodesById, setNodesById] = useState<Record<string, CanvasTreeNode>>(() => {
    const map: Record<string, CanvasTreeNode> = { [rootNode.id]: rootNode };
    for (const c of initialChildren) map[c.id] = c;
    return map;
  });

  const [childrenByParent, setChildrenByParent] = useState<Record<string, string[]>>(() => ({
    [rootNode.id]: initialChildren.map((c) => c.id),
  }));

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => ({
    [rootNode.id]: true,
  }));

  const [loadingNodeId, setLoadingNodeId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(rootNode.id);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Pan & zoom state (Figma-style)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 360, y: 36 });
  const [zoom, setZoom] = useState<number>(1);
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  // Re-initialize when inspected root user changes
  useEffect(() => {
    const map: Record<string, CanvasTreeNode> = { [rootNode.id]: rootNode };
    for (const c of initialChildren) map[c.id] = c;
    setNodesById(map);
    setChildrenByParent({ [rootNode.id]: initialChildren.map((c) => c.id) });
    setExpandedIds({ [rootNode.id]: true });
    setSelectedId(rootNode.id);

    const w = viewportRef.current?.clientWidth || 720;
    setPan({ x: Math.max(40, Math.round(w / 2)), y: 36 });
    setZoom(1);
  }, [rootNode, initialChildren]);

  const resetView = useCallback(() => {
    const w = viewportRef.current?.clientWidth || 720;
    setPan({ x: Math.max(40, Math.round(w / 2)), y: 36 });
    setZoom(1);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      requestAnimationFrame(() => {
        const w = next ? window.innerWidth : viewportRef.current?.clientWidth || 720;
        setPan({ x: Math.max(40, Math.round(w / 2)), y: next ? 64 : 36 });
      });
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Non-passive wheel zoom centered on cursor
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;

      setZoom((prevZoom) => {
        const nextZoom = Math.min(2.0, Math.max(0.35, Number((prevZoom * factor).toFixed(3))));
        const ratio = nextZoom / prevZoom;
        setPan((prevPan) => ({
          x: cursorX - (cursorX - prevPan.x) * ratio,
          y: cursorY - (cursorY - prevPan.y) * ratio,
        }));
        return nextZoom;
      });
    }

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest('[data-tree-node]') || target.closest('[data-tree-dock]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = draggingRef.current;
    if (!d) return;
    setPan({
      x: d.origX + (e.clientX - d.startX),
      y: d.origY + (e.clientY - d.startY),
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (draggingRef.current) {
      draggingRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  }

  async function handleNodeClick(node: CanvasTreeNode) {
    setSelectedId(node.id);

    const alreadyLoaded = childrenByParent[node.id] !== undefined;
    const currentlyExpanded = Boolean(expandedIds[node.id]);

    if (alreadyLoaded) {
      if (node.directCount > 0) {
        setExpandedIds((prev) => ({ ...prev, [node.id]: !currentlyExpanded }));
      }
      onSelectNode(node);
      return;
    }

    setLoadingNodeId(node.id);
    try {
      const qs = `userId=${encodeURIComponent(rootNode.id)}&focusId=${encodeURIComponent(node.id)}`;
      const res = await fetch(`/api/admin/user-tree?${qs}`);
      const json = await res.json();
      if (res.ok && json.success) {
        const fetchedChildren: CanvasTreeNode[] = (json.children || []).map(
          (c: CanvasTreeNode) => ({
            id: c.id,
            name: c.name,
            permanentId: c.permanentId,
            referralCode: c.referralCode,
            walletBalance: c.walletBalance,
            accountStatus: c.accountStatus,
            directCount: c.directCount,
          })
        );
        setNodesById((prev) => {
          const next = { ...prev };
          for (const ch of fetchedChildren) next[ch.id] = ch;
          return next;
        });
        setChildrenByParent((prev) => ({
          ...prev,
          [node.id]: fetchedChildren.map((ch) => ch.id),
        }));
        if (fetchedChildren.length > 0) {
          setExpandedIds((prev) => ({ ...prev, [node.id]: true }));
        }
        onSelectNode(node, json.transactions || []);
      } else {
        onSelectNode(node);
      }
    } finally {
      setLoadingNodeId(null);
    }
  }

  // Deterministic top-down subtree layout (no overlapping nodes)
  const { positioned, edges } = useMemo(() => {
    const widthCache = new Map<string, number>();

    function measureSubtreeWidth(id: string): number {
      const cached = widthCache.get(id);
      if (cached !== undefined) return cached;

      const isExpanded = Boolean(expandedIds[id]);
      const childIds = isExpanded ? childrenByParent[id] || [] : [];
      if (childIds.length === 0) {
        widthCache.set(id, NODE_W);
        return NODE_W;
      }

      const sumChildren =
        childIds.reduce((sum, cid) => sum + measureSubtreeWidth(cid), 0) +
        H_GAP * (childIds.length - 1);
      const w = Math.max(NODE_W, sumChildren);
      widthCache.set(id, w);
      return w;
    }

    const posList: PositionedNode[] = [];
    const edgeList: Array<{ fromX: number; fromY: number; toX: number; toY: number; key: string }> =
      [];

    function placeNode(id: string, centerX: number, topY: number, parentId: string | null) {
      const node = nodesById[id];
      if (!node) return;
      posList.push({ node, x: centerX - NODE_W / 2, y: topY, parentId });

      const isExpanded = Boolean(expandedIds[id]);
      const childIds = isExpanded ? childrenByParent[id] || [] : [];
      if (childIds.length === 0) return;

      const totalChildrenW =
        childIds.reduce((sum, cid) => sum + measureSubtreeWidth(cid), 0) +
        H_GAP * (childIds.length - 1);

      let cursorX = centerX - totalChildrenW / 2;
      const childTopY = topY + NODE_H + V_GAP;

      for (const cid of childIds) {
        const cw = measureSubtreeWidth(cid);
        const childCenterX = cursorX + cw / 2;
        edgeList.push({
          key: `${id}->${cid}`,
          fromX: centerX,
          fromY: topY + NODE_H,
          toX: childCenterX,
          toY: childTopY,
        });
        placeNode(cid, childCenterX, childTopY, id);
        cursorX += cw + H_GAP;
      }
    }

    measureSubtreeWidth(rootNode.id);
    placeNode(rootNode.id, 0, 0, null);

    return { positioned: posList, edges: edgeList };
  }, [rootNode.id, nodesById, childrenByParent, expandedIds]);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={
        isFullscreen
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              width: '100vw',
              height: '100vh',
              overflow: 'hidden',
              borderRadius: 0,
              border: 'none',
              backgroundColor: '#0b0b0b',
              backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
            }
          : {
              position: 'relative',
              width: '100%',
              height: 460,
              overflow: 'hidden',
              borderRadius: 'var(--rad-12)',
              border: '1px solid var(--border-strong)',
              backgroundColor: '#0b0b0b',
              backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
            }
      }
    >
      {/* Transformed Canvas Layer */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {/* SVG Cubic Bezier Connectors */}
        <svg
          width="1"
          height="1"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          {edges.map((e) => {
            const midY = (e.fromY + e.toY) / 2;
            const d = `M ${e.fromX} ${e.fromY} C ${e.fromX} ${midY}, ${e.toX} ${midY}, ${e.toX} ${e.toY}`;
            return (
              <path
                key={e.key}
                d={d}
                fill="none"
                stroke="rgba(217, 93, 50, 0.45)"
                strokeWidth={2}
              />
            );
          })}
        </svg>

        {/* Positioned Tree Nodes */}
        {positioned.map(({ node, x, y }) => {
          const isSelected = node.id === selectedId;
          const isExpanded = Boolean(expandedIds[node.id]);
          const isLoading = loadingNodeId === node.id;
          const isActive = node.accountStatus === 'ACTIVE';

          return (
            <button
              key={node.id}
              type="button"
              data-tree-node="true"
              onClick={() => handleNodeClick(node)}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: NODE_W,
                minHeight: NODE_H,
                boxSizing: 'border-box',
                overflow: 'hidden',
                padding: '10px 12px',
                borderRadius: 'var(--rad-12)',
                border: isSelected
                  ? '1.5px solid #d95d32'
                  : '1px solid rgba(255, 255, 255, 0.14)',
                background: isSelected
                  ? 'linear-gradient(180deg, rgba(217, 93, 50, 0.18) 0%, #181818 100%)'
                  : '#181818',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                gap: 6,
                boxShadow: isSelected
                  ? '0 0 0 3px rgba(217, 93, 50, 0.18)'
                  : '0 6px 16px rgba(0,0,0,0.45)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    minWidth: 0,
                    flex: 1,
                    overflow: 'hidden',
                  }}
                >
                  <UserCircle
                    size={18}
                    weight="duotone"
                    color={isActive ? '#34d399' : '#fbbf24'}
                    style={{ flexShrink: 0 }}
                    aria-hidden="true"
                  />
                  <span
                    className="title-4"
                    style={{
                      fontSize: 13,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {node.name}
                  </span>
                </div>
                <span
                  className="mono caption-5"
                  style={{
                    color: isActive ? 'var(--success)' : 'var(--warning)',
                    fontSize: 10,
                    flexShrink: 0,
                  }}
                >
                  {isActive ? 'ACTIVE' : 'WAIT'}
                </span>
              </div>

              <div
                className="mono caption-5"
                style={{
                  color: 'var(--text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {node.referralCode} • ₹{node.walletBalance.toLocaleString('en-IN')}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <span
                  className="mono caption-5"
                  style={{
                    color: 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    minWidth: 0,
                  }}
                >
                  {node.permanentId || '—'}
                </span>
                {node.directCount > 0 ? (
                  <span
                    className="badge badge-neutral mono"
                    style={{ padding: '2px 7px', fontSize: 11 }}
                  >
                    {isLoading ? '...' : `${node.directCount}`}
                    {isExpanded ? (
                      <CaretDown size={11} weight="bold" aria-hidden="true" />
                    ) : (
                      <CaretRight size={11} weight="bold" aria-hidden="true" />
                    )}
                  </span>
                ) : (
                  <span className="caption-5" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                    Leaf
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Top-Left Hint Pill */}
      <div
        data-tree-dock="true"
        className="caption-5"
        style={{
          position: 'absolute',
          left: 12,
          top: 12,
          padding: '6px 10px',
          borderRadius: 'var(--rad-8)',
          backgroundColor: 'rgba(18, 18, 18, 0.85)',
          border: '1px solid var(--border-primary)',
          color: 'var(--text-secondary)',
          pointerEvents: 'none',
        }}
      >
        Drag to pan • Scroll to zoom • Click node to expand
      </div>

      {/* Top-Right Fullscreen Toggle */}
      <button
        type="button"
        data-tree-dock="true"
        className="btn btn-secondary btn-sm"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
        style={{
          position: 'absolute',
          right: 12,
          top: 12,
          height: 38,
          padding: '0 12px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          backgroundColor: 'rgba(18, 18, 18, 0.9)',
          border: '1px solid var(--border-primary)',
        }}
      >
        {isFullscreen ? (
          <>
            <ArrowsIn size={16} weight="bold" aria-hidden="true" />
            <span>Exit Full Screen</span>
          </>
        ) : (
          <>
            <ArrowsOut size={16} weight="bold" aria-hidden="true" />
            <span>Full Screen</span>
          </>
        )}
      </button>

      {/* Figma-Style Floating Bottom-Right Controls */}
      <div
        data-tree-dock="true"
        style={{
          position: 'absolute',
          right: 12,
          bottom: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: 44, height: 44, padding: 0 }}
          aria-label="Reset tree view"
          onClick={resetView}
        >
          <House size={18} weight="duotone" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ width: 44, height: 44, padding: 0 }}
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(2.0, Number((z * 1.15).toFixed(2))))}
        >
          <Plus size={18} weight="bold" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: 44, height: 44, padding: 0 }}
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.35, Number((z * 0.87).toFixed(2))))}
        >
          <Minus size={18} weight="bold" aria-hidden="true" />
        </button>
        <div
          className="mono caption-5"
          style={{
            textAlign: 'center',
            padding: '3px 4px',
            borderRadius: 'var(--rad-6)',
            backgroundColor: 'rgba(18, 18, 18, 0.85)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-secondary)',
          }}
        >
          {Math.round(zoom * 100)}%
        </div>
      </div>
    </div>
  );
}

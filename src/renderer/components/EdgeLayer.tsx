import React from 'react'
import type { LayoutEdge } from '../lib/layout'

interface Props {
  edges: LayoutEdge[]
  width: number
  height: number
}

function EdgeLayerBase({ edges, width, height }: Props): React.ReactElement {
  return (
    <svg className="edge-layer" width={width} height={height} aria-hidden>
      <defs>
        {/* userSpaceOnUse: a vertical path has a zero-width bounding box, which would
            make an objectBoundingBox gradient paint nothing (the middle/single-child
            connector bug). User-space units fix that. */}
        <linearGradient
          id="edgeGrad"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={height}
        >
          <stop offset="0%" stopColor="rgba(120,180,255,0.65)" />
          <stop offset="100%" stopColor="rgba(120,180,255,0.28)" />
        </linearGradient>
      </defs>
      {edges.map((e) => (
        <path key={e.id} d={e.path} className="edge-path" />
      ))}
    </svg>
  )
}

export const EdgeLayer = React.memo(EdgeLayerBase)

import React from 'react';
import { CountUnit, ViewMode } from '../model/types';
import { WordIcon } from './WordIcon';

interface StatusBarProps {
  wordCount: number;
  charCount: number;
  charNoSpacesCount: number;
  countUnit: CountUnit;
  trackChanges: boolean;
  statusMessage: string | null;
  viewMode: ViewMode;
  zoom: number;
  onCycleCountUnit: () => void;
  onOpenWordCount: () => void;
  onToggleTrackChanges: () => void;
  onEnterFocusMode: () => void;
  onSetViewMode: (mode: ViewMode) => void;
  onSetZoom: (zoom: number) => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  wordCount,
  charCount,
  charNoSpacesCount,
  countUnit,
  trackChanges,
  statusMessage,
  viewMode,
  zoom,
  onCycleCountUnit,
  onOpenWordCount,
  onToggleTrackChanges,
  onEnterFocusMode,
  onSetViewMode,
  onSetZoom,
}) => {
  const countLabel =
    countUnit === 'words'
      ? `${wordCount} words`
      : countUnit === 'chars'
        ? `${charCount} characters`
        : `${charNoSpacesCount} characters (no spaces)`;

  return (
    <footer className="wc-statusbar">
      <div className="wc-status-left">
        <button type="button" className="wc-status-btn" title="Document pages">
          Page 1 of 1
        </button>
        <button
          type="button"
          className="wc-status-btn"
          title="Click for Word Count · Right-click to switch unit"
          onClick={onOpenWordCount}
          onContextMenu={(e) => {
            e.preventDefault();
            onCycleCountUnit();
          }}
        >
          {countLabel}
        </button>
        <span style={{ color: 'var(--wc-text-muted)', padding: '0 4px' }}>English (United States)</span>
        {trackChanges && (
          <button
            type="button"
            className="wc-status-btn active"
            onClick={onToggleTrackChanges}
          >
            Track Changes: On
          </button>
        )}
        {statusMessage && (
          <span style={{ color: 'var(--wc-accent)', fontWeight: 500, marginLeft: 8 }}>
            {statusMessage}
          </span>
        )}
      </div>

      <div className="wc-status-right">
        <button
          type="button"
          className="wc-status-btn"
          onClick={onEnterFocusMode}
          title="Focus Mode"
        >
          <WordIcon name="focus" size={13} />
          <span>Focus</span>
        </button>

        <div style={{ display: 'inline-flex', gap: 2 }}>
          <button
            type="button"
            className={`wc-status-btn ${viewMode === 'read' ? 'active' : ''}`}
            title="Read Mode"
            onClick={() => onSetViewMode('read')}
          >
            <WordIcon name="readMode" size={14} />
          </button>
          <button
            type="button"
            className={`wc-status-btn ${viewMode === 'print' ? 'active' : ''}`}
            title="Print Layout"
            onClick={() => onSetViewMode('print')}
          >
            <WordIcon name="printLayout" size={14} />
          </button>
          <button
            type="button"
            className={`wc-status-btn ${viewMode === 'web' ? 'active' : ''}`}
            title="Web Layout"
            onClick={() => onSetViewMode('web')}
          >
            <WordIcon name="webLayout" size={14} />
          </button>
        </div>

        <button
          type="button"
          className="wc-status-btn"
          title="Zoom Out"
          onClick={() => onSetZoom(Math.max(50, zoom - 10))}
        >
          <WordIcon name="minus" size={12} />
        </button>
        <input
          type="range"
          className="wc-zoom-slider"
          min={50}
          max={200}
          step={5}
          value={zoom}
          aria-label="Zoom"
          onChange={(e) => onSetZoom(Number(e.target.value))}
        />
        <button
          type="button"
          className="wc-status-btn"
          title="Zoom In"
          onClick={() => onSetZoom(Math.min(200, zoom + 10))}
        >
          <WordIcon name="plus" size={12} />
        </button>
        <button
          type="button"
          className="wc-status-btn"
          title="Reset Zoom to 100%"
          onClick={() => onSetZoom(100)}
          style={{ minWidth: 44, justifyContent: 'center' }}
        >
          {zoom}%
        </button>
      </div>
    </footer>
  );
};

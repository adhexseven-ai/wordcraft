import React, { useEffect, useState } from 'react';
import { AppPrefs, DocComment, ViewMode, WordDocument } from '../model/types';
import { WordIcon } from './WordIcon';

interface DocumentCanvasProps {
  doc: WordDocument;
  syncToken: number;
  prefs: AppPrefs;
  viewMode: ViewMode;
  focusMode: boolean;
  zoom: number;
  editorRef: React.RefObject<HTMLDivElement | null>;
  onBodyChange: (html: string, actionLabel?: string) => void;
  onSelectionChange: () => void;
  onReplyComment: (commentId: string, text: string) => void;
  onResolveComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onExitFocus: () => void;
}

function getPageDimensionsPx(doc: WordDocument, viewMode: ViewMode): { width: number; minHeight: number } {
  if (viewMode === 'web') {
    return { width: 960, minHeight: 820 };
  }
  if (viewMode === 'read') {
    return { width: 700, minHeight: 860 };
  }
  const sizes = {
    letter: { w: 816, h: 1056 }, // 8.5x11 at 96dpi
    a4: { w: 794, h: 1123 },
    legal: { w: 816, h: 1344 },
  };
  const base = sizes[doc.settings.pageSize];
  return doc.settings.orientation === 'landscape'
    ? { width: base.h, minHeight: base.w }
    : { width: base.w, minHeight: base.h };
}

function getThemeVars(theme: WordDocument['settings']['themeName']): React.CSSProperties {
  switch (theme) {
    case 'Editorial Serif':
      return {
        '--doc-body-font': "'Source Serif 4', Georgia, serif",
        '--doc-heading-font': "'Source Serif 4', Georgia, serif",
        '--doc-accent': '#5c2d50',
        '--doc-table-accent': '#5c2d50',
      } as React.CSSProperties;
    case 'Minimal Sans':
      return {
        '--doc-body-font': "'Inter', system-ui, sans-serif",
        '--doc-heading-font': "'Inter', system-ui, sans-serif",
        '--doc-accent': '#1f2937',
        '--doc-table-accent': '#374151',
      } as React.CSSProperties;
    case 'Classic Blue':
      return {
        '--doc-body-font': "'Source Serif 4', Georgia, serif",
        '--doc-heading-font': "'Source Sans 3', system-ui, sans-serif",
        '--doc-accent': '#1e4e8c',
        '--doc-table-accent': '#1e4e8c',
      } as React.CSSProperties;
    default:
      return {
        '--doc-body-font': "'Source Sans 3', 'Inter', system-ui, sans-serif",
        '--doc-heading-font': "'Source Sans 3', 'Inter', system-ui, sans-serif",
        '--doc-accent': '#0f4761',
        '--doc-table-accent': '#156082',
      } as React.CSSProperties;
  }
}

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({
  doc,
  syncToken,
  prefs,
  viewMode,
  focusMode,
  zoom,
  editorRef,
  onBodyChange,
  onSelectionChange,
  onReplyComment,
  onResolveComment,
  onDeleteComment,
  onExitFocus,
}) => {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const dims = getPageDimensionsPx(doc, viewMode);
  const scale = zoom / 100;

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== doc.bodyHtml) {
      editorRef.current.innerHTML = doc.bodyHtml;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id, syncToken]);

  const padTop = Math.round(doc.settings.margins.top * 76);
  const padRight = Math.round(doc.settings.margins.right * 84);
  const padBottom = Math.round(doc.settings.margins.bottom * 76);
  const padLeft = Math.round(doc.settings.margins.left * 84);

  const rulerInches = Math.round(dims.width / 96);

  const handleBeforeInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (!doc.settings.trackChanges) return;
    const native = e.nativeEvent as InputEvent;
    if (native.inputType === 'insertText' && native.data) {
      e.preventDefault();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (!range.collapsed) {
        const del = document.createElement('del');
        del.className = 'wc-del';
        del.appendChild(range.extractContents());
        range.insertNode(del);
        range.setStartAfter(del);
      }
      const ins = document.createElement('ins');
      ins.className = 'wc-ins';
      ins.textContent = native.data;
      range.insertNode(ins);
      range.setStartAfter(ins);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
      if (editorRef.current) {
        onBodyChange(editorRef.current.innerHTML, 'Tracked insertion');
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (doc.settings.trackChanges && e.key === 'Backspace') {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        e.preventDefault();
        const range = sel.getRangeAt(0);
        const del = document.createElement('del');
        del.className = 'wc-del';
        del.appendChild(range.extractContents());
        range.insertNode(del);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        if (editorRef.current) {
          onBodyChange(editorRef.current.innerHTML, 'Tracked deletion');
        }
      }
    }
  };

  return (
    <div className="wc-canvas-shell">
      {focusMode && (
        <div className="wc-focus-bar">
          <span style={{ fontSize: 12, alignSelf: 'center' }}>Focus Mode</span>
          <button
            type="button"
            className="wc-btn"
            style={{ height: 24, padding: '0 10px', fontSize: 11.5 }}
            onClick={onExitFocus}
          >
            Exit Focus (Esc)
          </button>
        </div>
      )}

      {!focusMode && prefs.showRuler && viewMode === 'print' && (
        <div className="wc-ruler-h">
          <div
            className="wc-ruler-track"
            style={{ width: dims.width * scale }}
          >
            <div
              className="wc-ruler-margin"
              style={{ left: 0, width: padLeft * scale }}
            />
            <div
              className="wc-ruler-margin"
              style={{ right: 0, width: padRight * scale }}
            />
            {Array.from({ length: rulerInches + 1 }).map((_, inch) => (
              <span
                key={inch}
                style={{
                  position: 'absolute',
                  left: inch * 96 * scale + 2,
                  top: 3,
                  borderLeft: '1px solid var(--wc-border)',
                  paddingLeft: 2,
                  height: 14,
                }}
              >
                {inch > 0 && inch < rulerInches ? inch : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        className={`wc-desk-scroll ${viewMode === 'read' ? 'read-mode' : ''} ${
          focusMode ? 'focus-mode' : ''
        }`}
      >
        <div
          style={{
            width: dims.width * scale,
            minHeight: dims.minHeight * scale,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <article
            className={`wc-page-sheet ${prefs.showGridlines ? 'gridlines' : ''} ${
              doc.settings.pageBorder ? 'page-border' : ''
            }`}
            style={{
              ...getThemeVars(doc.settings.themeName),
              width: dims.width,
              minHeight: dims.minHeight,
              padding: `${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`,
              backgroundColor: doc.settings.pageColor || '#ffffff',
              transform: `scale(${scale})`,
            }}
          >
            {doc.settings.watermark && (
              <div className="wc-watermark">
                <span
                  style={{
                    transform: doc.settings.watermark.diagonal ? 'rotate(-35deg)' : 'none',
                    opacity: doc.settings.watermark.semitransparent ? 0.28 : 0.65,
                  }}
                >
                  {doc.settings.watermark.text}
                </span>
              </div>
            )}

            {doc.settings.lineNumbers && (
              <div className="wc-line-numbers" style={{ paddingTop: padTop + 42 }}>
                {Array.from({ length: 34 }).map((_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
            )}

            {viewMode === 'print' && (
              <div className={`wc-page-header ${!doc.headerLeft && !doc.headerRight ? 'empty' : ''}`}>
                <span>{doc.headerLeft}</span>
                <span>{doc.headerRight}</span>
              </div>
            )}

            <div
              ref={editorRef}
              className={`wc-editor ${doc.settings.showMarks ? 'show-marks' : ''}`}
              contentEditable={viewMode !== 'read'}
              suppressContentEditableWarning
              spellCheck
              onBeforeInput={handleBeforeInput}
              onKeyDown={handleKeyDown}
              onInput={() => {
                if (editorRef.current) {
                  onBodyChange(editorRef.current.innerHTML, 'Typing');
                }
              }}
              onMouseUp={onSelectionChange}
              onKeyUp={onSelectionChange}
            />

            {viewMode === 'print' && doc.showFooterPageNumbers && (
              <div className="wc-page-footer">1</div>
            )}
          </article>
        </div>

        {!focusMode && doc.settings.showComments && doc.comments.length > 0 && (
          <aside className="wc-comments-rail" aria-label="Comments">
            {doc.comments.map((c: DocComment) => (
              <div
                key={c.id}
                className={`wc-comment-card ${c.resolved ? 'resolved' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong style={{ fontSize: 12 }}>{c.author}</strong>
                  <span style={{ fontSize: 10.5, color: 'var(--wc-text-muted)' }}>
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {c.quote && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--wc-text-muted)',
                      borderLeft: '2px solid var(--wc-border)',
                      paddingLeft: 6,
                      marginBottom: 6,
                      fontStyle: 'italic',
                    }}
                  >
                    “{c.quote.slice(0, 64)}”
                  </div>
                )}
                <div style={{ marginBottom: 8, lineHeight: 1.35 }}>{c.text}</div>

                {c.replies.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      borderTop: '1px solid var(--wc-border-subtle)',
                      paddingTop: 6,
                      marginTop: 6,
                      fontSize: 11.5,
                    }}
                  >
                    <strong>{r.author}: </strong>
                    <span>{r.text}</span>
                  </div>
                ))}

                <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                  <input
                    type="text"
                    placeholder="Reply…"
                    value={replyDrafts[c.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && replyDrafts[c.id]?.trim()) {
                        onReplyComment(c.id, replyDrafts[c.id].trim());
                        setReplyDrafts((prev) => ({ ...prev, [c.id]: '' }));
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: 24,
                      padding: '0 6px',
                      borderRadius: 4,
                      border: '1px solid var(--wc-border)',
                      background: 'var(--wc-surface-alt)',
                      color: 'var(--wc-text)',
                      fontSize: 11.5,
                    }}
                  />
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title={c.resolved ? 'Reopen comment' : 'Resolve comment'}
                    onClick={() => onResolveComment(c.id)}
                  >
                    <WordIcon name="resolve" size={13} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Delete comment"
                    onClick={() => onDeleteComment(c.id)}
                  >
                    <WordIcon name="deleteComment" size={13} />
                  </button>
                </div>
              </div>
            ))}
          </aside>
        )}
      </div>
    </div>
  );
};

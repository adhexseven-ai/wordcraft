import React, { useState } from 'react';
import { DocSource, WordDocument } from '../model/types';
import { countTextStats, htmlToPlainText } from '../model/io';

export type ActiveModal =
  | null
  | { type: 'findReplace'; mode: 'find' | 'replace'; initialQuery?: string }
  | { type: 'wordCount' }
  | { type: 'sources' }
  | { type: 'headerFooter' }
  | { type: 'link' }
  | { type: 'comment'; quote: string }
  | { type: 'spellCheck' };

interface ModalsProps {
  modal: ActiveModal;
  doc: WordDocument;
  onClose: () => void;
  onFind: (query: string) => boolean;
  onReplaceAll: (find: string, replaceWith: string) => number;
  onAddSource: (src: Omit<DocSource, 'id'>) => void;
  onInsertCitationFromSource: (src: DocSource) => void;
  onUpdateHeaderFooter: (headerLeft: string, headerRight: string, showFooterPageNumbers: boolean) => void;
  onConfirmLink: (url: string, text: string) => void;
  onConfirmComment: (text: string) => void;
}

const COMMON_MISSPELLINGS: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  seperate: 'separate',
  occured: 'occurred',
  definately: 'definitely',
  accomodate: 'accommodate',
  untill: 'until',
  becuase: 'because',
  wich: 'which',
  adn: 'and',
  thier: 'their',
  tihs: 'this',
  waht: 'what',
};

export const Modals: React.FC<ModalsProps> = ({
  modal,
  doc,
  onClose,
  onFind,
  onReplaceAll,
  onAddSource,
  onInsertCitationFromSource,
  onUpdateHeaderFooter,
  onConfirmLink,
  onConfirmComment,
}) => {
  const [findQuery, setFindQuery] = useState(
    modal?.type === 'findReplace' && modal.initialQuery ? modal.initialQuery : ''
  );
  const [replaceText, setReplaceText] = useState('');
  const [findMsg, setFindMsg] = useState<string | null>(null);

  const [headerLeft, setHeaderLeft] = useState(doc.headerLeft);
  const [headerRight, setHeaderRight] = useState(doc.headerRight);
  const [showFooterNums, setShowFooterNums] = useState(doc.showFooterPageNumbers);

  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');
  const [commentText, setCommentText] = useState('');

  const [newSource, setNewSource] = useState<Omit<DocSource, 'id'>>({
    tag: '',
    kind: 'book',
    author: '',
    title: '',
    year: '2026',
    publisher: '',
    url: '',
  });

  if (!modal) return null;

  return (
    <div className="wc-modal-backdrop" onMouseDown={onClose}>
      <div className="wc-modal" onMouseDown={(e) => e.stopPropagation()}>
        {modal.type === 'findReplace' && (
          <>
            <h3>{modal.mode === 'replace' ? 'Find and Replace' : 'Find'}</h3>
            <div className="wc-field">
              <label>Find what</label>
              <input
                type="text"
                autoFocus
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && findQuery.trim()) {
                    const ok = onFind(findQuery.trim());
                    setFindMsg(ok ? 'Highlighted next match.' : 'No match found.');
                  }
                }}
              />
            </div>
            {modal.mode === 'replace' && (
              <div className="wc-field">
                <label>Replace with</label>
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                />
              </div>
            )}
            {findMsg && (
              <p style={{ fontSize: 12, color: 'var(--wc-accent)', margin: '4px 0 10px' }}>{findMsg}</p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button type="button" className="wc-btn" onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className="wc-btn"
                onClick={() => {
                  if (!findQuery.trim()) return;
                  const ok = onFind(findQuery.trim());
                  setFindMsg(ok ? 'Found match.' : 'No match found.');
                }}
              >
                Find Next
              </button>
              {modal.mode === 'replace' && (
                <button
                  type="button"
                  className="wc-btn primary"
                  onClick={() => {
                    if (!findQuery.trim()) return;
                    const count = onReplaceAll(findQuery.trim(), replaceText);
                    setFindMsg(`Replaced ${count} occurrence${count === 1 ? '' : 's'}.`);
                  }}
                >
                  Replace All
                </button>
              )}
            </div>
          </>
        )}

        {modal.type === 'wordCount' && (() => {
          const s = countTextStats(htmlToPlainText(doc.bodyHtml));
          const readMin = Math.max(1, Math.ceil(s.words / 220));
          return (
            <>
              <h3>Word Count</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', rowGap: 8, marginBottom: 16 }}>
                <span>Words</span>
                <strong>{s.words}</strong>
                <span>Characters (no spaces)</span>
                <strong>{s.charsNoSpaces}</strong>
                <span>Characters (with spaces)</span>
                <strong>{s.chars}</strong>
                <span>Paragraphs</span>
                <strong>{s.paragraphs}</strong>
                <span>Estimated reading time</span>
                <strong>~{readMin} min</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="wc-btn primary" onClick={onClose}>
                  Close
                </button>
              </div>
            </>
          );
        })()}

        {modal.type === 'headerFooter' && (
          <>
            <h3>Header & Footer</h3>
            <div className="wc-field">
              <label>Header Left</label>
              <input
                type="text"
                value={headerLeft}
                onChange={(e) => setHeaderLeft(e.target.value)}
              />
            </div>
            <div className="wc-field">
              <label>Header Right</label>
              <input
                type="text"
                value={headerRight}
                onChange={(e) => setHeaderRight(e.target.value)}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <input
                type="checkbox"
                checked={showFooterNums}
                onChange={(e) => setShowFooterNums(e.target.checked)}
              />
              <span>Show centered page number in footer</span>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" className="wc-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="wc-btn primary"
                onClick={() => {
                  onUpdateHeaderFooter(headerLeft, headerRight, showFooterNums);
                  onClose();
                }}
              >
                Apply
              </button>
            </div>
          </>
        )}

        {modal.type === 'link' && (
          <>
            <h3>Insert Link</h3>
            <div className="wc-field">
              <label>Text to display</label>
              <input
                type="text"
                placeholder="Optional if text is already selected"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
              />
            </div>
            <div className="wc-field">
              <label>Address (URL)</label>
              <input
                type="url"
                autoFocus
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" className="wc-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="wc-btn primary"
                onClick={() => {
                  if (linkUrl.trim()) {
                    onConfirmLink(linkUrl.trim(), linkText.trim());
                    onClose();
                  }
                }}
              >
                Insert
              </button>
            </div>
          </>
        )}

        {modal.type === 'comment' && (
          <>
            <h3>New Comment</h3>
            {modal.quote && (
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--wc-text-muted)',
                  borderLeft: '2px solid var(--wc-accent)',
                  paddingLeft: 8,
                  marginBottom: 10,
                  fontStyle: 'italic',
                }}
              >
                On: “{modal.quote.slice(0, 100)}”
              </div>
            )}
            <div className="wc-field">
              <label>Comment</label>
              <textarea
                rows={3}
                autoFocus
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button type="button" className="wc-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="wc-btn primary"
                onClick={() => {
                  if (commentText.trim()) {
                    onConfirmComment(commentText.trim());
                    onClose();
                  }
                }}
              >
                Post Comment
              </button>
            </div>
          </>
        )}

        {modal.type === 'sources' && (
          <>
            <h3>Source Manager ({doc.settings.bibStyle})</h3>
            <div style={{ maxHeight: 170, overflowY: 'auto', marginBottom: 12 }}>
              {doc.sources.map((src) => (
                <div
                  key={src.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px',
                    borderBottom: '1px solid var(--wc-border-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 12.5 }}>{src.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>
                      {src.author} ({src.year})
                    </div>
                  </div>
                  <button
                    type="button"
                    className="wc-btn"
                    style={{ height: 26, fontSize: 11.5 }}
                    onClick={() => {
                      onInsertCitationFromSource(src);
                      onClose();
                    }}
                  >
                    Cite
                  </button>
                </div>
              ))}
            </div>
            <div className="wc-field">
              <label>Add Source — Author</label>
              <input
                type="text"
                placeholder="Last, First"
                value={newSource.author}
                onChange={(e) => setNewSource({ ...newSource, author: e.target.value })}
              />
            </div>
            <div className="wc-field">
              <label>Title</label>
              <input
                type="text"
                value={newSource.title}
                onChange={(e) => setNewSource({ ...newSource, title: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="wc-field" style={{ flex: 1 }}>
                <label>Year</label>
                <input
                  type="text"
                  value={newSource.year}
                  onChange={(e) => setNewSource({ ...newSource, year: e.target.value })}
                />
              </div>
              <div className="wc-field" style={{ flex: 2 }}>
                <label>Publisher</label>
                <input
                  type="text"
                  value={newSource.publisher}
                  onChange={(e) => setNewSource({ ...newSource, publisher: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
              <button type="button" className="wc-btn" onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className="wc-btn primary"
                onClick={() => {
                  if (newSource.author.trim() && newSource.title.trim()) {
                    onAddSource({
                      ...newSource,
                      tag: `${newSource.author.split(',')[0].trim()}${newSource.year}`,
                    });
                    setNewSource({
                      tag: '',
                      kind: 'book',
                      author: '',
                      title: '',
                      year: '2026',
                      publisher: '',
                      url: '',
                    });
                  }
                }}
              >
                Add Source
              </button>
            </div>
          </>
        )}

        {modal.type === 'spellCheck' && (() => {
          const text = htmlToPlainText(doc.bodyHtml);
          const words = text.match(/\b[a-zA-Z]+\b/g) || [];
          const issues = words.filter((w) => COMMON_MISSPELLINGS[w.toLowerCase()]);
          return (
            <>
              <h3>Spelling & Grammar Check</h3>
              {issues.length === 0 ? (
                <p style={{ color: 'var(--wc-text-muted)' }}>
                  Spelling and grammar check is complete. No common issues detected.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                  {issues.slice(0, 8).map((w, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 8px',
                        border: '1px solid var(--wc-border)',
                        borderRadius: 5,
                      }}
                    >
                      <span>
                        <strong style={{ color: 'var(--wc-danger)' }}>{w}</strong> →{' '}
                        <strong>{COMMON_MISSPELLINGS[w.toLowerCase()]}</strong>
                      </span>
                      <button
                        type="button"
                        className="wc-btn"
                        style={{ height: 24, fontSize: 11.5 }}
                        onClick={() => onReplaceAll(w, COMMON_MISSPELLINGS[w.toLowerCase()])}
                      >
                        Fix
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="wc-btn primary" onClick={onClose}>
                  Done
                </button>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
};

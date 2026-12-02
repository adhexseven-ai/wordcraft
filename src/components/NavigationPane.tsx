import React, { useMemo, useState } from 'react';
import { WordIcon } from './WordIcon';

interface HeadingNode {
  index: number;
  level: number;
  text: string;
}

interface NavigationPaneProps {
  bodyHtml: string;
  onJumpToHeading: (index: number) => void;
  onFindText: (query: string) => void;
  onClose: () => void;
}

export const NavigationPane: React.FC<NavigationPaneProps> = ({
  bodyHtml,
  onJumpToHeading,
  onFindText,
  onClose,
}) => {
  const [tab, setTab] = useState<'headings' | 'results'>('headings');
  const [search, setSearch] = useState('');

  const { headings, matches } = useMemo(() => {
    const div = document.createElement('div');
    div.innerHTML = bodyHtml;
    const hList: HeadingNode[] = [];
    const elements = div.querySelectorAll('h1, h2, h3, .wc-style-title');
    elements.forEach((el, idx) => {
      const txt = (el.textContent || '').trim();
      if (!txt) return;
      const tag = el.tagName.toLowerCase();
      const level = el.classList.contains('wc-style-title')
        ? 0
        : tag === 'h1'
          ? 1
          : tag === 'h2'
            ? 2
            : 3;
      hList.push({ index: idx, level, text: txt });
    });

    const mList: string[] = [];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const blocks = div.querySelectorAll('p, h1, h2, h3, li, blockquote, td, th');
      blocks.forEach((b) => {
        const txt = (b.textContent || '').trim();
        if (txt.toLowerCase().includes(q)) {
          mList.push(txt);
        }
      });
    }
    return { headings: hList, matches: mList };
  }, [bodyHtml, search]);

  return (
    <aside className="wc-nav-pane" aria-label="Navigation">
      <div className="wc-nav-header">
        <span>Navigation</span>
        <button type="button" className="wc-icon-btn" title="Close Navigation Pane" onClick={onClose}>
          <WordIcon name="close" size={14} />
        </button>
      </div>

      <div className="wc-nav-search">
        <input
          type="text"
          placeholder="Search document…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (e.target.value.trim()) setTab('results');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && search.trim()) {
              onFindText(search.trim());
            }
          }}
        />
      </div>

      <div className="wc-nav-tabs">
        <button
          type="button"
          className={`wc-nav-tab ${tab === 'headings' ? 'active' : ''}`}
          onClick={() => setTab('headings')}
        >
          Headings
        </button>
        <button
          type="button"
          className={`wc-nav-tab ${tab === 'results' ? 'active' : ''}`}
          onClick={() => setTab('results')}
        >
          Results {search.trim() ? `(${matches.length})` : ''}
        </button>
      </div>

      <div className="wc-nav-body">
        {tab === 'headings' ? (
          headings.length === 0 ? (
            <div style={{ color: 'var(--wc-text-muted)', fontSize: 12, padding: '8px 6px' }}>
              Headings you add with Title or Heading styles appear here.
            </div>
          ) : (
            headings.map((h) => (
              <button
                key={`${h.index}-${h.text}`}
                type="button"
                className="wc-nav-heading-item"
                style={{
                  paddingLeft: 8 + h.level * 12,
                  fontWeight: h.level <= 1 ? 600 : 400,
                }}
                onClick={() => onJumpToHeading(h.index)}
                title={h.text}
              >
                {h.text}
              </button>
            ))
          )
        ) : matches.length === 0 ? (
          <div style={{ color: 'var(--wc-text-muted)', fontSize: 12, padding: '8px 6px' }}>
            {search.trim() ? 'No matches in the document.' : 'Type above to search the document.'}
          </div>
        ) : (
          matches.slice(0, 40).map((snippet, idx) => (
            <button
              key={idx}
              type="button"
              className="wc-nav-heading-item"
              style={{
                whiteSpace: 'normal',
                lineHeight: 1.35,
                borderBottom: '1px solid var(--wc-border-subtle)',
                borderRadius: 0,
                padding: '7px 6px',
              }}
              onClick={() => onFindText(search.trim())}
            >
              {snippet.slice(0, 110)}
              {snippet.length > 110 ? '…' : ''}
            </button>
          ))
        )}
      </div>
    </aside>
  );
};

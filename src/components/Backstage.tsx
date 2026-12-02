import React, { useRef, useState } from 'react';
import { AppPrefs, AppearanceMode, BackstagePage, RecentDocEntry, WordDocument } from '../model/types';
import { TEMPLATES } from '../model/templates';
import { countTextStats, htmlToPlainText } from '../model/io';
import { WordIcon } from './WordIcon';

interface BackstageProps {
  page: BackstagePage;
  doc: WordDocument;
  prefs: AppPrefs;
  recentDocs: RecentDocEntry[];
  onClose: () => void;
  onSelectPage: (page: BackstagePage) => void;
  onNewFromTemplate: (templateId: string) => void;
  onOpenRecent: (id: string) => void;
  onDeleteRecent: (id: string) => void;
  onImportFile: (file: File) => void;
  onSaveLocal: () => void;
  onExportFormat: (fmt: 'docx' | 'md' | 'html' | 'txt') => void;
  onPrint: () => void;
  onUpdateDocMeta: (patch: Partial<WordDocument>) => void;
  onUpdatePrefs: (patch: Partial<AppPrefs>) => void;
}

const RAIL_ITEMS: { id: BackstagePage; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'homeFolder' },
  { id: 'new', label: 'New', icon: 'blankPage' },
  { id: 'open', label: 'Open', icon: 'open' },
  { id: 'info', label: 'Info', icon: 'info' },
  { id: 'save', label: 'Save', icon: 'save' },
  { id: 'export', label: 'Export', icon: 'export' },
  { id: 'print', label: 'Print', icon: 'print' },
  { id: 'options', label: 'Options', icon: 'options' },
];

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

export const Backstage: React.FC<BackstageProps> = ({
  page,
  doc,
  prefs,
  recentDocs,
  onClose,
  onSelectPage,
  onNewFromTemplate,
  onOpenRecent,
  onDeleteRecent,
  onImportFile,
  onSaveLocal,
  onExportFormat,
  onPrint,
  onUpdateDocMeta,
  onUpdatePrefs,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const stats = countTextStats(htmlToPlainText(doc.bodyHtml));

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      await onImportFile(file);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Unable to open file');
    }
    e.target.value = '';
  };

  return (
    <div className="wc-backstage" role="dialog" aria-label="File">
      <nav className="wc-backstage-rail">
        <button type="button" className="wc-backstage-back" onClick={onClose}>
          <WordIcon name="chevronLeft" size={16} />
          <span>Back to document</span>
        </button>
        {RAIL_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`wc-backstage-nav ${page === item.id ? 'active' : ''}`}
            onClick={() => {
              if (item.id === 'save') {
                onSaveLocal();
                onClose();
              } else {
                onSelectPage(item.id);
              }
            }}
          >
            <WordIcon name={item.icon} size={16} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="wc-backstage-content">
        <input
          ref={fileInputRef}
          type="file"
          accept=".docx,.md,.markdown,.txt,.html,.htm"
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />

        {(page === 'home' || page === 'new') && (
          <>
            <h1 className="wc-backstage-title">{page === 'home' ? getGreeting() : 'New'}</h1>
            <div className="wc-template-grid">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="wc-template-card"
                  onClick={() => onNewFromTemplate(tpl.id)}
                >
                  <div className="wc-template-thumb">
                    {tpl.id === 'blank' && <div style={{ color: '#9aa4b2' }}>Empty document</div>}
                    {tpl.id === 'sample' && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 4 }}>
                          The Open Studio Handbook
                        </div>
                        <div style={{ color: '#0f4761', fontWeight: 600, marginBottom: 3 }}>
                          Why share a studio?
                        </div>
                        <div>Every Thursday evening the old print shop on Alder Street fills with makers…</div>
                      </div>
                    )}
                    {tpl.id === 'letter' && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 4 }}>Your Name</div>
                        <div style={{ marginBottom: 6 }}>Dear Recipient,</div>
                        <div>Start with a sentence that says why you are writing…</div>
                      </div>
                    )}
                    {tpl.id === 'resume' && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 4 }}>Alex Rivera</div>
                        <div style={{ color: '#0f4761', fontWeight: 600 }}>Experience</div>
                        <div>Lead Illustrator, Harbor Books…</div>
                      </div>
                    )}
                    {tpl.id === 'report' && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 4 }}>Report Title</div>
                        <div style={{ color: '#0f4761', fontWeight: 600 }}>Summary</div>
                        <div>Summarise the findings in two or three sentences…</div>
                      </div>
                    )}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{tpl.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>{tpl.subtitle}</div>
                </button>
              ))}
            </div>

            {page === 'home' && (
              <>
                <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 10px' }}>Recent</h2>
                {recentDocs.length === 0 ? (
                  <p style={{ color: 'var(--wc-text-muted)' }}>
                    Documents you save locally will appear here.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 680 }}>
                    {recentDocs.map((entry) => (
                      <div
                        key={entry.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          background: 'var(--wc-surface)',
                          border: '1px solid var(--wc-border)',
                          borderRadius: 7,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenRecent(entry.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'inherit',
                            textAlign: 'left',
                            cursor: 'pointer',
                            flex: 1,
                          }}
                        >
                          <div style={{ fontWeight: 600 }}>{entry.title}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--wc-text-muted)' }}>
                            {entry.wordCount} words · Updated{' '}
                            {new Date(entry.updatedAt).toLocaleString()}
                          </div>
                        </button>
                        <button
                          type="button"
                          className="wc-icon-btn"
                          title="Remove from recent"
                          onClick={() => onDeleteRecent(entry.id)}
                        >
                          <WordIcon name="close" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {page === 'open' && (
          <>
            <h1 className="wc-backstage-title">Open</h1>
            <p style={{ color: 'var(--wc-text-muted)', marginBottom: 16 }}>
              Open a <code>.docx</code>, Markdown (<code>.md</code>), HTML, or plain text file from
              your computer.
            </p>
            <button
              type="button"
              className="wc-btn primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <WordIcon name="folder" size={15} />
              <span>Browse Files…</span>
            </button>
            {importError && (
              <p style={{ color: 'var(--wc-danger)', marginTop: 12 }}>{importError}</p>
            )}
          </>
        )}

        {page === 'info' && (
          <>
            <h1 className="wc-backstage-title">Info</h1>
            <div style={{ maxWidth: 460 }}>
              <div className="wc-field">
                <label>Title</label>
                <input
                  type="text"
                  value={doc.title}
                  onChange={(e) => onUpdateDocMeta({ title: e.target.value })}
                />
              </div>
              <div className="wc-field">
                <label>Author</label>
                <input
                  type="text"
                  value={doc.author}
                  onChange={(e) => onUpdateDocMeta({ author: e.target.value })}
                />
              </div>
              <div className="wc-field">
                <label>Subject</label>
                <input
                  type="text"
                  value={doc.subject}
                  onChange={(e) => onUpdateDocMeta({ subject: e.target.value })}
                />
              </div>
              <div
                style={{
                  marginTop: 18,
                  padding: 14,
                  borderRadius: 8,
                  background: 'var(--wc-surface)',
                  border: '1px solid var(--wc-border)',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>Words</div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{stats.words}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>Characters</div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{stats.chars}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>Paragraphs</div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{stats.paragraphs}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>Comments</div>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{doc.comments.length}</div>
                </div>
              </div>
            </div>
          </>
        )}

        {page === 'export' && (
          <>
            <h1 className="wc-backstage-title">Export</h1>
            <p style={{ color: 'var(--wc-text-muted)', marginBottom: 16 }}>
              Download your document as an Office Open XML file, Markdown, HTML, plain text, or PDF.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="wc-btn primary" onClick={() => onExportFormat('docx')}>
                <WordIcon name="export" size={15} />
                <span>Word Document (.docx)</span>
              </button>
              <button type="button" className="wc-btn" onClick={onPrint}>
                <WordIcon name="print" size={15} />
                <span>Print / Save PDF</span>
              </button>
              <button type="button" className="wc-btn" onClick={() => onExportFormat('md')}>
                <WordIcon name="markdownSource" size={15} />
                <span>Markdown (.md)</span>
              </button>
              <button type="button" className="wc-btn" onClick={() => onExportFormat('html')}>
                <WordIcon name="webLayout" size={15} />
                <span>Web Page (.html)</span>
              </button>
              <button type="button" className="wc-btn" onClick={() => onExportFormat('txt')}>
                <WordIcon name="file" size={15} />
                <span>Plain Text (.txt)</span>
              </button>
            </div>
          </>
        )}

        {page === 'print' && (
          <>
            <h1 className="wc-backstage-title">Print</h1>
            <p style={{ color: 'var(--wc-text-muted)', marginBottom: 16 }}>
              Page size: <b>{doc.settings.pageSize.toUpperCase()}</b> · Orientation:{' '}
              <b>{doc.settings.orientation}</b> · Margins: <b>{doc.settings.margins.left}"</b>
            </p>
            <button type="button" className="wc-btn primary" onClick={onPrint}>
              <WordIcon name="print" size={15} />
              <span>Print Document / Save as PDF</span>
            </button>
          </>
        )}

        {page === 'options' && (
          <>
            <h1 className="wc-backstage-title">WordCraft Options</h1>
            <div style={{ maxWidth: 420 }}>
              <div className="wc-field">
                <label>User Name (for comments & tracked changes)</label>
                <input
                  type="text"
                  value={prefs.author}
                  onChange={(e) => onUpdatePrefs({ author: e.target.value })}
                />
              </div>
              <div className="wc-field">
                <label>Interface Theme</label>
                <select
                  value={prefs.appearance}
                  onChange={(e) => onUpdatePrefs({ appearance: e.target.value as AppearanceMode })}
                >
                  <option value="system">Match System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <input
                  type="checkbox"
                  checked={prefs.showRuler}
                  onChange={(e) => onUpdatePrefs({ showRuler: e.target.checked })}
                />
                <span>Show horizontal ruler</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={prefs.showNavPane}
                  onChange={(e) => onUpdatePrefs({ showNavPane: e.target.checked })}
                />
                <span>Show Navigation Pane</span>
              </label>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

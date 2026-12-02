import React, { useState, useRef, useEffect } from 'react';
import {
  AppPrefs,
  BibStyle,
  FONT_FAMILIES,
  FONT_SIZES,
  HIGHLIGHT_COLORS,
  MarginPreset,
  RibbonTab,
  THEME_COLORS,
  ThemePreset,
  ViewMode,
  WordDocument,
} from '../model/types';
import { BUILTIN_STYLES } from '../model/templates';
import { WordIcon } from './WordIcon';

interface RibbonProps {
  activeTab: RibbonTab;
  doc: WordDocument;
  prefs: AppPrefs;
  viewMode: ViewMode;
  zoom: number;
  darkMode: boolean;
  activeStyleId: string;
  formatPainterActive: boolean;
  onSelectTab: (tab: RibbonTab) => void;
  onOpenBackstage: () => void;
  onExecCommand: (cmd: string, value?: string) => void;
  onApplyStyle: (styleId: string) => void;
  onToggleFormatPainter: () => void;
  onOpenFindReplace: (tab: 'find' | 'replace') => void;
  onInsertTable: (rows: number, cols: number) => void;
  onInsertPageBreak: () => void;
  onInsertHorizontalLine: () => void;
  onInsertDate: () => void;
  onInsertSymbol: (sym: string) => void;
  onInsertLink: () => void;
  onInsertImageFile: (file: File) => void;
  onAddComment: () => void;
  onInsertFootnote: () => void;
  onInsertToc: () => void;
  onInsertCitation: () => void;
  onOpenSourcesModal: () => void;
  onOpenWordCount: () => void;
  onOpenSpellCheck: () => void;
  onToggleTrackChanges: () => void;
  onAcceptAllChanges: () => void;
  onRejectAllChanges: () => void;
  onToggleShowMarks: () => void;
  onToggleShowComments: () => void;
  onUpdateSettings: (patch: Partial<WordDocument['settings']>) => void;
  onUpdatePrefs: (patch: Partial<AppPrefs>) => void;
  onSetViewMode: (mode: ViewMode) => void;
  onEnterFocusMode: () => void;
  onSetZoom: (zoom: number) => void;
  onToggleDarkMode: () => void;
  onEditHeaderFooter: () => void;
}

const TABS: RibbonTab[] = [
  'Home',
  'Insert',
  'Design',
  'Layout',
  'References',
  'Review',
  'View',
];

const SYMBOLS = ['—', '–', '•', '§', '¶', '©', '®', '™', '€', '£', '÷', '×', '≠', '≤', '≥', '→'];

export const Ribbon: React.FC<RibbonProps> = (props) => {
  const {
    activeTab,
    doc,
    prefs,
    viewMode,
    activeStyleId,
    formatPainterActive,
    onSelectTab,
    onOpenBackstage,
    onExecCommand,
    onApplyStyle,
    onToggleFormatPainter,
    onOpenFindReplace,
    onInsertTable,
    onInsertPageBreak,
    onInsertHorizontalLine,
    onInsertDate,
    onInsertSymbol,
    onInsertLink,
    onInsertImageFile,
    onAddComment,
    onInsertFootnote,
    onInsertToc,
    onInsertCitation,
    onOpenSourcesModal,
    onOpenWordCount,
    onOpenSpellCheck,
    onToggleTrackChanges,
    onAcceptAllChanges,
    onRejectAllChanges,
    onToggleShowMarks,
    onToggleShowComments,
    onUpdateSettings,
    onUpdatePrefs,
    onSetViewMode,
    onEnterFocusMode,
    onSetZoom,
    onToggleDarkMode,
    onEditHeaderFooter,
  } = props;

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [tableHover, setTableHover] = useState<{ r: number; c: number }>({ r: 3, c: 4 });
  const [lastFontColor, setLastFontColor] = useState('#156082');
  const [lastHighlight, setLastHighlight] = useState('#FFFF00');
  const [fontFamily, setFontFamily] = useState('Source Sans 3');
  const [fontSize, setFontSize] = useState('12');
  const ribbonRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ribbonRef.current && !ribbonRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const applyMarginPreset = (preset: MarginPreset) => {
    const map: Record<MarginPreset, WordDocument['settings']['margins']> = {
      normal: { top: 1, right: 1, bottom: 1, left: 1 },
      narrow: { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5 },
      moderate: { top: 1, right: 0.75, bottom: 1, left: 0.75 },
      wide: { top: 1, right: 1.75, bottom: 1, left: 1.75 },
    };
    onUpdateSettings({ margins: map[preset] });
    setOpenMenu(null);
  };

  const applyFontSize = (pt: number) => {
    setFontSize(String(pt));
    // execCommand fontSize uses 1..7, so we wrap selection with CSS span via fontSize or inline style
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      document.execCommand('fontSize', false, '4');
      const editor = document.querySelector('.wc-editor');
      editor?.querySelectorAll('font[size="4"]').forEach((f) => {
        const span = document.createElement('span');
        span.style.fontSize = `${pt}pt`;
        span.innerHTML = f.innerHTML;
        f.replaceWith(span);
      });
    }
  };

  return (
    <div className="wc-ribbon-container" ref={ribbonRef}>
      <div className="wc-ribbon-tabs" role="tablist">
        <button type="button" className="wc-tab-file" onClick={onOpenBackstage}>
          File
        </button>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`wc-tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => {
              onSelectTab(tab);
              setOpenMenu(null);
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="wc-ribbon-band">
        {activeTab === 'Home' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button
                  type="button"
                  className="wc-large-btn"
                  title="Paste from clipboard (Ctrl+V)"
                  onClick={async () => {
                    try {
                      const txt = await navigator.clipboard.readText();
                      onExecCommand('insertText', txt);
                    } catch {
                      onExecCommand('paste');
                    }
                  }}
                >
                  <WordIcon name="paste" size={22} />
                  <span>Paste</span>
                </button>
                <div className="wc-ribbon-group-cols">
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Cut (Ctrl+X)"
                    onClick={() => onExecCommand('cut')}
                  >
                    <WordIcon name="cut" size={14} />
                    <span>Cut</span>
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Copy (Ctrl+C)"
                    onClick={() => onExecCommand('copy')}
                  >
                    <WordIcon name="copy" size={14} />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    className={`wc-icon-btn ${formatPainterActive ? 'active' : ''}`}
                    title="Format Painter"
                    onClick={onToggleFormatPainter}
                  >
                    <WordIcon name="painter" size={14} />
                    <span>Painter</span>
                  </button>
                </div>
              </div>
              <div className="wc-ribbon-group-label">Clipboard</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-cols">
                <div className="wc-ribbon-row">
                  <select
                    className="wc-select"
                    aria-label="Font Family"
                    value={fontFamily}
                    onChange={(e) => {
                      setFontFamily(e.target.value);
                      onExecCommand('fontName', e.target.value);
                    }}
                    style={{ width: 130 }}
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    className="wc-select"
                    aria-label="Font Size"
                    value={fontSize}
                    onChange={(e) => applyFontSize(Number(e.target.value))}
                    style={{ width: 52 }}
                  >
                    {FONT_SIZES.map((s) => (
                      <option key={s} value={String(s)}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Increase Font Size"
                    onClick={() => applyFontSize(Math.min(72, Number(fontSize) + 2))}
                  >
                    <WordIcon name="grow" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Decrease Font Size"
                    onClick={() => applyFontSize(Math.max(8, Number(fontSize) - 2))}
                  >
                    <WordIcon name="shrink" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Clear All Formatting"
                    onClick={() => onExecCommand('removeFormat')}
                  >
                    <WordIcon name="clear" size={14} />
                  </button>
                </div>

                <div className="wc-ribbon-row">
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Bold (Ctrl+B)"
                    onClick={() => onExecCommand('bold')}
                  >
                    <WordIcon name="bold" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Italic (Ctrl+I)"
                    onClick={() => onExecCommand('italic')}
                  >
                    <WordIcon name="italic" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Underline (Ctrl+U)"
                    onClick={() => onExecCommand('underline')}
                  >
                    <WordIcon name="underline" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Strikethrough"
                    onClick={() => onExecCommand('strikeThrough')}
                  >
                    <WordIcon name="strike" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Subscript"
                    onClick={() => onExecCommand('subscript')}
                  >
                    <WordIcon name="subscript" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Superscript"
                    onClick={() => onExecCommand('superscript')}
                  >
                    <WordIcon name="superscript" size={14} />
                  </button>

                  <div className="wc-popover-anchor">
                    <button
                      type="button"
                      className="wc-icon-btn"
                      title="Text Highlight Color"
                      onClick={() => onExecCommand('hiliteColor', lastHighlight)}
                      style={{ borderBottom: `3px solid ${lastHighlight}` }}
                    >
                      <WordIcon name="highlight" size={14} />
                    </button>
                    <button
                      type="button"
                      className="wc-icon-btn"
                      style={{ minWidth: 14, padding: '0 2px' }}
                      onClick={() => setOpenMenu(openMenu === 'highlight' ? null : 'highlight')}
                    >
                      <WordIcon name="chevronDown" size={10} />
                    </button>
                    {openMenu === 'highlight' && (
                      <div className="wc-popover" style={{ minWidth: 150 }}>
                        <div className="wc-menu-heading">Highlight Colors</div>
                        <div className="wc-swatch-grid" style={{ gridTemplateColumns: 'repeat(5, 22px)' }}>
                          {HIGHLIGHT_COLORS.map((h) => (
                            <button
                              key={h.hex}
                              type="button"
                              className="wc-swatch"
                              title={h.name}
                              style={{ background: h.hex }}
                              onClick={() => {
                                setLastHighlight(h.hex);
                                onExecCommand('hiliteColor', h.hex);
                                setOpenMenu(null);
                              }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          className="wc-menu-item"
                          onClick={() => {
                            onExecCommand('hiliteColor', 'transparent');
                            setOpenMenu(null);
                          }}
                        >
                          No Color
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="wc-popover-anchor">
                    <button
                      type="button"
                      className="wc-icon-btn"
                      title="Font Color"
                      onClick={() => onExecCommand('foreColor', lastFontColor)}
                      style={{ borderBottom: `3px solid ${lastFontColor}` }}
                    >
                      <WordIcon name="fontcolor" size={14} />
                    </button>
                    <button
                      type="button"
                      className="wc-icon-btn"
                      style={{ minWidth: 14, padding: '0 2px' }}
                      onClick={() => setOpenMenu(openMenu === 'fontColor' ? null : 'fontColor')}
                    >
                      <WordIcon name="chevronDown" size={10} />
                    </button>
                    {openMenu === 'fontColor' && (
                      <div className="wc-popover" style={{ minWidth: 168 }}>
                        <div className="wc-menu-heading">Theme Colors</div>
                        <div className="wc-swatch-grid">
                          {THEME_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              className="wc-swatch"
                              title={c}
                              style={{ background: c }}
                              onClick={() => {
                                setLastFontColor(c);
                                onExecCommand('foreColor', c);
                                onUpdatePrefs({
                                  recentColors: [c, ...prefs.recentColors.filter((x) => x !== c)].slice(0, 6),
                                });
                                setOpenMenu(null);
                              }}
                            />
                          ))}
                        </div>
                        {prefs.recentColors.length > 0 && (
                          <>
                            <div className="wc-menu-heading">Recent Colors</div>
                            <div className="wc-swatch-grid">
                              {prefs.recentColors.map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  className="wc-swatch"
                                  style={{ background: c }}
                                  onClick={() => {
                                    setLastFontColor(c);
                                    onExecCommand('foreColor', c);
                                    setOpenMenu(null);
                                  }}
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="wc-ribbon-group-label">Font</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-cols">
                <div className="wc-ribbon-row">
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Bullets"
                    onClick={() => onExecCommand('insertUnorderedList')}
                  >
                    <WordIcon name="bullets" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Numbering"
                    onClick={() => onExecCommand('insertOrderedList')}
                  >
                    <WordIcon name="numbering" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Decrease Indent"
                    onClick={() => onExecCommand('outdent')}
                  >
                    <WordIcon name="outdent" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Increase Indent"
                    onClick={() => onExecCommand('indent')}
                  >
                    <WordIcon name="indent" size={14} />
                  </button>
                  <button
                    type="button"
                    className={`wc-icon-btn ${doc.settings.showMarks ? 'active' : ''}`}
                    title="Show/Hide Formatting Marks (¶)"
                    onClick={onToggleShowMarks}
                  >
                    <WordIcon name="pilcrow" size={14} />
                  </button>
                </div>
                <div className="wc-ribbon-row">
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Align Left"
                    onClick={() => onExecCommand('justifyLeft')}
                  >
                    <WordIcon name="alignLeft" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Center"
                    onClick={() => onExecCommand('justifyCenter')}
                  >
                    <WordIcon name="alignCenter" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Align Right"
                    onClick={() => onExecCommand('justifyRight')}
                  >
                    <WordIcon name="alignRight" size={14} />
                  </button>
                  <button
                    type="button"
                    className="wc-icon-btn"
                    title="Justify"
                    onClick={() => onExecCommand('justifyFull')}
                  >
                    <WordIcon name="justify" size={14} />
                  </button>
                </div>
              </div>
              <div className="wc-ribbon-group-label">Paragraph</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <div className="wc-styles-gallery">
                  {BUILTIN_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`wc-style-card ${activeStyleId === st.id ? 'active' : ''}`}
                      onClick={() => onApplyStyle(st.id)}
                      title={`Apply ${st.name} style`}
                    >
                      <span
                        className="wc-style-card-preview"
                        style={{
                          fontFamily: st.previewFont,
                          fontSize: st.previewSize,
                          color: st.previewColor,
                          fontWeight: st.previewWeight,
                          fontStyle: st.previewStyle,
                        }}
                      >
                        AaBbCc
                      </span>
                      <span className="wc-style-card-name">{st.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="wc-ribbon-group-label">Styles</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-cols">
                <button
                  type="button"
                  className="wc-icon-btn"
                  onClick={() => onOpenFindReplace('find')}
                  title="Find (Ctrl+F)"
                >
                  <WordIcon name="find" size={14} />
                  <span>Find</span>
                </button>
                <button
                  type="button"
                  className="wc-icon-btn"
                  onClick={() => onOpenFindReplace('replace')}
                  title="Replace (Ctrl+H)"
                >
                  <WordIcon name="replace" size={14} />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  className="wc-icon-btn"
                  onClick={() => onExecCommand('selectAll')}
                  title="Select All (Ctrl+A)"
                >
                  <WordIcon name="select" size={14} />
                  <span>Select All</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Editing</div>
            </div>
          </>
        )}

        {activeTab === 'Insert' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertPageBreak}>
                  <WordIcon name="pageBreak" size={22} />
                  <span>Page Break</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onInsertHorizontalLine}>
                  <WordIcon name="shape.line" size={22} />
                  <span>Rule Line</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Pages</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'tableGrid' ? null : 'tableGrid')}
                  >
                    <WordIcon name="table" size={22} />
                    <span>Table</span>
                  </button>
                  {openMenu === 'tableGrid' && (
                    <div className="wc-popover" style={{ minWidth: 170 }}>
                      <div className="wc-menu-heading">
                        Insert {tableHover.r} × {tableHover.c} Table
                      </div>
                      <div className="wc-table-grid-picker">
                        {Array.from({ length: 64 }).map((_, i) => {
                          const r = Math.floor(i / 8) + 1;
                          const c = (i % 8) + 1;
                          const active = r <= tableHover.r && c <= tableHover.c;
                          return (
                            <button
                              key={i}
                              type="button"
                              className={`wc-table-cell-pick ${active ? 'active' : ''}`}
                              onMouseEnter={() => setTableHover({ r, c })}
                              onClick={() => {
                                onInsertTable(r, c);
                                setOpenMenu(null);
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="wc-ribbon-group-label">Tables</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onInsertImageFile(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="wc-large-btn"
                  onClick={() => imgInputRef.current?.click()}
                >
                  <WordIcon name="picture" size={22} />
                  <span>Pictures</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Illustrations</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertLink}>
                  <WordIcon name="link" size={22} />
                  <span>Link</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onAddComment}>
                  <WordIcon name="newComment" size={22} />
                  <span>Comment</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Links & Comments</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onEditHeaderFooter}>
                  <WordIcon name="header" size={22} />
                  <span>Header & Footer</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onEditHeaderFooter}>
                  <WordIcon name="pageNumber" size={22} />
                  <span>Page Number</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Header & Footer</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertDate}>
                  <WordIcon name="dateTime" size={22} />
                  <span>Date & Time</span>
                </button>
                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'symbols' ? null : 'symbols')}
                  >
                    <WordIcon name="symbol" size={22} />
                    <span>Symbol</span>
                  </button>
                  {openMenu === 'symbols' && (
                    <div className="wc-popover" style={{ minWidth: 160 }}>
                      <div className="wc-menu-heading">Insert Symbol</div>
                      <div className="wc-swatch-grid" style={{ gridTemplateColumns: 'repeat(4, 30px)' }}>
                        {SYMBOLS.map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            className="wc-icon-btn"
                            style={{ border: '1px solid var(--wc-border)' }}
                            onClick={() => {
                              onInsertSymbol(sym);
                              setOpenMenu(null);
                            }}
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="wc-ribbon-group-label">Text & Symbols</div>
            </div>
          </>
        )}

        {activeTab === 'Design' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body" style={{ gap: 6 }}>
                {(['Craft', 'Editorial Serif', 'Minimal Sans', 'Classic Blue'] as ThemePreset[]).map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    className={`wc-style-card ${doc.settings.themeName === theme ? 'active' : ''}`}
                    style={{ minWidth: 88 }}
                    onClick={() => onUpdateSettings({ themeName: theme })}
                  >
                    <span className="wc-style-card-preview" style={{ fontWeight: 600, fontSize: 13 }}>
                      Aa
                    </span>
                    <span className="wc-style-card-name">{theme}</span>
                  </button>
                ))}
              </div>
              <div className="wc-ribbon-group-label">Document Formatting</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'watermark' ? null : 'watermark')}
                  >
                    <WordIcon name="watermark" size={22} />
                    <span>Watermark</span>
                  </button>
                  {openMenu === 'watermark' && (
                    <div className="wc-popover">
                      <div className="wc-menu-heading">Watermark</div>
                      <div className="wc-menu-list">
                        {['DRAFT', 'CONFIDENTIAL', 'DO NOT COPY', 'SAMPLE'].map((text) => (
                          <button
                            key={text}
                            type="button"
                            className="wc-menu-item"
                            onClick={() => {
                              onUpdateSettings({
                                watermark: { text, diagonal: true, semitransparent: true },
                              });
                              setOpenMenu(null);
                            }}
                          >
                            {text}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="wc-menu-item"
                          onClick={() => {
                            onUpdateSettings({ watermark: null });
                            setOpenMenu(null);
                          }}
                        >
                          Remove Watermark
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'pageColor' ? null : 'pageColor')}
                  >
                    <WordIcon name="pageColor" size={22} />
                    <span>Page Color</span>
                  </button>
                  {openMenu === 'pageColor' && (
                    <div className="wc-popover">
                      <div className="wc-menu-heading">Page Background</div>
                      <div className="wc-swatch-grid">
                        {['#FFFFFF', '#FBF8F1', '#F2F6FA', '#EFF5EE', '#F8F2F7', '#ECEFF4'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            className="wc-swatch"
                            style={{ background: c }}
                            onClick={() => {
                              onUpdateSettings({ pageColor: c === '#FFFFFF' ? null : c });
                              setOpenMenu(null);
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className={`wc-large-btn ${doc.settings.pageBorder ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ pageBorder: !doc.settings.pageBorder })}
                >
                  <WordIcon name="pageBorders" size={22} />
                  <span>Page Borders</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Page Background</div>
            </div>
          </>
        )}

        {activeTab === 'Layout' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'margins' ? null : 'margins')}
                  >
                    <WordIcon name="margins" size={22} />
                    <span>Margins</span>
                  </button>
                  {openMenu === 'margins' && (
                    <div className="wc-popover">
                      <div className="wc-menu-heading">Page Margins</div>
                      <div className="wc-menu-list">
                        <button type="button" className="wc-menu-item" onClick={() => applyMarginPreset('normal')}>
                          <span>Normal</span>
                          <span style={{ color: 'var(--wc-text-muted)' }}>1"</span>
                        </button>
                        <button type="button" className="wc-menu-item" onClick={() => applyMarginPreset('narrow')}>
                          <span>Narrow</span>
                          <span style={{ color: 'var(--wc-text-muted)' }}>0.5"</span>
                        </button>
                        <button type="button" className="wc-menu-item" onClick={() => applyMarginPreset('moderate')}>
                          <span>Moderate</span>
                          <span style={{ color: 'var(--wc-text-muted)' }}>1" / 0.75"</span>
                        </button>
                        <button type="button" className="wc-menu-item" onClick={() => applyMarginPreset('wide')}>
                          <span>Wide</span>
                          <span style={{ color: 'var(--wc-text-muted)' }}>1" / 1.75"</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="wc-large-btn"
                  onClick={() =>
                    onUpdateSettings({
                      orientation: doc.settings.orientation === 'portrait' ? 'landscape' : 'portrait',
                    })
                  }
                >
                  <WordIcon name="orientation" size={22} />
                  <span>{doc.settings.orientation === 'portrait' ? 'Portrait' : 'Landscape'}</span>
                </button>

                <div className="wc-popover-anchor">
                  <button
                    type="button"
                    className="wc-large-btn"
                    onClick={() => setOpenMenu(openMenu === 'size' ? null : 'size')}
                  >
                    <WordIcon name="size" size={22} />
                    <span>Size ({doc.settings.pageSize.toUpperCase()})</span>
                  </button>
                  {openMenu === 'size' && (
                    <div className="wc-popover">
                      <div className="wc-menu-heading">Paper Size</div>
                      <div className="wc-menu-list">
                        <button
                          type="button"
                          className="wc-menu-item"
                          onClick={() => {
                            onUpdateSettings({ pageSize: 'letter' });
                            setOpenMenu(null);
                          }}
                        >
                          Letter (8.5" × 11")
                        </button>
                        <button
                          type="button"
                          className="wc-menu-item"
                          onClick={() => {
                            onUpdateSettings({ pageSize: 'a4' });
                            setOpenMenu(null);
                          }}
                        >
                          A4 (210 × 297 mm)
                        </button>
                        <button
                          type="button"
                          className="wc-menu-item"
                          onClick={() => {
                            onUpdateSettings({ pageSize: 'legal' });
                            setOpenMenu(null);
                          }}
                        >
                          Legal (8.5" × 14")
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className={`wc-large-btn ${doc.settings.lineNumbers ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ lineNumbers: !doc.settings.lineNumbers })}
                >
                  <WordIcon name="lineNumbers" size={22} />
                  <span>Line Numbers</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Page Setup</div>
            </div>
          </>
        )}

        {activeTab === 'References' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertToc}>
                  <WordIcon name="toc" size={22} />
                  <span>Table of Contents</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Table of Contents</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertFootnote}>
                  <WordIcon name="footnote" size={22} />
                  <span>Insert Footnote</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Footnotes</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onInsertCitation}>
                  <WordIcon name="citation" size={22} />
                  <span>Insert Citation</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onOpenSourcesModal}>
                  <WordIcon name="sources" size={22} />
                  <span>Manage Sources</span>
                </button>
                <div className="wc-ribbon-group-cols" style={{ paddingLeft: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--wc-text-muted)' }}>Style</span>
                  <select
                    className="wc-select"
                    value={doc.settings.bibStyle}
                    onChange={(e) => onUpdateSettings({ bibStyle: e.target.value as BibStyle })}
                  >
                    <option value="APA">APA</option>
                    <option value="MLA">MLA</option>
                    <option value="Chicago">Chicago</option>
                    <option value="IEEE">IEEE</option>
                  </select>
                </div>
              </div>
              <div className="wc-ribbon-group-label">Citations & Bibliography</div>
            </div>
          </>
        )}

        {activeTab === 'Review' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onOpenSpellCheck}>
                  <WordIcon name="spelling" size={22} />
                  <span>Spelling & Grammar</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onOpenWordCount}>
                  <WordIcon name="wordCount" size={22} />
                  <span>Word Count</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Proofing</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={onAddComment}>
                  <WordIcon name="newComment" size={22} />
                  <span>New Comment</span>
                </button>
                <button
                  type="button"
                  className={`wc-large-btn ${doc.settings.showComments ? 'active' : ''}`}
                  onClick={onToggleShowComments}
                >
                  <WordIcon name="showComments" size={22} />
                  <span>Show Comments</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Comments</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button
                  type="button"
                  className={`wc-large-btn ${doc.settings.trackChanges ? 'active' : ''}`}
                  onClick={onToggleTrackChanges}
                >
                  <WordIcon name="trackChanges" size={22} />
                  <span>Track Changes</span>
                </button>
                <div className="wc-ribbon-group-cols">
                  <button type="button" className="wc-icon-btn" onClick={onAcceptAllChanges}>
                    <WordIcon name="accept" size={14} />
                    <span>Accept All</span>
                  </button>
                  <button type="button" className="wc-icon-btn" onClick={onRejectAllChanges}>
                    <WordIcon name="reject" size={14} />
                    <span>Reject All</span>
                  </button>
                </div>
              </div>
              <div className="wc-ribbon-group-label">Tracking</div>
            </div>
          </>
        )}

        {activeTab === 'View' && (
          <>
            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button
                  type="button"
                  className={`wc-large-btn ${viewMode === 'read' ? 'active' : ''}`}
                  onClick={() => onSetViewMode('read')}
                >
                  <WordIcon name="readMode" size={22} />
                  <span>Read Mode</span>
                </button>
                <button
                  type="button"
                  className={`wc-large-btn ${viewMode === 'print' ? 'active' : ''}`}
                  onClick={() => onSetViewMode('print')}
                >
                  <WordIcon name="printLayout" size={22} />
                  <span>Print Layout</span>
                </button>
                <button
                  type="button"
                  className={`wc-large-btn ${viewMode === 'web' ? 'active' : ''}`}
                  onClick={() => onSetViewMode('web')}
                >
                  <WordIcon name="webLayout" size={22} />
                  <span>Web Layout</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={onEnterFocusMode}>
                  <WordIcon name="focus" size={22} />
                  <span>Focus</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Views</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-cols">
                <label className="wc-icon-btn" style={{ justifyContent: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={prefs.showRuler}
                    onChange={(e) => onUpdatePrefs({ showRuler: e.target.checked })}
                  />
                  <span>Ruler</span>
                </label>
                <label className="wc-icon-btn" style={{ justifyContent: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={prefs.showGridlines}
                    onChange={(e) => onUpdatePrefs({ showGridlines: e.target.checked })}
                  />
                  <span>Gridlines</span>
                </label>
                <label className="wc-icon-btn" style={{ justifyContent: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={prefs.showNavPane}
                    onChange={(e) => onUpdatePrefs({ showNavPane: e.target.checked })}
                  />
                  <span>Navigation Pane</span>
                </label>
              </div>
              <div className="wc-ribbon-group-label">Show</div>
            </div>

            <div className="wc-ribbon-group">
              <div className="wc-ribbon-group-body">
                <button type="button" className="wc-large-btn" onClick={() => onSetZoom(100)}>
                  <WordIcon name="zoom100" size={22} />
                  <span>100%</span>
                </button>
                <button type="button" className="wc-large-btn" onClick={() => onSetZoom(125)}>
                  <WordIcon name="pageWidth" size={22} />
                  <span>Page Width</span>
                </button>
                <button
                  type="button"
                  className={`wc-large-btn ${props.darkMode ? 'active' : ''}`}
                  onClick={onToggleDarkMode}
                >
                  <WordIcon name="darkMode" size={22} />
                  <span>Dark Mode</span>
                </button>
              </div>
              <div className="wc-ribbon-group-label">Zoom & Theme</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

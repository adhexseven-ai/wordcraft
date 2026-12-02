import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppPrefs,
  BackstagePage,
  CommandItem,
  CountUnit,
  DocComment,
  DocSource,
  RibbonTab,
  ViewMode,
  WordDocument,
} from './model/types';
import { BUILTIN_STYLES, TEMPLATES, createSampleDocument } from './model/templates';
import {
  DEFAULT_PREFS,
  countTextStats,
  deleteStoredDocument,
  downloadBlob,
  exportDocxBlob,
  exportMarkdown,
  htmlToPlainText,
  importDocxFile,
  importMarkdownToHtml,
  listRecentDocuments,
  loadPrefs,
  loadStoredDocuments,
  saveDocumentToStorage,
  savePrefs,
} from './model/io';
import { TitleBar } from './components/TitleBar';
import { Ribbon } from './components/Ribbon';
import { NavigationPane } from './components/NavigationPane';
import { DocumentCanvas } from './components/DocumentCanvas';
import { StatusBar } from './components/StatusBar';
import { Backstage } from './components/Backstage';
import { ActiveModal, Modals } from './components/Modals';

interface HistoryEntry {
  html: string;
  label: string;
}

export const App: React.FC = () => {
  const [prefs, setPrefs] = useState<AppPrefs>(() => loadPrefs());
  const [doc, setDoc] = useState<WordDocument>(() => {
    const sample = createSampleDocument(loadPrefs().author);
    return sample;
  });
  const [dirty, setDirty] = useState(false);
  const [syncToken, setSyncToken] = useState(0);
  const [activeTab, setActiveTab] = useState<RibbonTab>('Home');
  const [backstageOpen, setBackstageOpen] = useState(false);
  const [backstagePage, setBackstagePage] = useState<BackstagePage>('home');
  const [viewMode, setViewMode] = useState<ViewMode>('print');
  const [focusMode, setFocusMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [activeStyleId, setActiveStyleId] = useState('Normal');
  const [formatPainterStyle, setFormatPainterStyle] = useState<{
    bold: boolean;
    italic: boolean;
    underline: boolean;
  } | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [recentDocs, setRecentDocs] = useState(() => listRecentDocuments());

  const [undoStack, setUndoStack] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const systemDark =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const darkMode = prefs.appearance === 'dark' || (prefs.appearance === 'system' && systemDark);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMessage(null), 4000);
  }, []);

  const updatePrefs = useCallback((patch: Partial<AppPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    const saved = saveDocumentToStorage(doc);
    setDoc(saved);
    setDirty(false);
    setRecentDocs(listRecentDocuments());
    flashStatus(`Saved "${saved.title}"`);
  }, [doc, flashStatus]);

  // AutoSave debounce
  useEffect(() => {
    if (!prefs.autosave || !dirty) return;
    const t = window.setTimeout(() => {
      const saved = saveDocumentToStorage(doc);
      setDoc(saved);
      setDirty(false);
      setRecentDocs(listRecentDocuments());
    }, 1200);
    return () => window.clearTimeout(t);
  }, [prefs.autosave, dirty, doc]);

  const handleBodyChange = useCallback((newHtml: string, label = 'Edit') => {
    setDoc((prev) => {
      if (prev.bodyHtml === newHtml) return prev;
      setUndoStack((u) => [...u.slice(-49), { html: prev.bodyHtml, label }]);
      setRedoStack([]);
      return { ...prev, bodyHtml: newHtml };
    });
    setDirty(true);
  }, []);

  const applyHtmlSnapshot = useCallback((html: string) => {
    setDoc((prev) => ({ ...prev, bodyHtml: html }));
    setSyncToken((n) => n + 1);
    setDirty(true);
  }, []);

  const handleUndoSteps = useCallback(
    (steps = 1) => {
      if (undoStack.length === 0) return;
      const count = Math.min(steps, undoStack.length);
      const popped = undoStack.slice(undoStack.length - count);
      const target = popped[0];
      const remaining = undoStack.slice(0, undoStack.length - count);
      setRedoStack((r) => [
        ...r,
        ...popped.slice(1).reverse(),
        { html: doc.bodyHtml, label: target.label },
      ]);
      setUndoStack(remaining);
      applyHtmlSnapshot(target.html);
    },
    [undoStack, doc.bodyHtml, applyHtmlSnapshot]
  );

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const last = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, { html: doc.bodyHtml, label: last.label }]);
    applyHtmlSnapshot(last.html);
  }, [redoStack, doc.bodyHtml, applyHtmlSnapshot]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    editorRef.current?.focus();
  };

  const handleExecCommand = useCallback(
    (cmd: string, value?: string) => {
      editorRef.current?.focus();
      document.execCommand(cmd, false, value);
      if (editorRef.current) {
        handleBodyChange(editorRef.current.innerHTML, cmd);
      }
    },
    [handleBodyChange]
  );

  const handleApplyStyle = useCallback(
    (styleId: string) => {
      const def = BUILTIN_STYLES.find((s) => s.id === styleId);
      if (!def) return;
      editorRef.current?.focus();
      document.execCommand('formatBlock', false, def.tag);
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        let node: Node | null = sel.anchorNode;
        while (node && node !== editorRef.current) {
          if (node instanceof HTMLElement && ['P', 'H1', 'H2', 'H3', 'BLOCKQUOTE'].includes(node.tagName)) {
            node.className = def.className;
            break;
          }
          node = node.parentNode;
        }
      }
      setActiveStyleId(styleId);
      if (editorRef.current) {
        handleBodyChange(editorRef.current.innerHTML, `Style: ${def.name}`);
      }
    },
    [handleBodyChange]
  );

  const insertHtmlAtCaret = useCallback(
    (html: string, label: string) => {
      restoreSelection();
      document.execCommand('insertHTML', false, html);
      if (editorRef.current) {
        handleBodyChange(editorRef.current.innerHTML, label);
      }
    },
    [handleBodyChange]
  );

  const handleInsertTable = useCallback(
    (rows: number, cols: number) => {
      const header = `<thead><tr>${Array.from({ length: cols })
        .map((_, c) => `<th>Header ${c + 1}</th>`)
        .join('')}</tr></thead>`;
      const body = `<tbody>${Array.from({ length: Math.max(1, rows - 1) })
        .map(
          () =>
            `<tr>${Array.from({ length: cols })
              .map(() => '<td>&nbsp;</td>')
              .join('')}</tr>`
        )
        .join('')}</tbody>`;
      insertHtmlAtCaret(`<table class="wc-table-accent">${header}${body}</table><p class="wc-style-normal"><br></p>`, 'Insert Table');
    },
    [insertHtmlAtCaret]
  );

  const handleInsertImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          insertHtmlAtCaret(
            `<p class="wc-style-normal"><img src="${reader.result}" alt="${file.name}" style="max-width: 100%; border-radius: 4px;" /></p>`,
            'Insert Picture'
          );
        }
      };
      reader.readAsDataURL(file);
    },
    [insertHtmlAtCaret]
  );

  const handleInsertToc = useCallback(() => {
    const temp = document.createElement('div');
    temp.innerHTML = doc.bodyHtml;
    const headings = Array.from(temp.querySelectorAll('h1, h2, h3'));
    const rows = headings.length
      ? headings
          .map((h) => {
            const lvl = h.tagName === 'H1' ? 0 : h.tagName === 'H2' ? 14 : 28;
            return `<div style="padding-left: ${lvl}px; margin: 3px 0;">${h.textContent || ''}</div>`;
          })
          .join('')
      : '<div style="color:#666">No headings found. Apply Heading 1 or Heading 2 styles to build a Table of Contents.</div>';
    insertHtmlAtCaret(
      `<div class="wc-toc-box" contenteditable="false"><div style="font-weight:600; color: var(--doc-accent); margin-bottom:6px;">Table of Contents</div>${rows}</div><p class="wc-style-normal"><br></p>`,
      'Insert Table of Contents'
    );
  }, [doc.bodyHtml, insertHtmlAtCaret]);

  const formatCitation = useCallback(
    (src: DocSource) => {
      const last = src.author.split(',')[0].trim() || src.author;
      switch (doc.settings.bibStyle) {
        case 'MLA':
          return `(${last})`;
        case 'Chicago':
          return `(${last} ${src.year})`;
        case 'IEEE': {
          const idx = Math.max(1, doc.sources.findIndex((s) => s.id === src.id) + 1);
          return `[${idx}]`;
        }
        default:
          return `(${last}, ${src.year})`;
      }
    },
    [doc.settings.bibStyle, doc.sources]
  );

  const handleSelectionChange = useCallback(() => {
    saveSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    if (formatPainterStyle && !sel.isCollapsed) {
      document.execCommand('bold', false);
      if (document.queryCommandState('bold') !== formatPainterStyle.bold) {
        document.execCommand('bold', false);
      }
      if (document.queryCommandState('italic') !== formatPainterStyle.italic) {
        document.execCommand('italic', false);
      }
      if (document.queryCommandState('underline') !== formatPainterStyle.underline) {
        document.execCommand('underline', false);
      }
      setFormatPainterStyle(null);
      if (editorRef.current) {
        handleBodyChange(editorRef.current.innerHTML, 'Format Painter');
      }
      return;
    }

    let node: Node | null = sel.anchorNode;
    while (node && node !== editorRef.current) {
      if (node instanceof HTMLElement) {
        const match = BUILTIN_STYLES.find((s) => node instanceof HTMLElement && node.classList.contains(s.className));
        if (match) {
          setActiveStyleId(match.id);
          return;
        }
      }
      node = node.parentNode;
    }
    setActiveStyleId('Normal');
  }, [formatPainterStyle, handleBodyChange]);

  const handleFind = useCallback((query: string): boolean => {
    const win = window as unknown as { find?: (q: string) => boolean };
    if (typeof win.find === 'function') {
      return win.find(query);
    }
    return false;
  }, []);

  const handleReplaceAll = useCallback(
    (find: string, replaceWith: string): number => {
      if (!editorRef.current || !find) return 0;
      const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'g');
      let count = 0;
      const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      let cur = walker.nextNode();
      while (cur) {
        nodes.push(cur as Text);
        cur = walker.nextNode();
      }
      nodes.forEach((t) => {
        const val = t.nodeValue || '';
        const matches = val.match(regex);
        if (matches) {
          count += matches.length;
          t.nodeValue = val.replace(regex, replaceWith);
        }
      });
      if (count > 0) {
        handleBodyChange(editorRef.current.innerHTML, `Replace (${count})`);
      }
      return count;
    },
    [handleBodyChange]
  );

  const handleExportFormat = useCallback(
    async (fmt: 'docx' | 'md' | 'html' | 'txt') => {
      const stem = (doc.title || 'Document1').replace(/[^\w\- ]+/g, '').trim() || 'Document1';
      if (fmt === 'docx') {
        const blob = await exportDocxBlob(doc);
        downloadBlob(blob, `${stem}.docx`);
        flashStatus(`Exported ${stem}.docx`);
      } else if (fmt === 'md') {
        downloadBlob(new Blob([exportMarkdown(doc)], { type: 'text/markdown;charset=utf-8' }), `${stem}.md`);
        flashStatus(`Exported ${stem}.md`);
      } else if (fmt === 'html') {
        const full = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.title}</title></head><body>${doc.bodyHtml}</body></html>`;
        downloadBlob(new Blob([full], { type: 'text/html;charset=utf-8' }), `${stem}.html`);
        flashStatus(`Exported ${stem}.html`);
      } else {
        downloadBlob(new Blob([htmlToPlainText(doc.bodyHtml)], { type: 'text/plain;charset=utf-8' }), `${stem}.txt`);
        flashStatus(`Exported ${stem}.txt`);
      }
    },
    [doc, flashStatus]
  );

  const handleImportFile = useCallback(
    async (file: File) => {
      const lower = file.name.toLowerCase();
      let imported: WordDocument;
      if (lower.endsWith('.docx')) {
        imported = await importDocxFile(file, prefs.author);
      } else if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
        const text = await file.text();
        imported = {
          ...doc,
          id: `md_${Date.now().toString(36)}`,
          title: file.name.replace(/\.[^.]+$/, ''),
          bodyHtml: importMarkdownToHtml(text),
          updatedAt: new Date().toISOString(),
          savedLocally: false,
        };
      } else if (lower.endsWith('.html') || lower.endsWith('.htm')) {
        const raw = await file.text();
        const parsed = new DOMParser().parseFromString(raw, 'text/html');
        imported = {
          ...doc,
          id: `html_${Date.now().toString(36)}`,
          title: file.name.replace(/\.[^.]+$/, ''),
          bodyHtml: parsed.body?.innerHTML || '<p class="wc-style-normal"><br></p>',
          updatedAt: new Date().toISOString(),
          savedLocally: false,
        };
      } else {
        const text = await file.text();
        const html = text
          .split(/\n+/)
          .map((l) => `<p class="wc-style-normal">${l.replace(/</g, '&lt;') || '<br>'}</p>`)
          .join('');
        imported = {
          ...doc,
          id: `txt_${Date.now().toString(36)}`,
          title: file.name.replace(/\.[^.]+$/, ''),
          bodyHtml: html,
          updatedAt: new Date().toISOString(),
          savedLocally: false,
        };
      }
      setDoc(imported);
      setUndoStack([]);
      setRedoStack([]);
      setSyncToken((n) => n + 1);
      setDirty(false);
      setBackstageOpen(false);
      flashStatus(`Opened "${imported.title}"`);
    },
    [doc, prefs.author, flashStatus]
  );

  const runCommandById = useCallback(
    (id: string) => {
      switch (id) {
        case 'file.save':
          handleSave();
          break;
        case 'file.new':
          setBackstagePage('new');
          setBackstageOpen(true);
          break;
        case 'file.open':
          setBackstagePage('open');
          setBackstageOpen(true);
          break;
        case 'file.exportDocx':
          void handleExportFormat('docx');
          break;
        case 'file.print':
          window.print();
          break;
        case 'edit.undo':
          handleUndoSteps(1);
          break;
        case 'edit.redo':
          handleRedo();
          break;
        case 'edit.find':
          setModal({ type: 'findReplace', mode: 'find' });
          break;
        case 'edit.replace':
          setModal({ type: 'findReplace', mode: 'replace' });
          break;
        case 'format.bold':
          handleExecCommand('bold');
          break;
        case 'format.italic':
          handleExecCommand('italic');
          break;
        case 'format.underline':
          handleExecCommand('underline');
          break;
        case 'insert.table':
          handleInsertTable(3, 4);
          break;
        case 'insert.toc':
          handleInsertToc();
          break;
        case 'review.wordCount':
          setModal({ type: 'wordCount' });
          break;
        case 'review.trackChanges':
          setDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, trackChanges: !prev.settings.trackChanges },
          }));
          break;
        case 'view.marks':
          setDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, showMarks: !prev.settings.showMarks },
          }));
          break;
        case 'view.focus':
          setFocusMode((f) => !f);
          break;
        default:
          break;
      }
    },
    [handleSave, handleExportFormat, handleUndoSteps, handleRedo, handleExecCommand, handleInsertTable, handleInsertToc]
  );

  const commands: CommandItem[] = useMemo(
    () => [
      { id: 'file.save', label: 'Save Document', group: 'File', icon: 'save', shortcut: 'Ctrl+S' },
      { id: 'file.new', label: 'New from Template…', group: 'File', icon: 'blankPage' },
      { id: 'file.open', label: 'Open File (.docx, .md, .txt)…', group: 'File', icon: 'open' },
      { id: 'file.exportDocx', label: 'Export as Word (.docx)', group: 'File', icon: 'export' },
      { id: 'file.print', label: 'Print / Save PDF', group: 'File', icon: 'print', shortcut: 'Ctrl+P' },
      { id: 'format.bold', label: 'Bold', group: 'Font', icon: 'bold', shortcut: 'Ctrl+B' },
      { id: 'format.italic', label: 'Italic', group: 'Font', icon: 'italic', shortcut: 'Ctrl+I' },
      { id: 'format.underline', label: 'Underline', group: 'Font', icon: 'underline', shortcut: 'Ctrl+U' },
      { id: 'edit.find', label: 'Find', group: 'Editing', icon: 'find', shortcut: 'Ctrl+F' },
      { id: 'edit.replace', label: 'Replace', group: 'Editing', icon: 'replace', shortcut: 'Ctrl+H' },
      { id: 'insert.table', label: 'Insert Table (3×4)', group: 'Insert', icon: 'table' },
      { id: 'insert.toc', label: 'Insert Table of Contents', group: 'References', icon: 'toc' },
      { id: 'review.wordCount', label: 'Word Count', group: 'Review', icon: 'wordCount' },
      { id: 'review.trackChanges', label: 'Toggle Track Changes', group: 'Review', icon: 'trackChanges' },
      { id: 'view.marks', label: 'Show/Hide Formatting Marks', group: 'View', icon: 'pilcrow' },
      { id: 'view.focus', label: 'Toggle Focus Mode', group: 'View', icon: 'focus' },
    ],
    []
  );

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modal) setModal(null);
        else if (backstageOpen) setBackstageOpen(false);
        else if (focusMode) setFocusMode(false);
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 's') {
        e.preventDefault();
        handleSave();
      } else if (k === 'f') {
        e.preventDefault();
        setModal({ type: 'findReplace', mode: 'find' });
      } else if (k === 'h') {
        e.preventDefault();
        setModal({ type: 'findReplace', mode: 'replace' });
      } else if (k === 'z' && !e.shiftKey) {
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndoSteps(1);
        }
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        if (redoStack.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [modal, backstageOpen, focusMode, handleSave, handleUndoSteps, handleRedo, undoStack.length, redoStack.length]);

  const stats = useMemo(() => countTextStats(htmlToPlainText(doc.bodyHtml)), [doc.bodyHtml]);

  const toggleDarkMode = () => {
    updatePrefs({ appearance: darkMode ? 'light' : 'dark' });
  };

  return (
    <div className={`wc-root ${darkMode ? 'dark' : ''}`}>
      {!focusMode && (
        <>
          <TitleBar
            doc={doc}
            dirty={dirty}
            prefs={prefs}
            darkMode={darkMode}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            undoStackLabels={[...undoStack].reverse().map((u) => u.label)}
            commands={commands}
            onToggleAutosave={() => updatePrefs({ autosave: !prefs.autosave })}
            onRunCommand={runCommandById}
            onUndoSteps={handleUndoSteps}
            onRenameDocument={(newTitle) => {
              setDoc((prev) => ({ ...prev, title: newTitle }));
              setDirty(true);
            }}
            onToggleDarkMode={toggleDarkMode}
            onOpenOptions={() => {
              setBackstagePage('options');
              setBackstageOpen(true);
            }}
          />

          <Ribbon
            activeTab={activeTab}
            doc={doc}
            prefs={prefs}
            viewMode={viewMode}
            zoom={zoom}
            darkMode={darkMode}
            activeStyleId={activeStyleId}
            formatPainterActive={formatPainterStyle !== null}
            onSelectTab={setActiveTab}
            onOpenBackstage={() => {
              setRecentDocs(listRecentDocuments());
              setBackstagePage('home');
              setBackstageOpen(true);
            }}
            onExecCommand={handleExecCommand}
            onApplyStyle={handleApplyStyle}
            onToggleFormatPainter={() => {
              if (formatPainterStyle) {
                setFormatPainterStyle(null);
              } else {
                setFormatPainterStyle({
                  bold: document.queryCommandState('bold'),
                  italic: document.queryCommandState('italic'),
                  underline: document.queryCommandState('underline'),
                });
                flashStatus('Format Painter active — select text to apply');
              }
            }}
            onOpenFindReplace={(mode) => setModal({ type: 'findReplace', mode })}
            onInsertTable={handleInsertTable}
            onInsertPageBreak={() =>
              insertHtmlAtCaret(
                '<div class="wc-page-break" contenteditable="false">Page Break</div><p class="wc-style-normal"><br></p>',
                'Insert Page Break'
              )
            }
            onInsertHorizontalLine={() =>
              insertHtmlAtCaret('<hr style="border:none;border-top:1px solid #9aa4b2;margin:12pt 0;" />', 'Insert Line')
            }
            onInsertDate={() =>
              insertHtmlAtCaret(
                new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
                'Insert Date'
              )
            }
            onInsertSymbol={(sym) => insertHtmlAtCaret(sym, 'Insert Symbol')}
            onInsertLink={() => {
              saveSelection();
              setModal({ type: 'link' });
            }}
            onInsertImageFile={handleInsertImageFile}
            onAddComment={() => {
              saveSelection();
              const quote = window.getSelection()?.toString().trim() || '';
              setModal({ type: 'comment', quote });
            }}
            onInsertFootnote={() => {
              const num = (doc.bodyHtml.match(/data-footnote=/g)?.length || 0) + 1;
              insertHtmlAtCaret(
                `<sup data-footnote="${num}" style="color:var(--doc-accent);font-weight:600;">[${num}]</sup>`,
                'Insert Footnote'
              );
            }}
            onInsertToc={handleInsertToc}
            onInsertCitation={() => {
              const first = doc.sources[0];
              if (first) {
                insertHtmlAtCaret(` ${formatCitation(first)}`, 'Insert Citation');
              } else {
                setModal({ type: 'sources' });
              }
            }}
            onOpenSourcesModal={() => {
              saveSelection();
              setModal({ type: 'sources' });
            }}
            onOpenWordCount={() => setModal({ type: 'wordCount' })}
            onOpenSpellCheck={() => setModal({ type: 'spellCheck' })}
            onToggleTrackChanges={() =>
              setDoc((prev) => ({
                ...prev,
                settings: { ...prev.settings, trackChanges: !prev.settings.trackChanges },
              }))
            }
            onAcceptAllChanges={() => {
              if (!editorRef.current) return;
              editorRef.current.querySelectorAll('del, .wc-del').forEach((n) => n.remove());
              editorRef.current.querySelectorAll('ins, .wc-ins').forEach((n) => {
                n.replaceWith(document.createTextNode(n.textContent || ''));
              });
              handleBodyChange(editorRef.current.innerHTML, 'Accept All Changes');
              flashStatus('Accepted all tracked changes');
            }}
            onRejectAllChanges={() => {
              if (!editorRef.current) return;
              editorRef.current.querySelectorAll('ins, .wc-ins').forEach((n) => n.remove());
              editorRef.current.querySelectorAll('del, .wc-del').forEach((n) => {
                n.replaceWith(document.createTextNode(n.textContent || ''));
              });
              handleBodyChange(editorRef.current.innerHTML, 'Reject All Changes');
              flashStatus('Rejected all tracked changes');
            }}
            onToggleShowMarks={() =>
              setDoc((prev) => ({
                ...prev,
                settings: { ...prev.settings, showMarks: !prev.settings.showMarks },
              }))
            }
            onToggleShowComments={() =>
              setDoc((prev) => ({
                ...prev,
                settings: { ...prev.settings, showComments: !prev.settings.showComments },
              }))
            }
            onUpdateSettings={(patch) => {
              setDoc((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
              setDirty(true);
            }}
            onUpdatePrefs={updatePrefs}
            onSetViewMode={(mode) => setViewMode(mode)}
            onEnterFocusMode={() => setFocusMode(true)}
            onSetZoom={setZoom}
            onToggleDarkMode={toggleDarkMode}
            onEditHeaderFooter={() => setModal({ type: 'headerFooter' })}
          />
        </>
      )}

      <div className="wc-workspace">
        {!focusMode && prefs.showNavPane && (
          <NavigationPane
            bodyHtml={doc.bodyHtml}
            onJumpToHeading={(idx) => {
              const target = editorRef.current?.querySelectorAll('h1, h2, h3, .wc-style-title')[idx];
              target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            onFindText={(q) => {
              if (!handleFind(q)) {
                setModal({ type: 'findReplace', mode: 'find', initialQuery: q });
              }
            }}
            onClose={() => updatePrefs({ showNavPane: false })}
          />
        )}

        <DocumentCanvas
          doc={doc}
          syncToken={syncToken}
          prefs={prefs}
          viewMode={viewMode}
          focusMode={focusMode}
          zoom={zoom}
          editorRef={editorRef}
          onBodyChange={handleBodyChange}
          onSelectionChange={handleSelectionChange}
          onReplyComment={(commentId, text) => {
            setDoc((prev) => ({
              ...prev,
              comments: prev.comments.map((c) =>
                c.id === commentId
                  ? {
                      ...c,
                      replies: [
                        ...c.replies,
                        {
                          id: `r_${Date.now().toString(36)}`,
                          author: prefs.author,
                          createdAt: new Date().toISOString(),
                          text,
                        },
                      ],
                    }
                  : c
              ),
            }));
            setDirty(true);
          }}
          onResolveComment={(commentId) => {
            setDoc((prev) => ({
              ...prev,
              comments: prev.comments.map((c) =>
                c.id === commentId ? { ...c, resolved: !c.resolved } : c
              ),
            }));
            setDirty(true);
          }}
          onDeleteComment={(commentId) => {
            setDoc((prev) => ({
              ...prev,
              comments: prev.comments.filter((c) => c.id !== commentId),
            }));
            setDirty(true);
          }}
          onExitFocus={() => setFocusMode(false)}
        />
      </div>

      {!focusMode && (
        <StatusBar
          wordCount={stats.words}
          charCount={stats.chars}
          charNoSpacesCount={stats.charsNoSpaces}
          countUnit={prefs.countUnit}
          trackChanges={doc.settings.trackChanges}
          statusMessage={statusMessage}
          viewMode={viewMode}
          zoom={zoom}
          onCycleCountUnit={() => {
            const order: CountUnit[] = ['words', 'chars', 'charsNoSpaces'];
            const next = order[(order.indexOf(prefs.countUnit) + 1) % order.length];
            updatePrefs({ countUnit: next });
          }}
          onOpenWordCount={() => setModal({ type: 'wordCount' })}
          onToggleTrackChanges={() =>
            setDoc((prev) => ({
              ...prev,
              settings: { ...prev.settings, trackChanges: !prev.settings.trackChanges },
            }))
          }
          onEnterFocusMode={() => setFocusMode(true)}
          onSetViewMode={setViewMode}
          onSetZoom={setZoom}
        />
      )}

      {backstageOpen && (
        <Backstage
          page={backstagePage}
          doc={doc}
          prefs={prefs}
          recentDocs={recentDocs}
          onClose={() => setBackstageOpen(false)}
          onSelectPage={setBackstagePage}
          onNewFromTemplate={(tplId) => {
            const tpl = TEMPLATES.find((t) => t.id === tplId);
            if (!tpl) return;
            const fresh = tpl.create(prefs.author);
            setDoc(fresh);
            setUndoStack([]);
            setRedoStack([]);
            setSyncToken((n) => n + 1);
            setDirty(false);
            setBackstageOpen(false);
            flashStatus(`Created "${fresh.title}"`);
          }}
          onOpenRecent={(id) => {
            const stored = loadStoredDocuments()[id];
            if (!stored) return;
            setDoc(stored);
            setUndoStack([]);
            setRedoStack([]);
            setSyncToken((n) => n + 1);
            setDirty(false);
            setBackstageOpen(false);
            flashStatus(`Opened "${stored.title}"`);
          }}
          onDeleteRecent={(id) => {
            deleteStoredDocument(id);
            setRecentDocs(listRecentDocuments());
          }}
          onImportFile={handleImportFile}
          onSaveLocal={handleSave}
          onExportFormat={handleExportFormat}
          onPrint={() => {
            setBackstageOpen(false);
            window.setTimeout(() => window.print(), 80);
          }}
          onUpdateDocMeta={(patch) => {
            setDoc((prev) => ({ ...prev, ...patch }));
            setDirty(true);
          }}
          onUpdatePrefs={(patch) => {
            updatePrefs(patch);
            if (Object.keys(patch).length === 0) updatePrefs(DEFAULT_PREFS);
          }}
        />
      )}

      <Modals
        modal={modal}
        doc={doc}
        onClose={() => setModal(null)}
        onFind={handleFind}
        onReplaceAll={handleReplaceAll}
        onAddSource={(src) => {
          setDoc((prev) => ({
            ...prev,
            sources: [...prev.sources, { ...src, id: `src_${Date.now().toString(36)}` }],
          }));
          setDirty(true);
        }}
        onInsertCitationFromSource={(src) => insertHtmlAtCaret(` ${formatCitation(src)}`, 'Insert Citation')}
        onUpdateHeaderFooter={(headerLeft, headerRight, showFooterPageNumbers) => {
          setDoc((prev) => ({ ...prev, headerLeft, headerRight, showFooterPageNumbers }));
          setDirty(true);
        }}
        onConfirmLink={(url, text) => {
          restoreSelection();
          const selText = window.getSelection()?.toString() || '';
          const label = text || selText || url;
          insertHtmlAtCaret(
            `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`,
            'Insert Link'
          );
        }}
        onConfirmComment={(text) => {
          const quote = modal?.type === 'comment' ? modal.quote : '';
          const newComment: DocComment = {
            id: `c_${Date.now().toString(36)}`,
            author: prefs.author,
            createdAt: new Date().toISOString(),
            quote,
            text,
            resolved: false,
            replies: [],
          };
          setDoc((prev) => ({
            ...prev,
            settings: { ...prev.settings, showComments: true },
            comments: [...prev.comments, newComment],
          }));
          setDirty(true);
        }}
      />
    </div>
  );
};

export default App;

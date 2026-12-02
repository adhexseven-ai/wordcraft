import React, { useState, useRef, useEffect } from 'react';
import { AppPrefs, CommandItem, WordDocument } from '../model/types';
import { WordIcon } from './WordIcon';

interface TitleBarProps {
  doc: WordDocument;
  dirty: boolean;
  prefs: AppPrefs;
  darkMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoStackLabels: string[];
  commands: CommandItem[];
  onToggleAutosave: () => void;
  onRunCommand: (id: string) => void;
  onUndoSteps: (steps: number) => void;
  onRenameDocument: (newTitle: string) => void;
  onToggleDarkMode: () => void;
  onOpenOptions: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  doc,
  dirty,
  prefs,
  darkMode,
  canUndo,
  canRedo,
  undoStackLabels,
  commands,
  onToggleAutosave,
  onRunCommand,
  onUndoSteps,
  onRenameDocument,
  onToggleDarkMode,
  onOpenOptions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [undoMenuOpen, setUndoMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(doc.title);
  const searchRef = useRef<HTMLDivElement>(null);
  const undoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftTitle(doc.title);
  }, [doc.title]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (undoRef.current && !undoRef.current.contains(e.target as Node)) {
        setUndoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredCommands = searchQuery.trim()
    ? commands
        .filter((c) =>
          `${c.label} ${c.group} ${c.keywords || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
        .slice(0, 8)
    : commands.slice(0, 6);

  const initials = (prefs.author || doc.author || 'WC')
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2) || 'WC';

  const statusText = dirty ? 'Edited' : doc.savedLocally ? 'Saved' : 'Not saved';

  return (
    <header className="wc-titlebar">
      <div className="wc-titlebar-left">
        <div
          className="wc-switch-wrap"
          role="switch"
          aria-checked={prefs.autosave}
          tabIndex={0}
          onClick={onToggleAutosave}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleAutosave();
            }
          }}
          title="AutoSave saves edits automatically to browser storage"
        >
          <span>AutoSave</span>
          <span className={`wc-switch ${prefs.autosave ? 'on' : ''}`}>
            <span className="wc-switch-thumb" />
          </span>
        </div>

        <span className="wc-qat-sep" />

        <button
          type="button"
          className="wc-icon-btn"
          title="Save (Ctrl+S)"
          onClick={() => onRunCommand('file.save')}
        >
          <WordIcon name="save" size={15} />
        </button>

        <div className="wc-popover-anchor" ref={undoRef}>
          <button
            type="button"
            className="wc-icon-btn"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={() => onRunCommand('edit.undo')}
          >
            <WordIcon name="undo" size={15} />
          </button>
          <button
            type="button"
            className="wc-icon-btn"
            style={{ minWidth: 16, padding: '0 2px' }}
            title="Undo History"
            disabled={!canUndo}
            onClick={() => setUndoMenuOpen((v) => !v)}
          >
            <WordIcon name="chevronDown" size={11} />
          </button>
          {undoMenuOpen && undoStackLabels.length > 0 && (
            <div className="wc-popover" style={{ minWidth: 210 }}>
              <div className="wc-menu-heading">Undo History</div>
              <div className="wc-menu-list" style={{ maxHeight: 200, overflowY: 'auto' }}>
                {undoStackLabels.slice(0, 8).map((label, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="wc-menu-item"
                    onClick={() => {
                      onUndoSteps(idx + 1);
                      setUndoMenuOpen(false);
                    }}
                  >
                    <span>{label}</span>
                    <span style={{ color: 'var(--wc-text-muted)', fontSize: 11 }}>
                      Undo {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="wc-icon-btn"
          title="Redo (Ctrl+Y)"
          disabled={!canRedo}
          onClick={() => onRunCommand('edit.redo')}
        >
          <WordIcon name="redo" size={15} />
        </button>
      </div>

      <div className="wc-titlebar-center">
        {renaming ? (
          <input
            type="text"
            value={draftTitle}
            autoFocus
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={() => {
              onRenameDocument(draftTitle.trim() || 'Document1');
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onRenameDocument(draftTitle.trim() || 'Document1');
                setRenaming(false);
              } else if (e.key === 'Escape') {
                setDraftTitle(doc.title);
                setRenaming(false);
              }
            }}
            style={{
              height: 24,
              padding: '0 8px',
              border: '1px solid var(--wc-accent)',
              borderRadius: 4,
              background: 'var(--wc-surface)',
              color: 'var(--wc-text)',
              font: 'inherit',
              fontSize: 12.5,
              textAlign: 'center',
            }}
          />
        ) : (
          <button
            type="button"
            className="wc-doc-title-btn"
            onClick={() => setRenaming(true)}
            title="Click to rename document"
          >
            {doc.title} <span className="wc-doc-state-badge">— {statusText}</span>
          </button>
        )}
      </div>

      <div className="wc-titlebar-right">
        <div className="wc-search-wrap" ref={searchRef}>
          <span className="wc-search-icon">
            <WordIcon name="search" size={13} />
          </span>
          <input
            type="text"
            className="wc-search-input"
            placeholder="Search commands…"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
          />
          {searchOpen && (
            <div className="wc-popover right" style={{ width: 280 }}>
              <div className="wc-menu-heading">
                {searchQuery.trim() ? 'Matching Commands' : 'Suggested Commands'}
              </div>
              <div className="wc-menu-list">
                {filteredCommands.length === 0 ? (
                  <div style={{ padding: '6px 8px', color: 'var(--wc-text-muted)', fontSize: 12 }}>
                    No matching commands
                  </div>
                ) : (
                  filteredCommands.map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      className="wc-menu-item"
                      onClick={() => {
                        onRunCommand(cmd.id);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <WordIcon name={cmd.icon} size={14} />
                        <span>{cmd.label}</span>
                      </span>
                      <span style={{ color: 'var(--wc-text-muted)', fontSize: 11 }}>
                        {cmd.shortcut || cmd.group}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="wc-icon-btn"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          onClick={onToggleDarkMode}
        >
          <WordIcon name="darkMode" size={15} />
        </button>

        <button
          type="button"
          className="wc-avatar"
          title={`${prefs.author} — set your name in File › Options`}
          onClick={onOpenOptions}
        >
          {initials}
        </button>
      </div>
    </header>
  );
};

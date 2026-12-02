export type RibbonTab =
  | 'Home'
  | 'Insert'
  | 'Draw'
  | 'Design'
  | 'Layout'
  | 'References'
  | 'Mailings'
  | 'Review'
  | 'View';

export type BackstagePage =
  | 'home'
  | 'new'
  | 'open'
  | 'info'
  | 'save'
  | 'saveAs'
  | 'print'
  | 'export'
  | 'close'
  | 'options';

export type ViewMode = 'print' | 'web' | 'read';
export type PageSize = 'letter' | 'a4' | 'legal';
export type PageOrientation = 'portrait' | 'landscape';
export type MarginPreset = 'normal' | 'narrow' | 'moderate' | 'wide';
export type ThemePreset = 'Craft' | 'Editorial Serif' | 'Minimal Sans' | 'Classic Blue';
export type BibStyle = 'APA' | 'MLA' | 'Chicago' | 'IEEE';
export type CountUnit = 'words' | 'chars' | 'charsNoSpaces';
export type AppearanceMode = 'light' | 'dark' | 'system';

export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface WatermarkSettings {
  text: string;
  diagonal: boolean;
  semitransparent: boolean;
}

export interface DocSettings {
  pageSize: PageSize;
  orientation: PageOrientation;
  margins: PageMargins;
  pageColor: string | null;
  watermark: WatermarkSettings | null;
  pageBorder: boolean;
  lineNumbers: boolean;
  trackChanges: boolean;
  showMarks: boolean;
  showComments: boolean;
  bibStyle: BibStyle;
  themeName: ThemePreset;
}

export interface CommentReply {
  id: string;
  author: string;
  createdAt: string;
  text: string;
}

export interface DocComment {
  id: string;
  author: string;
  createdAt: string;
  quote: string;
  text: string;
  resolved: boolean;
  replies: CommentReply[];
}

export interface DocSource {
  id: string;
  tag: string;
  kind: 'book' | 'article' | 'website' | 'report';
  author: string;
  title: string;
  year: string;
  publisher: string;
  url?: string;
}

export interface WordDocument {
  id: string;
  title: string;
  author: string;
  subject: string;
  bodyHtml: string;
  headerLeft: string;
  headerRight: string;
  showFooterPageNumbers: boolean;
  settings: DocSettings;
  comments: DocComment[];
  sources: DocSource[];
  updatedAt: string;
  savedLocally: boolean;
}

export interface RecentDocEntry {
  id: string;
  title: string;
  updatedAt: string;
  wordCount: number;
  snippet: string;
}

export interface AppPrefs {
  author: string;
  appearance: AppearanceMode;
  showRuler: boolean;
  showGridlines: boolean;
  showNavPane: boolean;
  countUnit: CountUnit;
  qatIds: string[];
  recentColors: string[];
  autosave: boolean;
}

export interface StyleDef {
  id: string;
  name: string;
  tag: 'p' | 'h1' | 'h2' | 'h3' | 'blockquote';
  className: string;
  previewFont: string;
  previewSize: string;
  previewColor: string;
  previewWeight?: string;
  previewStyle?: string;
}

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon: string;
  shortcut?: string;
  keywords?: string;
}

export const THEME_COLORS: string[] = [
  '#000000',
  '#FFFFFF',
  '#0E2841',
  '#E8E8E8',
  '#156082',
  '#E97132',
  '#196B24',
  '#0F9ED5',
  '#A02B93',
  '#4EA72E',
  '#467886',
  '#96607D',
];

export const HIGHLIGHT_COLORS: { name: string; hex: string }[] = [
  { name: 'Yellow', hex: '#FFFF00' },
  { name: 'Bright Green', hex: '#00FF00' },
  { name: 'Turquoise', hex: '#00FFFF' },
  { name: 'Pink', hex: '#FF00FF' },
  { name: 'Blue', hex: '#0000FF' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Dark Blue', hex: '#000080' },
  { name: 'Teal', hex: '#008080' },
  { name: 'Green', hex: '#008000' },
  { name: 'Violet', hex: '#800080' },
];

export const FONT_FAMILIES: string[] = [
  'Source Sans 3',
  'Source Serif 4',
  'Inter',
  'JetBrains Mono',
  'Georgia',
  'Times New Roman',
  'Arial',
  'Verdana',
];

export const FONT_SIZES: number[] = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36, 48, 72];

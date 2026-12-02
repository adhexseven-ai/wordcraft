import { DocSettings, StyleDef, WordDocument } from './types';

export const BUILTIN_STYLES: StyleDef[] = [
  {
    id: 'Normal',
    name: 'Normal',
    tag: 'p',
    className: 'wc-style-normal',
    previewFont: 'var(--doc-body-font)',
    previewSize: '12px',
    previewColor: 'inherit',
  },
  {
    id: 'NoSpacing',
    name: 'No Spacing',
    tag: 'p',
    className: 'wc-style-nospacing',
    previewFont: 'var(--doc-body-font)',
    previewSize: '12px',
    previewColor: 'inherit',
  },
  {
    id: 'Heading1',
    name: 'Heading 1',
    tag: 'h1',
    className: 'wc-style-h1',
    previewFont: 'var(--doc-heading-font)',
    previewSize: '16px',
    previewColor: 'var(--doc-accent)',
    previewWeight: '600',
  },
  {
    id: 'Heading2',
    name: 'Heading 2',
    tag: 'h2',
    className: 'wc-style-h2',
    previewFont: 'var(--doc-heading-font)',
    previewSize: '14px',
    previewColor: 'var(--doc-accent)',
    previewWeight: '600',
  },
  {
    id: 'Heading3',
    name: 'Heading 3',
    tag: 'h3',
    className: 'wc-style-h3',
    previewFont: 'var(--doc-body-font)',
    previewSize: '13px',
    previewColor: 'var(--doc-accent)',
    previewWeight: '600',
  },
  {
    id: 'Title',
    name: 'Title',
    tag: 'p',
    className: 'wc-style-title',
    previewFont: 'var(--doc-heading-font)',
    previewSize: '18px',
    previewColor: 'inherit',
    previewWeight: '600',
  },
  {
    id: 'Subtitle',
    name: 'Subtitle',
    tag: 'p',
    className: 'wc-style-subtitle',
    previewFont: 'var(--doc-body-font)',
    previewSize: '12px',
    previewColor: '#595959',
  },
  {
    id: 'Quote',
    name: 'Quote',
    tag: 'blockquote',
    className: 'wc-style-quote',
    previewFont: 'var(--doc-body-font)',
    previewSize: '12px',
    previewColor: '#404040',
    previewStyle: 'italic',
  },
  {
    id: 'IntenseQuote',
    name: 'Intense Quote',
    tag: 'blockquote',
    className: 'wc-style-intense-quote',
    previewFont: 'var(--doc-body-font)',
    previewSize: '12px',
    previewColor: 'var(--doc-accent)',
    previewStyle: 'italic',
  },
];

export function defaultSettings(): DocSettings {
  return {
    pageSize: 'letter',
    orientation: 'portrait',
    margins: { top: 1, right: 1, bottom: 1, left: 1 },
    pageColor: null,
    watermark: null,
    pageBorder: false,
    lineNumbers: false,
    trackChanges: false,
    showMarks: false,
    showComments: true,
    bibStyle: 'APA',
    themeName: 'Craft',
  };
}

function makeId(): string {
  return `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createSampleDocument(author = 'WordCraft'): WordDocument {
  return {
    id: 'sample-open-studio-handbook',
    title: 'The Open Studio Handbook',
    author,
    subject: 'Shared Studio Guide',
    headerLeft: 'The Open Studio Handbook',
    headerRight: 'Spring edition',
    showFooterPageNumbers: true,
    settings: defaultSettings(),
    comments: [
      {
        id: 'c-1',
        author: 'Mara O.',
        createdAt: '2026-04-10T14:20:00Z',
        quote: 'thirty strangers become a crew',
        text: 'Should we mention the Thursday open-house signup link right here too?',
        resolved: false,
        replies: [],
      },
    ],
    sources: [
      {
        id: 'src-1',
        tag: 'Albers1963',
        kind: 'book',
        author: 'Albers, Josef',
        title: 'Interaction of Color',
        year: '1963',
        publisher: 'Yale University Press',
      },
      {
        id: 'src-2',
        tag: 'ArtCraft2026',
        kind: 'website',
        author: 'ArtCraft Collective',
        title: 'Shared Printmaking & Kiln Safety Notes',
        year: '2026',
        publisher: 'Open Studio Press',
        url: 'https://getartcraft.com/',
      },
    ],
    updatedAt: new Date().toISOString(),
    savedLocally: true,
    bodyHtml: `
<p class="wc-style-title">The Open Studio Handbook</p>
<p class="wc-style-subtitle">How a small community of makers shares space, tools and time</p>
<p class="wc-style-normal">Every Thursday evening the old print shop on Alder Street fills with people who make things. <b>Painters</b> set up by the north windows, <i>letterpress</i> regulars claim the back room, and somebody always brings bread. This handbook collects what we have learned about running a shared studio: the routines that keep it pleasant, the tools we pool, and the small agreements that let thirty strangers become a crew.</p>
<h1 class="wc-style-h1">Why share a studio?</h1>
<p class="wc-style-normal">Rent is the obvious reason, but it is not the best one. A shared room puts your work next to work you would never have seen otherwise. A ceramicist explains glaze chemistry to a comic artist; a photographer borrows a weaver's loom for a still life. The cross-talk is the point.</p>
<blockquote class="wc-style-quote">A studio is a place where unfinished things are welcome.</blockquote>
<h2 class="wc-style-h2">What we agree on</h2>
<ul>
  <li><b>Clean as you go. </b>Leave a table the way you would like to find it.</li>
  <li><b>Label what is yours. </b>Unlabelled supplies on the commons shelf are fair game.</li>
  <li><b>Ask before you borrow. </b>Even from the shelf, a quick note helps everyone keep track.</li>
  <li><b>Quiet hours </b>run from 9 to 11 on weekday mornings.</li>
</ul>
<h2 class="wc-style-h2">Shared equipment</h2>
<p class="wc-style-normal">The table below lists what the membership owns together and who keeps each item in working order.</p>
<table class="wc-table-accent">
  <thead>
    <tr>
      <th>Equipment</th>
      <th>Location</th>
      <th>Steward</th>
      <th>Booking</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Etching press</td><td>Back room</td><td>Mara O.</td><td>Sign-up sheet</td></tr>
    <tr><td>Kiln (cone 10)</td><td>Yard shed</td><td>Theo P.</td><td>48 h notice</td></tr>
    <tr><td>Large-format printer</td><td>Office</td><td>Ines R.</td><td>Calendar</td></tr>
    <tr><td>Light table</td><td>North windows</td><td>Anyone</td><td>First come</td></tr>
  </tbody>
</table>
<h2 class="wc-style-h2">Opening the studio</h2>
<ol>
  <li>Switch on the main breaker by the door.</li>
  <li>Open both skylights unless it is raining.</li>
  <li>Start the kettle. This step is not optional.</li>
  <li>Check the booking sheet for the kiln and press.</li>
</ol>
<h1 class="wc-style-h1">Membership</h1>
<p class="wc-style-normal">Membership is <b style="color: #156082;">pay what you can</b>, reviewed every season. New members shadow a regular for their first two visits, and everyone takes one cleaning shift a month. If you have never made anything before, you are exactly who we hoped would show up.</p>
<p class="wc-style-normal">Questions go to the front desk, or to the notice board by the sink. <a href="https://getartcraft.com/" target="_blank" rel="noopener noreferrer">Visit the community board</a> for events.</p>
`.trim(),
  };
}

export function createBlankDocument(author = 'Author'): WordDocument {
  return {
    id: makeId(),
    title: 'Document1',
    author,
    subject: '',
    headerLeft: '',
    headerRight: '',
    showFooterPageNumbers: true,
    settings: defaultSettings(),
    comments: [],
    sources: [],
    updatedAt: new Date().toISOString(),
    savedLocally: false,
    bodyHtml: '<p class="wc-style-normal"><br></p>',
  };
}

export function createLetterDocument(author = 'Your Name'): WordDocument {
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return {
    id: makeId(),
    title: 'Letter',
    author,
    subject: 'Business Letter',
    headerLeft: '',
    headerRight: '',
    showFooterPageNumbers: false,
    settings: defaultSettings(),
    comments: [],
    sources: [],
    updatedAt: new Date().toISOString(),
    savedLocally: false,
    bodyHtml: `
<p class="wc-style-title">Your Name</p>
<p class="wc-style-normal">123 Your Street · City, ST 00000 · you@example.com</p>
<p class="wc-style-normal"><br></p>
<p class="wc-style-normal">${today}</p>
<p class="wc-style-normal"><br></p>
<p class="wc-style-normal">Recipient Name</p>
<p class="wc-style-normal">Title, Company</p>
<p class="wc-style-normal">Street Address</p>
<p class="wc-style-normal"><br></p>
<p class="wc-style-normal">Dear Recipient,</p>
<p class="wc-style-normal">Start with a sentence that says why you are writing. Keep paragraphs short and specific, and close with what you would like to happen next.</p>
<p class="wc-style-normal">Thank you for your time.</p>
<p class="wc-style-normal">Sincerely,</p>
<p class="wc-style-normal"><br></p>
<p class="wc-style-normal">Your Name</p>
`.trim(),
  };
}

export function createResumeDocument(author = 'Alex Rivera'): WordDocument {
  return {
    id: makeId(),
    title: 'Résumé — Alex Rivera',
    author,
    subject: 'Curriculum Vitae',
    headerLeft: '',
    headerRight: '',
    showFooterPageNumbers: false,
    settings: defaultSettings(),
    comments: [],
    sources: [],
    updatedAt: new Date().toISOString(),
    savedLocally: false,
    bodyHtml: `
<p class="wc-style-title">Alex Rivera</p>
<p class="wc-style-normal">Illustrator · alex@example.com · portfolio.example.com</p>
<h1 class="wc-style-h1">Experience</h1>
<p class="wc-style-normal" style="display: flex; justify-content: space-between;"><span>Lead Illustrator, Harbor Books</span><i>2021 – present</i></p>
<p class="wc-style-normal" style="display: flex; justify-content: space-between;"><span>Freelance Illustrator</span><i>2016 – 2021</i></p>
<h1 class="wc-style-h1">Education</h1>
<p class="wc-style-normal" style="display: flex; justify-content: space-between;"><span>BFA Illustration, Coastal College of Art</span><i>2016</i></p>
<h1 class="wc-style-h1">Skills</h1>
<p class="wc-style-normal">Ink, gouache, digital painting, book layout, lettering</p>
`.trim(),
  };
}

export function createReportDocument(author = 'Author'): WordDocument {
  return {
    id: makeId(),
    title: 'Report',
    author,
    subject: 'Quarterly Report',
    headerLeft: 'Report Title',
    headerRight: '',
    showFooterPageNumbers: true,
    settings: defaultSettings(),
    comments: [],
    sources: [],
    updatedAt: new Date().toISOString(),
    savedLocally: false,
    bodyHtml: `
<p class="wc-style-title">Report Title</p>
<p class="wc-style-subtitle">Subtitle or date</p>
<h1 class="wc-style-h1">Summary</h1>
<p class="wc-style-normal">Summarise the findings in two or three sentences.</p>
<h1 class="wc-style-h1">Background</h1>
<p class="wc-style-normal">Describe the context and the question the report answers.</p>
<h1 class="wc-style-h1">Findings</h1>
<h2 class="wc-style-h2">First finding</h2>
<p class="wc-style-normal">Explain the evidence.</p>
<h1 class="wc-style-h1">Recommendations</h1>
<p class="wc-style-normal">List what should happen next.</p>
`.trim(),
  };
}

export const TEMPLATES = [
  { id: 'blank', name: 'Blank document', subtitle: 'Clean page', create: createBlankDocument },
  { id: 'sample', name: 'Studio handbook', subtitle: 'Sample document', create: createSampleDocument },
  { id: 'letter', name: 'Letter', subtitle: 'Block style', create: createLetterDocument },
  { id: 'resume', name: 'Résumé', subtitle: 'One-page CV', create: createResumeDocument },
  { id: 'report', name: 'Report', subtitle: 'Structured sections', create: createReportDocument },
] as const;

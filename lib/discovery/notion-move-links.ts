import { notionMigrationPath } from './notion-migration-path.ts';
import { notionExportFormatsPath } from './notion-export-formats-path.ts';

type Language = 'en' | 'zh-Hant';
// A string is plain text. A pair is link text and an English path.
type Part = string | readonly [text: string, path: string];

// Only comparisons whose readers are leaving Notion and whose apps the guides help with.
const moves: Record<string, Record<Language, readonly Part[]>> = {
  'offline-notion-alternatives': {
    en: [
      'Bringing notes from Notion? If your new app imports a Notion export file, first ',
      ['check the pages, links and attachments in the ZIP', notionExportFormatsPath],
      '. We also tested ',
      ['moving a Notion sample to Obsidian and Joplin', notionMigrationPath],
      '.',
    ],
    'zh-Hant': [
      '要把 Notion 的筆記搬過來？如果新工具會匯入 Notion 匯出檔，請先',
      ['檢查 ZIP 裡的頁面、連結和附件', notionExportFormatsPath],
      '。我們也實測過',
      ['把 Notion 範例筆記搬到 Obsidian 和 Joplin', notionMigrationPath],
      '。',
    ],
  },
  'simple-notion-alternatives': {
    en: [
      'Moving from Notion to Joplin or Obsidian? See ',
      ['which links, images and attachments carried over in our test', notionMigrationPath],
      '.',
    ],
    'zh-Hant': [
      '要從 Notion 搬到 Joplin 或 Obsidian？看看',
      ['實測後哪些連結、圖片和附件保留下來', notionMigrationPath],
      '。',
    ],
  },
};

export function notionMoveLinks(slug: string, language: Language) {
  if (!Object.hasOwn(moves, slug)) return undefined;
  const prefix = language === 'en' ? '' : '/zh-hant';
  return moves[slug][language].map(part => typeof part === 'string' ? { text: part } : { text: part[0], href: prefix + part[1] });
}

// Documented by Notion, not tested here. The source and check date are shown with the text.
const offlineNote = {
  en: {
    title: 'Do you need to leave Notion?',
    text: 'If you only need a few pages without a connection, Notion’s desktop and mobile apps may be enough. You can view and edit pages offline after downloading them on that device. Subpages need their own download, a database keeps only the first 50 rows of its first view, and Notion in a web browser does not work offline.',
  },
  'zh-Hant': {
    title: '一定要離開 Notion 嗎？',
    text: '如果只是偶爾要在斷網時看幾頁，Notion 的桌面版和行動版 App 可能就夠用。頁面先下載到該裝置後，就能離線查看和編輯。子頁要另外下載，資料庫只會保留第一個檢視的前 50 列，瀏覽器版則無法離線使用。',
  },
};

export function notionOfflineNote(slug: string, language: Language) {
  return slug === 'offline-notion-alternatives' ? offlineNote[language] : undefined;
}

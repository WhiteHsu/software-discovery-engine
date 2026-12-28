import OfficialHelp from './OfficialHelp';
import { notionOfflineNote } from '@/lib/discovery/notion-move-links';

export default function NotionOfflineNote({ slug, language }: { slug: string; language: 'en' | 'zh-Hant' }) {
  const note = notionOfflineNote(slug, language);
  return note ? <section><h2>{note.title}</h2><p>{note.text}</p><OfficialHelp locale={language} sources={['notionOffline']}/></section> : null;
}

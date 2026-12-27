import Link from 'next/link';
import OfficialHelp from './OfficialHelp';
import { notionMoveLinks, notionOfflineNote } from '@/lib/discovery/notion-move-links';

export default function NotionMoveLinks({ slug, language }: { slug: string; language: 'en' | 'zh-Hant' }) {
  const parts = notionMoveLinks(slug, language), offline = notionOfflineNote(slug, language);
  return parts ? <>{offline && <section><h2>{offline.title}</h2><p>{offline.text}</p><OfficialHelp locale={language} sources={['notionOffline']}/></section>}<p>{parts.map(part => part.href ? <Link key={part.text} href={part.href}>{part.text}</Link> : part.text)}</p></> : null;
}

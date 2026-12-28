import Link from 'next/link';
import { notionMoveLinks } from '@/lib/discovery/notion-move-links';

export default function NotionMoveLinks({ slug, language }: { slug: string; language: 'en' | 'zh-Hant' }) {
  const parts = notionMoveLinks(slug, language);
  return parts ? <p>{parts.map(part => part.href ? <Link key={part.text} href={part.href}>{part.text}</Link> : part.text)}</p> : null;
}

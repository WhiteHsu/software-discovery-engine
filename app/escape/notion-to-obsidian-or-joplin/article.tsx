import Link from 'next/link';
import styles from './article.module.css';
import type { Metadata } from 'next';
import { notionMigrationPath } from '@/lib/discovery/notion-migration-path';
import { notionTroubleshootingPath } from '@/lib/discovery/notion-troubleshooting-path';
import { notionExportFormatsPath } from '@/lib/discovery/notion-export-formats-path';
import { requestSeo } from '@/lib/discovery/seo-server';
import { jsonLd } from '@/lib/discovery/structured-data';
import copy from './copy.json';

type Locale = keyof typeof copy;
const paths = { en: notionMigrationPath, 'zh-Hant': '/zh-hant' + notionMigrationPath };

export async function migrationMetadata(locale: Locale): Promise<Metadata> {
  const seo = await requestSeo();
  const { title, description } = copy[locale];
  return {
    title,
    description,
    metadataBase: new URL(seo.origin),
    alternates: { canonical: paths[locale], languages: paths },
    robots: { index: seo.indexable, follow: seo.indexable },
  };
}

export async function MigrationArticle({ locale }: { locale: Locale }) {
  const { title, intro, checklistTitle, checklist, passLabel, download, zipLead, zipLink, resultsTitle, headers, rows, details } = copy[locale];
  const seo = await requestSeo();
  const articleUrl = seo.origin + paths[locale];
  const articleData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': articleUrl + '#article',
    mainEntityOfPage: articleUrl,
    headline: title,
    description: copy[locale].description,
    inLanguage: locale,
  };
  return (
    <div lang={locale} className={styles.page}>
      <article>
        {seo.indexable && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleData) }} />
        )}
        <nav className={styles.languages} aria-label={locale === 'en' ? 'Languages' : '語言'}>
          <Link href={paths[locale === 'en' ? 'zh-Hant' : 'en']}>
            {locale === 'en' ? '繁體中文' : 'English'}
          </Link>
          <Link href={(locale === 'en' ? '' : '/zh-hant') + '/escape/portable-personal-notes'}>
            {locale === 'en' ? 'Compare portable note apps' : '比較個人筆記可攜性'}
          </Link>
        </nav>
        <h1>{title}</h1>
        <p>{intro}</p>
        <h2>{resultsTitle}</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table} aria-label={resultsTitle}>
            <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
            <tbody>
              {rows.map(([label, obsidian, joplin]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{obsidian}</td>
                  <td>{joplin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section>
          <h2>{checklistTitle}</h2>
          <ol>
            {checklist.map(([label, check, pass]) => (
              <li key={label}>
                <strong>{label}</strong>
                <p>{check}</p>
                <p><strong>{passLabel}</strong> {pass}</p>
              </li>
            ))}
          </ol>
          <p><a href={notionMigrationPath + `/checklist?lang=${locale}`} download>{download}</a></p>
          <p>
            {zipLead}{' '}
            <Link href={(locale === 'en' ? '' : '/zh-hant') + notionExportFormatsPath}>{zipLink}</Link>
          </p>
        </section>
        {details.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <p>
          <Link href={(locale === 'en' ? '' : '/zh-hant') + notionTroubleshootingPath}>
            {locale === 'en' ? 'Troubleshoot missing Notion attachments and broken links' : '排查 Notion 匯出後遺失的附件與失效連結'}
          </Link>
        </p>
      </article>
    </div>
  );
}

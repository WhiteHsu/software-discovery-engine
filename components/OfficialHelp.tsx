import { officialHelp, officialHelpChecked } from '@/lib/discovery/notion-official-help';

export default function OfficialHelp({ locale, sources }: { locale: 'en' | 'zh-Hant'; sources: (keyof typeof officialHelp)[] }) {
  return (
    <p>
      {locale === 'en' ? 'Official help (in English), checked ' : '官方說明（英文），查核日期 '}
      <time dateTime={officialHelpChecked}>{officialHelpChecked}</time>
      {locale === 'en' ? ': ' : '：'}
      {sources.map((source, index) => (
        <span key={source}>
          {index > 0 && (locale === 'en' ? ', ' : '、')}
          <a href={officialHelp[source].url} target="_blank" rel="noopener noreferrer">{officialHelp[source][locale]}</a>
        </span>
      ))}
    </p>
  );
}

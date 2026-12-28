import Link from 'next/link';

// The source facts changed after the last reviewed translation. Say so, and link to the current version.
export default function TranslationNotice({ english }: { english: string }) {
  return (
    <aside role="note" data-translation-pending>
      部分內容最近更新，中文翻譯尚待查核。完整內容請見<Link href={english} hrefLang="en">英文版</Link>。
    </aside>
  );
}

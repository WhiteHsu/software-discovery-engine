import { LocaleHeader } from '@/components/LocaleChrome';
import { chineseProduct, chineseRoute, zhHiddenGems, zhHome } from '@/lib/i18n/pilot';
import { getChineseEscape, getChineseHiddenGems, getChineseProduct } from '@/lib/i18n/server';

export default async function HeaderPage({ params }: { params: Promise<{ segments?: string[] }> }) {
  const { segments = [] } = await params;
  const path = '/' + segments.join('/');
  const localizedPath = path === zhHome || path.startsWith(zhHome + '/') ? path : zhHome + path;
  const product = chineseProduct(localizedPath);
  const guide = chineseRoute(localizedPath);

  if (product && await getChineseProduct(product).catch(() => null)) {
    return <LocaleHeader availableSlugs={[]} availableProducts={[product]} />;
  }
  if (guide && await getChineseEscape(guide).catch(() => null)) {
    return <LocaleHeader availableSlugs={[guide]} />;
  }
  const hiddenGemsAvailable = localizedPath === zhHiddenGems
    && (await getChineseHiddenGems().catch(() => [])).length > 0;
  return <LocaleHeader availableSlugs={[]} hiddenGemsAvailable={hiddenGemsAvailable} />;
}

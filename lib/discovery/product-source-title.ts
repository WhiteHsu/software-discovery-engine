import type { Source } from './model';

export function productSourceTitle(source: Source, locale: 'en' | 'zh-Hant') {
  const isGenericAffineTitle = source.title === 'AFFiNE — AI source review reference'
    || source.title === 'affine — platform reference';

  if (isGenericAffineTitle && source.url === 'https://affine.pro/download') {
    return locale === 'zh-Hant' ? 'AFFiNE 官方下載與支援平台' : 'AFFiNE download and supported platforms';
  }

  if (source.title === 'AFFiNE — AI source review reference' && source.url === 'https://affine.pro/pricing') {
    return locale === 'zh-Hant' ? 'AFFiNE 官方方案與價格' : 'AFFiNE plans and pricing';
  }

  return source.title;
}

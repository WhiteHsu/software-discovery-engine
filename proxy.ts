import {NextResponse,type NextRequest} from 'next/server';
import {zhHome} from './lib/i18n/pilot';
export function proxy(request:NextRequest){
 const headers=new Headers(request.headers);
 // Always overwrite incoming headers; locale is determined solely by the URL.
 const path = request.nextUrl.pathname;
 const isTraditionalChinese = path === zhHome || path.startsWith(zhHome + '/');
 headers.set('x-toolelse-language', isTraditionalChinese ? 'zh-Hant' : 'en');
 headers.set('x-toolelse-path',path);
 return NextResponse.next({request:{headers}});
}
export const config={matcher:['/((?!api|_next|favicon.ico).*)']};

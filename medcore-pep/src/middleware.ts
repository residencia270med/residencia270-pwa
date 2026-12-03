import { NextResponse, type NextRequest } from "next/server";

// Barreira de navegação: sem cookie de sessão, páginas internas levam ao login.
// A validação real da sessão ocorre no servidor em toda chamada de API.
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (!req.cookies.get("medcore_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?voltar=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/ambientes/:path*", "/a/:path*", "/print/:path*", "/conta/:path*", "/admin/:path*"] };

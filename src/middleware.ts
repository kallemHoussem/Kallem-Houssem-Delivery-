import createIntlMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18n = createIntlMiddleware(routing);

// Areas that require a logged-in user. Role checks happen in each area's layout (server side) and in RLS.
const PROTECTED = ["/account", "/merchant", "/driver", "/admin"];

export async function middleware(request: NextRequest) {
  const response = handleI18n(request);

  // Refresh the Supabase session cookie on every request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) =>
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          ),
      },
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const match = request.nextUrl.pathname.match(/^\/(fr|ar)(\/.*)?$/);
  if (match) {
    const [, locale, rest = "/"] = match;
    const isProtected = PROTECTED.some((p) => rest === p || rest.startsWith(`${p}/`));
    if (isProtected && !user) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/login`;
      url.search = "";
      url.searchParams.set("next", rest);
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};

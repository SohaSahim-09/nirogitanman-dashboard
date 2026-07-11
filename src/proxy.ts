import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  // Public routes — always accessible
  const publicPaths = ['/login', '/signup', '/']
  if (publicPaths.includes(path)) {
    // If user is already logged in and tries to visit auth pages or root, redirect to their portal
    if (user && (path === '/login' || path === '/signup' || path === '/')) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      const role = profile?.role ?? 'patient'

      const isDemo = user.email === 'sheikh9soha@gmail.com' || user.email === 'test@gmail.com'
      const previewRole = request.cookies.get('niro_preview_role')?.value
      const activeRole = (isDemo && previewRole) ? previewRole : role

      return NextResponse.redirect(new URL(`/${activeRole}`, request.url))
    }
    return supabaseResponse
  }

  // Protected routes — require auth
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Role-based access control
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = profile?.role ?? 'patient'

  const isDemo = user.email === 'sheikh9soha@gmail.com' || user.email === 'test@gmail.com'
  const previewRole = request.cookies.get('niro_preview_role')?.value

  // Admin route protection — only admins can access /admin
  if (path.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }

  if (!isDemo) {
    // Redirect to correct portal if accessing wrong role's area
    if (path.startsWith('/patient') && role !== 'patient') {
      return NextResponse.redirect(new URL(`/${role}`, request.url))
    }
    if (path.startsWith('/doctor') && role !== 'doctor') {
      return NextResponse.redirect(new URL(`/${role}`, request.url))
    }
    if (path.startsWith('/expert') && role !== 'expert') {
      return NextResponse.redirect(new URL(`/${role}`, request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

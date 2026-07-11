import { redirect } from 'next/navigation'

// Root → redirect to login (middleware handles auth-aware redirects)
export default function RootPage() {
  redirect('/login')
}

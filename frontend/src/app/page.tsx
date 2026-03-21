// src/app/page.tsx
import { redirect } from 'next/navigation';

export default function RootPage() {
  // Next.js will redirect to /auth on first load
  // The app layout handles token-based redirect to /dashboard
  redirect('/auth');
}

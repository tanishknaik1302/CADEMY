import { redirect } from 'next/navigation';

/** Password resets now use a 6-digit emailed code; old reset links land on that page. */
export default function ResetPasswordPage() {
  redirect('/forgot-password');
}

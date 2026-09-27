import Link from 'next/link';
import s from '../status.module.css';

export default function AppNotFound() {
  return (
    <div className={s.box}>
      <span className={s.code}>404</span>
      <h1>Not in the drawing set</h1>
      <p>This page does not exist, or it is not available to your account.</p>
      <div className="row" style={{ gap: 16 }}>
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/learn">Curriculum</Link>
        <Link href="/search">Search</Link>
      </div>
    </div>
  );
}

import s from '../status.module.css';

export default function Loading() {
  return (
    <div className={s.loading} role="status" aria-live="polite">
      <span className={s.loadingBar} aria-hidden="true" />
      <span className="visually-hidden">Loading</span>
    </div>
  );
}

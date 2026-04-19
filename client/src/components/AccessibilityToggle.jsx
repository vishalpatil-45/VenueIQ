export default function AccessibilityToggle({ enabled, onToggle, t }) {
  return (
    <button
      className={`btn btn-icon ${enabled ? 'btn-primary' : 'btn-ghost'}`}
      onClick={onToggle}
      aria-label={`${t('header.accessibility')} mode: ${enabled ? 'on' : 'off'}`}
      aria-pressed={enabled}
      title={t('header.accessibility')}
    >
      <span aria-hidden="true" style={{ fontSize: '16px' }}>{enabled ? '♿' : '👁️'}</span>
    </button>
  );
}

import ScrambleText from './fx/ScrambleText';

/**
 * Small mono eyebrow above a section headline: "(01) ── ABOUT ME".
 * Text decodes from random glyphs when it scrolls into view.
 */
export default function SectionLabel({ children, index, style }) {
  const text = typeof children === 'string' ? children : String(children ?? '');
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.75rem',
      fontFamily: 'var(--mono)', fontSize: 'var(--text-xs)', color: 'var(--text)',
      marginBottom: 'var(--space-md)', textTransform: 'uppercase', letterSpacing: '0.14em',
      ...style,
    }}>
      {index != null && <span style={{ color: 'var(--accent)' }}>({String(index).padStart(2, '0')})</span>}
      <span aria-hidden="true" style={{ width: 28, height: 1, background: 'var(--border-strong)', display: 'inline-block' }} />
      <span aria-hidden="true" style={{ width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', display: 'inline-block' }} />
      <ScrambleText text={text} hover />
    </div>
  );
}

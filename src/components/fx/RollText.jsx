/**
 * Hover text-roll: the label slides up and an accent-coloured copy rolls in
 * from below. Triggers when any ancestor with class "roll-host" is hovered
 * (or the RollText itself).
 */
export default function RollText({ children, className = '' }) {
  const text = typeof children === 'string' ? children : '';
  return (
    <span className={`roll ${className}`}>
      <span className="roll-inner" data-text={text}>{children}</span>
    </span>
  );
}

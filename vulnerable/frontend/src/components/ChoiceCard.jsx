/**
 * Determine text density tier so short and long answers fit comfortably
 * inside square text choice cards without overflowing.
 */
function getTextSizeClass(label) {
  if (label.length <= 14) return 'choice-card-text--lg'
  if (label.length <= 27) return 'choice-card-text--md'
  return 'choice-card-text--sm'
}

/**
 * Reusable quiz answer card supporting text-only and image-based choices.
 */
export default function ChoiceCard({
  choice,
  type,
  imageFit = 'cover',
  isSelected,
  isDimmed,
  onSelect,
}) {
  const classes = [
    'choice-card',
    type === 'image' ? 'choice-card--image' : 'choice-card--text',
    isSelected ? 'is-selected' : '',
    isDimmed ? 'is-dimmed' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      className={classes}
      onClick={onSelect}
    >
      {type === 'image' ? (
        <>
          <span className="choice-card-media">
            <img
              src={choice.image}
              alt={choice.sublabel ? `${choice.label} by ${choice.sublabel}` : choice.label}
              className={
                imageFit === 'contain'
                  ? 'choice-card-img choice-card-img--contain'
                  : 'choice-card-img'
              }
              loading="lazy"
            />
          </span>
          <span className="choice-card-caption">
            <span className="choice-card-label">{choice.label}</span>
            {choice.sublabel && (
              <span className="choice-card-sublabel">{choice.sublabel}</span>
            )}
          </span>
        </>
      ) : (
        <span className={`choice-card-text ${getTextSizeClass(choice.label)}`}>
          {choice.label}
        </span>
      )}
    </button>
  )
}

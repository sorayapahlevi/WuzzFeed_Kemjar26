import ChoiceCard from './ChoiceCard'

/**
 * Reusable quiz question block with a purple title banner and a 3x2 grid of choices.
 */
export default function QuestionSection({
  question,
  selectedChoiceId,
  onSelectChoice,
}) {
  const headingId = `${question.id}-title`
  const hasSelection = Boolean(selectedChoiceId)

  return (
    <section
      id={question.id}
      className="quiz-question"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="quiz-question-title">
        {question.title}
      </h2>

      <div
        className="quiz-grid"
        role="radiogroup"
        aria-labelledby={headingId}
      >
        {question.choices.map((choice) => {
          const isSelected = selectedChoiceId === choice.id
          return (
            <ChoiceCard
              key={choice.id}
              choice={choice}
              type={question.type}
              imageFit={question.imageFit}
              isSelected={isSelected}
              isDimmed={hasSelection && !isSelected}
              onSelect={() => onSelectChoice(question.id, choice.id)}
            />
          )
        })}
      </div>
    </section>
  )
}

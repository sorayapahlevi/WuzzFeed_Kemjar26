export const TIE_BREAK_PRIORITY = ['q3', 'q8', 'q1', 'q2', 'q4', 'q5', 'q6', 'q7', 'q9']

/**
 * Calculate per-character scores from final selected answers and return the
 * winning character ID. Ties are resolved by finding the first tied character
 * matched in TIE_BREAK_PRIORITY order.
 */
export function calculateQuizResult(answers, questions, characters) {
  const scores = Object.fromEntries(characters.map((entry) => [entry.id, 0]))
  const questionById = new Map(questions.map((question) => [question.id, question]))

  for (const question of questions) {
    const selectedId = answers[question.id]
    const selectedChoice = question.choices.find((choice) => choice.id === selectedId)
    if (selectedChoice?.character && selectedChoice.character in scores) {
      scores[selectedChoice.character] += 1
    }
  }

  const maxScore = Math.max(...Object.values(scores))
  const tiedCharacters = new Set(
    Object.keys(scores).filter((characterId) => scores[characterId] === maxScore)
  )

  if (tiedCharacters.size === 1) {
    return [...tiedCharacters][0]
  }

  for (const questionId of TIE_BREAK_PRIORITY) {
    const question = questionById.get(questionId)
    if (!question) continue
    const selectedChoice = question.choices.find(
      (choice) => choice.id === answers[questionId]
    )
    if (selectedChoice?.character && tiedCharacters.has(selectedChoice.character)) {
      return selectedChoice.character
    }
  }

  return [...tiedCharacters][0] ?? characters[0]?.id
}

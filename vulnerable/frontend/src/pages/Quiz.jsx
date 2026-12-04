import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { characters } from '../characters'
import QuestionSection from '../components/QuestionSection'
import { quizQuestions } from '../data/questions'
import { calculateQuizResult } from '../utils/scoring'

export default function Quiz() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState({})
  const [statusMessage, setStatusMessage] = useState('')

  function handleSelectChoice(questionId, choiceId) {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: choiceId }
      if (statusMessage && quizQuestions.every((q) => Boolean(next[q.id]))) {
        setStatusMessage('')
      }
      return next
    })
  }

  function handleSubmit(event) {
    event.preventDefault()

    const firstUnanswered = quizQuestions.find((question) => !answers[question.id])
    if (firstUnanswered) {
      const answeredCount = Object.keys(answers).length
      setStatusMessage(
        `Please answer all ${quizQuestions.length} questions (${answeredCount}/${quizQuestions.length} answered).`
      )
      document.getElementById(firstUnanswered.id)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      return
    }

    const winnerId = calculateQuizResult(answers, quizQuestions, characters)
    setAnswers({})
    navigate(`/results?character=${encodeURIComponent(winnerId)}`, {
      state: { player: state?.player },
    })
  }

  return (
    <main className="quiz-page">
      <form className="quiz-form" onSubmit={handleSubmit} noValidate>
        {quizQuestions.map((question) => (
          <QuestionSection
            key={question.id}
            question={question}
            selectedChoiceId={answers[question.id]}
            onSelectChoice={handleSelectChoice}
          />
        ))}

        <div className="quiz-submit-wrap">
          <button type="submit" className="action quiz-submit">
            See Result
          </button>
          <p className="quiz-status" role="status">
            {statusMessage}
          </p>
        </div>
      </form>
    </main>
  )
}

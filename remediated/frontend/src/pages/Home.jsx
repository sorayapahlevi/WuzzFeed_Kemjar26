import { useNavigate } from 'react-router-dom'

export default function Home() {
    const navigate = useNavigate()

    function startQuiz(event) {
        event.preventDefault()
        const input = event.currentTarget.elements.player
        const player = input.value.trim()

        if (!player) {
            input.setCustomValidity('Please enter your name.')
            input.reportValidity()
            return
        }

    navigate('/quiz', { state: { player } })
    }

    return (
        <main className="home">
        <div className="home-inner">
        <h1>Which <em>“Yaudah”</em> Character are you?</h1>

        <form onSubmit={startQuiz}>
            <label htmlFor="player">Enter your name</label>
            <input
                id="player"
                name="player"
                autoComplete="given-name"
                maxLength={80}
                required
                onInput={(event) => event.currentTarget.setCustomValidity('')}
            />
                <button type="submit" className="action home-button">
                Start Quiz <span aria-hidden="true">»</span>
                </button>
            </form>
        </div>
    </main>
    )
}
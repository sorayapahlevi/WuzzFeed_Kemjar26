import { Link, useLocation } from 'react-router-dom'
import { characters } from '../characters'

export default function Quiz() {
    const { state } = useLocation()

    return (
        <main className="quiz">
            <h1>{state?.player ? `Hi, ${state.player}!` : 'Quiz'}</h1>
            <p>Pick a character to preview their result.</p>
            <ul>
                {characters.map(({ id, name }) => (
                <li key={id}>
                    <Link to={`/results?character=${encodeURIComponent(id)}`}>
                    {name}
                    </Link>
                </li>
                ))}
            </ul>
        </main>
        )
}
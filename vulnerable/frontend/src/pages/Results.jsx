import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { characters } from '../characters'

export default function Results() {
    const [params] = useSearchParams()
    const id = params.get('character')
    const character = id === null
        ? characters[0]
        : characters.find((entry) => entry.id === id)

    if (!character) {
        return (
            <main className="quiz">
                <h1>Result not found</h1>
                <Link to="/quiz">Back to Quiz</Link>
        </main>
        )
    }

    return <ResultCard key={character.id} character={character} />
}

function ResultCard({ character }) {
    const [shareStatus, setShareStatus] = useState('')
    const [photoFailed, setPhotoFailed] = useState(false)

    async function shareResult() {
        const url = new URL('/results', window.location.origin)
        url.searchParams.set('character', character.id)
        
        try {
            await navigator.clipboard.writeText(url.href)
            setShareStatus('Result link copied.')
        } catch {
        setShareStatus('Copy the result link from your browser’s address bar.')
        }
    }

    return (
        <main className="results">
            <section className="result-card" aria-labelledby="result-title">
                <div className="result-content">
                <div className="photo-frame">
                    {character.photo && !photoFailed ? (
                    <img
                        className="result-photo"
                        src={`/results/${encodeURIComponent(character.photo)}`}
                        alt={character.name}
                        onError={() => setPhotoFailed(true)}
                    />
                    ) : (
                    <div className="photo-placeholder">foto</div>
                    )}
                </div>

                <div className="result-text">
                    <h1 id="result-title">You got {character.name}</h1>
                    <p>{character.description || 'description'}</p>
                </div>
                </div>

                <button type="button" className="share" onClick={shareResult}>
                Share your Result!
                </button>
                <p className="share-status" role="status">{shareStatus}</p>
            </section>

            <Link className="action retake" to="/">
                Retake Quiz <span aria-hidden="true">»</span>
            </Link>
        </main>
    )
}
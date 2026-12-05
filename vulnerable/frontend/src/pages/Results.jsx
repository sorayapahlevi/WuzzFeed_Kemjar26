import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { characters } from '../characters'

export default function Results() {
    const [params] = useSearchParams()
    const id = params.get('character')
    const redirectOverride = params.get('redirect')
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

    return (
        <ResultCard
            key={character.id}
            character={character}
            redirectOverride={redirectOverride}
        />
    )
}

function ResultCard({ character, redirectOverride }) {
    const [shareStatus, setShareStatus] = useState('')
    const [photoFailed, setPhotoFailed] = useState(false)

    const defaultShareTarget = `/api/mock-share?character=${encodeURIComponent(character.id)}`
    const shareTarget = redirectOverride || defaultShareTarget
    const retakeTarget = redirectOverride || '/'

    const shareHref = `/api/share?character=${encodeURIComponent(character.id)}&redirect=${encodeURIComponent(shareTarget)}`
    const retakeHref = `/api/retake?redirect=${encodeURIComponent(retakeTarget)}`

    function handleShareClick() {
        const url = new URL('/results', window.location.origin)
        url.searchParams.set('character', character.id)

        if (navigator.clipboard?.writeText) {
            setShareStatus('Opening share page...')
            navigator.clipboard.writeText(url.href).then(
                () => setShareStatus('Result link copied.'),
                () => setShareStatus('Opening share page...')
            )
        } else {
            setShareStatus('Opening share page...')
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
                                src={character.photo}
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

                <a className="share" href={shareHref} onClick={handleShareClick}>
                    Share your Result!
                </a>
                <p className="share-status" role="status">{shareStatus}</p>
            </section>

            <a className="action retake" href={retakeHref}>
                Retake Quiz <span aria-hidden="true">»</span>
            </a>
        </main>
    )
}

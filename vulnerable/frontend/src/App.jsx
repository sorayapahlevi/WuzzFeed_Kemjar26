import { Link, Route, Routes } from 'react-router-dom'
import logo from './assets/WuzzFeed.svg'
import Home from './pages/Home'
import Quiz from './pages/Quiz'
import Results from './pages/Results'

export default function App() {
  return (
    <>
      <header className="brand">
        <Link to="/">
          <img src={logo} alt="WuzzFeed — Home" />
        </Link>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/results" element={<Results />} />
        <Route
          path="*"
          element={
            <main className="quiz">
              <h1>Page not found</h1>
              <Link to="/">Back to Home</Link>
            </main>
          }
        />
      </Routes>
    </>
  )
}
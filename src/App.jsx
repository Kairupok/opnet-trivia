import { useState, useCallback } from 'react'
import './index.css'

const CATEGORIES = [
  'General Knowledge',
  'Science & Technology',
  'Crypto & Web3',
  'Gaming',
  'Movies & TV',
  'Music',
  'Sports',
  'History',
  'Geography',
  'Food & Drink'
]

const DIFFICULTIES = ['easy', 'medium', 'hard']

function App() {
  const [screen, setScreen] = useState('setup') // setup, loading, game, results, error
  const [categories, setCategories] = useState([])
  const [difficulty, setDifficulty] = useState('medium')
  const [questionCount, setQuestionCount] = useState(10)
  const [questions, setQuestions] = useState([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [score, setScore] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showResult, setShowResult] = useState(false)
  const [error, setError] = useState('')

  const toggleCategory = (category) => {
    setCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  const generateQuestions = useCallback(async () => {
    if (categories.length === 0) {
      setError('Please select at least one category')
      return
    }

    setScreen('loading')
    setError('')

    const prompt = `Generate ${questionCount} trivia questions about: ${categories.join(', ')}.
Difficulty: ${difficulty.toUpperCase()}.

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0
    }
  ]
}

Requirements:
- Questions should be ${difficulty} difficulty
- Each option should be plausible and distinct
- correctIndex must be 0-3
- Questions should be fun and engaging
- Include topics from: ${categories.join(', ')}
- Make sure 4 different options per question
- NO duplicate questions
- Return ONLY the JSON, no explanation`

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY || '',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          messages: [{ role: 'user', content: prompt }]
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate questions')
      }

      const data = await response.json()
      const content = data.content?.[0]?.text || ''

      // Parse JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('Invalid response format')
      }

      const parsed = JSON.parse(jsonMatch[0])

      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error('Invalid questions format')
      }

      // Validate questions
      const validQuestions = parsed.questions.filter(q =>
        q.question &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex < 4
      )

      if (validQuestions.length === 0) {
        throw new Error('No valid questions generated')
      }

      // Pad with fallback questions if needed
      while (validQuestions.length < questionCount) {
        validQuestions.push({
          question: `What do you know about ${categories[0]}?`,
          options: ['A', 'B', 'C', 'D'],
          correctIndex: 0
        })
      }

      setQuestions(validQuestions.slice(0, questionCount))
      setCurrentQuestion(0)
      setScore(0)
      setScreen('game')
    } catch (err) {
      console.error('Error generating questions:', err)
      setError(err.message || 'Failed to generate questions')
      setScreen('error')
    }
  }, [categories, difficulty, questionCount])

  const handleAnswer = (index) => {
    if (showResult) return

    setSelectedAnswer(index)
    setShowResult(true)

    const isCorrect = index === questions[currentQuestion].correctIndex
    if (isCorrect) {
      setScore(prev => prev + 1)
    }

    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(prev => prev + 1)
        setSelectedAnswer(null)
        setShowResult(false)
      } else {
        setScreen('results')
      }
    }, 1500)
  }

  const restartGame = () => {
    setScreen('setup')
    setCategories([])
    setDifficulty('medium')
    setQuestionCount(10)
    setQuestions([])
    setCurrentQuestion(0)
    setScore(0)
    setSelectedAnswer(null)
    setShowResult(false)
    setError('')
  }

  const getPerformanceTier = () => {
    const percentage = (score / questions.length) * 100
    if (percentage >= 90) return { text: 'LEGENDARY!', class: 'tier-legendary' }
    if (percentage >= 70) return { text: 'EPIC WIN!', class: 'tier-epic' }
    if (percentage >= 50) return { text: 'NICE PLAY!', class: 'tier-nice' }
    if (percentage >= 30) return { text: 'KEEP PRACTICING', class: 'tier-practice' }
    return { text: 'TRY AGAIN', class: 'tier-again' }
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">OPNET</h1>
        <p className="subtitle">TRIVIA</p>
      </header>

      {screen === 'setup' && (
        <div className="screen setup-screen">
          {error && <div className="error-msg">{error}</div>}

          <div className="section-title">Select Categories</div>
          <div className="category-grid">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`category-btn ${categories.includes(cat) ? 'selected' : ''}`}
                onClick={() => toggleCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="section-title">Difficulty</div>
          <div className="difficulty-btns">
            {DIFFICULTIES.map(diff => (
              <button
                key={diff}
                className={`difficulty-btn ${diff} ${difficulty === diff ? 'selected' : ''}`}
                onClick={() => setDifficulty(diff)}
              >
                {diff}
              </button>
            ))}
          </div>

          <div className="section-title">Questions</div>
          <div className="slider-container">
            <div className="slider-label">
              <span>Number of questions</span>
              <span className="slider-value">{questionCount}</span>
            </div>
            <input
              type="range"
              min="5"
              max="20"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="slider"
            />
          </div>

          <button
            className="start-btn"
            onClick={generateQuestions}
            disabled={categories.length === 0}
          >
            START GAME
          </button>
        </div>
      )}

      {screen === 'loading' && (
        <div className="screen loading-screen">
          <div className="loading-spinner"></div>
          <div className="loading-title">GENERATING TRIVIA</div>
          <div className="loading-text">Consulting the oracle...</div>
        </div>
      )}

      {screen === 'game' && questions[currentQuestion] && (
        <div className="screen game-screen">
          <div className="progress-bar-container">
            <div className="progress-info">
              <span className="question-counter">
                QUESTION {currentQuestion + 1}/{questions.length}
              </span>
              <span className="score-display">SCORE: {score}</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="question-card">
            <div className="question-text">
              {questions[currentQuestion].question}
            </div>
          </div>

          <div className="options-grid">
            {questions[currentQuestion].options.map((option, index) => (
              <button
                key={index}
                className={`option-btn ${
                  showResult
                    ? index === questions[currentQuestion].correctIndex
                      ? 'correct'
                      : index === selectedAnswer
                        ? 'wrong'
                        : index === questions[currentQuestion].correctIndex
                          ? 'reveal-correct'
                          : ''
                    : ''
                }`}
                onClick={() => handleAnswer(index)}
                disabled={showResult}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}

      {screen === 'results' && (
        <div className="screen results-screen">
          <div className="results-card">
            <h2 className="results-title">GAME OVER</h2>

            <div className="score-display-large">
              <span className="score-fraction">{score}/{questions.length}</span>
              <span className="score-label">CORRECT ANSWERS</span>
            </div>

            <div className="percentage">
              {Math.round((score / questions.length) * 100)}%
            </div>

            <div className={`performance-tier ${getPerformanceTier().class}`}>
              {getPerformanceTier().text}
            </div>

            <button className="play-again-btn" onClick={restartGame}>
              PLAY AGAIN
            </button>
          </div>
        </div>
      )}

      {screen === 'error' && (
        <div className="screen error-screen">
          <div className="error-card">
            <h2 className="error-title">SYSTEM ERROR</h2>
            <p className="error-message">{error || 'Something went wrong. Please try again.'}</p>
            <button className="retry-btn" onClick={restartGame}>
              TRY AGAIN
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

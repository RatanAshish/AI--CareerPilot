import { useEffect, useRef, useState } from 'react'

const FILLER_REGEX = /\b(um|uh|uhh|umm|like|basically|actually|you know)\b/gi

function countFillers(text) {
  const matches = (text || '').match(FILLER_REGEX)
  return matches ? matches.length : 0
}

export default function MockInterviewRoom({
  targetRole,
  interviewType,
  difficulty,
  onComplete,
  onCancel,
}) {
  const [transcript, setTranscript] = useState([])
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [turnNumber, setTurnNumber] = useState(1)
  const [loadingNext, setLoadingNext] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [error, setError] = useState('')
  const [secondsElapsed, setSecondsElapsed] = useState(0)

  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [mediaNotice, setMediaNotice] = useState('')

  const startedRef = useRef(false)
  const recognitionRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const latestInterviewerMsg =
    [...transcript].reverse().find((m) => m.speaker === 'Interviewer')?.text || ''

  const allCandidateText =
    transcript
      .filter((m) => m.speaker === 'Candidate')
      .map((m) => m.text)
      .join(' ') +
    ' ' +
    currentAnswer

  const totalFillerWords = countFillers(allCandidateText)
  const currentWordCount = currentAnswer.trim()
    ? currentAnswer.trim().split(/\s+/).length
    : 0

  // Start interview on mount (guarded for StrictMode)
  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    fetchNextQuestion([])
  }, [])

  // Live interview clock
  useEffect(() => {
    if (evaluating) return
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [evaluating])

  // Cleanup camera, mic, speech on unmount
  useEffect(() => {
    return () => {
      stopListening()
      stopCamera()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  function speakText(text) {
    if (!window.speechSynthesis || !text) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  async function toggleCamera() {
    if (cameraOn) {
      stopCamera()
      return
    }
    setMediaNotice('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      })
      streamRef.current = stream
      setCameraOn(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 50)
    } catch {
      setMediaNotice('Camera permission denied or unavailable. You can continue without camera.')
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraOn(false)
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
  }

  function toggleMic() {
    if (isListening) {
      stopListening()
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setMediaNotice('Voice input works best in Chrome/Edge. You can still type your answer.')
      return
    }

    setMediaNotice('')
    window.speechSynthesis?.cancel()
    setIsSpeaking(false)

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.continuous = true
    recognition.interimResults = false

    recognition.onresult = (event) => {
      let spoken = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          spoken += event.results[i][0].transcript + ' '
        }
      }
      if (spoken.trim()) {
        setCurrentAnswer((prev) => (prev + ' ' + spoken.trim()).trim())
      }
    }

    recognition.onerror = (event) => {
      setMediaNotice(`Mic error: ${event.error}. Please allow microphone permission.`)
      setIsListening(false)
    }

    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }

  async function fetchNextQuestion(historyList) {
    setError('')
    setLoadingNext(true)

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/interview/next', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole,
          interviewType,
          difficulty,
          history: historyList,
        }),
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Could not get next question')
      }

      const aiMsg = { speaker: 'Interviewer', text: data.question }
      setTranscript([...historyList, aiMsg])
      setTurnNumber(data.turnNumber || historyList.length + 1)
      speakText(data.question)
    } catch (err) {
      setError(err.message || 'Could not reach AI interviewer')
    } finally {
      setLoadingNext(false)
    }
  }

  async function handleSendAnswer() {
    if (!currentAnswer.trim()) {
      setError('Please speak or type your answer before sending.')
      return
    }

    stopListening()
    window.speechSynthesis?.cancel()

    const updatedHistory = [
      ...transcript,
      { speaker: 'Candidate', text: currentAnswer.trim() },
    ]
    setTranscript(updatedHistory)
    setCurrentAnswer('')
    await fetchNextQuestion(updatedHistory)
  }

  async function handleEndInterview() {
    stopListening()
    stopCamera()
    window.speechSynthesis?.cancel()

    const finalTranscript = currentAnswer.trim()
      ? [...transcript, { speaker: 'Candidate', text: currentAnswer.trim() }]
      : [...transcript]

    const questions = []
    const answers = []

    for (let i = 0; i < finalTranscript.length; i++) {
      if (finalTranscript[i].speaker === 'Interviewer') {
        questions.push(finalTranscript[i].text)
        const nextEntry = finalTranscript[i + 1]
        answers.push(
          nextEntry && nextEntry.speaker === 'Candidate' ? nextEntry.text : ''
        )
      }
    }

    if (questions.length === 0) {
      onCancel()
      return
    }

    setEvaluating(true)
    setError('')

    try {
      const token = localStorage.getItem('careerpilot_token')
      const response = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetRole,
          interviewType,
          difficulty,
          questions,
          answers,
        }),
      })

      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      if (!response.ok) {
        throw new Error(data.error || 'Could not evaluate interview')
      }

      const deliveryNote = `\n\n---\n**Delivery Summary:** Duration **${formatTime(secondsElapsed)}** • Questions Answered **${answers.filter(Boolean).length}** • Filler Words Detected (**um/uh/like/basically**): **${totalFillerWords}**`
      onComplete((data.feedback || '') + deliveryNote)
    } catch (err) {
      setError(err.message || 'Evaluation failed')
      setEvaluating(false)
    }
  }

  return (
    <div className="live-interview-shell">
      <div className="interview-room-top">
        <div className="live-badges">
          <span className="live-dot-badge">● LIVE INTERVIEW</span>
          <span className="interview-step-badge">
            Question {turnNumber} • {interviewType} ({difficulty})
          </span>
        </div>
        <span className="interview-timer">⏱ {formatTime(secondsElapsed)}</span>
      </div>

      {/* Split-Screen Video Call Layout */}
      <div className="interview-video-grid">
        <div className="video-tile interviewer-tile">
          <div className={`ai-avatar-circle ${isSpeaking ? 'speaking' : ''}`}>
            AI
          </div>
          <h4>Alex · AI Interviewer</h4>
          <p className="tile-status">
            {loadingNext
              ? 'Thinking of next question...'
              : isSpeaking
                ? 'Speaking...'
                : isListening
                  ? 'Listening to your answer...'
                  : 'Waiting for your response'}
          </p>
          {latestInterviewerMsg && (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => speakText(latestInterviewerMsg)}
            >
              🔊 Replay Question
            </button>
          )}
        </div>

        <div className="video-tile candidate-tile">
          {cameraOn ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="candidate-webcam"
            />
          ) : (
            <div className="webcam-placeholder">
              <div className="candidate-circle">You</div>
              <p>Camera is off</p>
            </div>
          )}

          <button
            type="button"
            className="secondary-btn camera-toggle-btn"
            onClick={toggleCamera}
          >
            {cameraOn ? '📷 Turn Camera Off' : '📷 Turn Camera On'}
          </button>
        </div>
      </div>

      {/* Current AI Question Box */}
      <div className="interview-q-card">
        <p className="interview-q-title">
          <strong>Interviewer:</strong>{' '}
          {loadingNext ? 'Preparing question...' : latestInterviewerMsg}
        </p>

        <div className="voice-controls">
          <button
            type="button"
            className={isListening ? 'danger-btn' : 'secondary-btn'}
            onClick={toggleMic}
            disabled={loadingNext || evaluating}
          >
            {isListening ? '⏹ Stop Mic (Listening...)' : '🎤 Speak Answer'}
          </button>

          <span className="delivery-pill">Words: {currentWordCount}</span>
          <span className="delivery-pill">Filler words: {totalFillerWords}</span>
        </div>

        {mediaNotice && <p className="error-message">{mediaNotice}</p>}
        {error && <p className="error-message">{error}</p>}

        <textarea
          className="interview-textarea"
          rows={4}
          placeholder="Speak using the mic or type your answer here..."
          value={currentAnswer}
          disabled={loadingNext || evaluating}
          onChange={(event) => setCurrentAnswer(event.target.value)}
        />

        <div className="interview-nav-actions" style={{ marginTop: '14px' }}>
          <button
            type="button"
            className="danger-btn"
            disabled={evaluating}
            onClick={handleEndInterview}
          >
            {evaluating
              ? 'Generating Scorecard...'
              : 'End Interview & Get Scorecard'}
          </button>

          <button
            type="button"
            className="edit-profile-btn"
            disabled={loadingNext || evaluating}
            onClick={handleSendAnswer}
          >
            {loadingNext ? 'AI Thinking...' : 'Send Answer →'}
          </button>
        </div>
      </div>

      {/* Live Transcript */}
      {transcript.length > 1 && (
        <div className="live-transcript-box">
          <h4>Live Transcript</h4>
          {transcript.map((item, idx) => (
            <p key={idx} className={`transcript-line ${item.speaker.toLowerCase()}`}>
              <strong>{item.speaker}:</strong> {item.text}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
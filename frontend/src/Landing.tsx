import './Landing.css'

type Props = {
  onSignIn: () => void
  onSignUp: () => void
}

const steps = [
  ['Create a job', 'Enter the role, required skills, experience and Top-K shortlist size.'],
  ['Upload resumes', 'PDF and DOCX resumes are read and cleaned automatically.'],
  ['Extract details', 'Skills, experience, education, projects and certifications are detected.'],
  ['Normalise skills', 'Aliases such as "js" and "JavaScript" are matched through hash tables and a trie.'],
  ['Score candidates', 'A transparent weighted score is calculated for every resume.'],
  ['Select Top-K', 'A max heap picks the best candidates without sorting everyone first.'],
  ['Rank everyone', 'Merge sort produces the full, stable leaderboard.'],
  ['Report and notify', 'Export PDF or CSV reports and email shortlisted candidates.'],
]

const dsa = [
  ['Hash table', 'Fast skill storage and matching', 'O(1) average lookup'],
  ['Trie', 'Prefix-based skill search', 'O(L) per word'],
  ['Max heap', 'Top-K candidate selection', 'O(n log k)'],
  ['Merge sort', 'Stable full ranking', 'O(n log n)'],
]

function Landing({ onSignIn, onSignUp }: Props) {
  return (
    <div className="lp">
      <header className="lp-nav">
        <strong className="lp-brand">ResumeRank</strong>
        <nav>
          <a href="#lp-how">How it works</a>
          <a href="#lp-dsa">DSA concepts</a>
          <button type="button" className="lp-btn ghost" onClick={onSignIn}>
            Sign in
          </button>
          <button type="button" className="lp-btn" onClick={onSignUp}>
            Sign up
          </button>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <span className="lp-eyebrow">Intelligent Resume Ranking System</span>
          <h1>Find the right candidates, faster and fairer.</h1>
          <p>
            ResumeRank evaluates resumes against your job requirements with
            transparent scoring, then ranks and shortlists candidates using
            core data structures and algorithms.
          </p>
          <div className="lp-cta">
            <button type="button" className="lp-btn big" onClick={onSignUp}>
              Get started
            </button>
            <button type="button" className="lp-btn big ghost" onClick={onSignIn}>
              Sign in
            </button>
          </div>
        </div>

        <div className="lp-card" aria-hidden="true">
          <div className="lp-card-title">Senior Developer - Top 3</div>
          {[
            ['1', 'Ayesha Khan', 96],
            ['2', 'Ahmed Raza', 88],
            ['3', 'Sara Malik', 81],
          ].map(([rank, name, score]) => (
            <div className="lp-row" key={String(rank)}>
              <span className="lp-rank">{rank}</span>
              <span className="lp-name">{name}</span>
              <span className="lp-bar">
                <i style={{ width: `${score}%` }} />
              </span>
              <b>{score}%</b>
            </div>
          ))}
          <div className="lp-card-foot">Shortlisted candidates can be emailed in one click.</div>
        </div>
      </section>

      <section className="lp-section" id="lp-how">
        <h2>How it works</h2>
        <div className="lp-steps">
          {steps.map(([title, text], i) => (
            <div className="lp-step" key={title}>
              <span>{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section alt" id="lp-dsa">
        <h2>Data structures at work</h2>
        <div className="lp-dsa">
          {dsa.map(([name, use, cx]) => (
            <div className="lp-dsa-card" key={name}>
              <h3>{name}</h3>
              <p>{use}</p>
              <small>{cx}</small>
            </div>
          ))}
        </div>
      </section>

      <footer className="lp-foot">
        <p>
          Presented by <strong>Mishkat</strong> and <strong>Habiba Haider</strong>
          {' '}- BS Information Technology, University of Sargodha
        </p>
        <button type="button" className="lp-btn" onClick={onSignUp}>
          Create your recruiter account
        </button>
      </footer>
    </div>
  )
}

export default Landing

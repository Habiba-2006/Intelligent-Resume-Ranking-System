
import './About.css'

const features = [
  {
    number: '01',
    title: 'Intelligent Document Analysis',
    description:
      'Extract relevant qualifications from PDF and DOCX resumes and job descriptions using standard or AI-assisted processing.',
  },
  {
    number: '02',
    title: 'Multi-Criteria Evaluation',
    description:
      'Evaluate candidates across skills, experience, education, projects, certifications and additional job requirements.',
  },
  {
    number: '03',
    title: 'Customizable Ranking',
    description:
      'Adjust scoring weights and select the number of top candidates according to recruitment priorities.',
  },
  {
    number: '04',
    title: 'Transparent Results',
    description:
      'Understand candidate scores through qualification breakdowns, matched skills and missing requirements.',
  },
  {
    number: '05',
    title: 'Human Verification',
    description:
      'Identify incomplete experience information and qualifications that require recruiter review.',
  },
  {
    number: '06',
    title: 'Recruitment Records',
    description:
      'Access previous ranking sessions, review candidate records and revisit saved evaluation results.',
  },
]

const algorithms = [
  {
    name: 'Max Heap',
    category: 'Priority-Based Selection',
    description:
      'Selects the highest-scoring candidates efficiently without requiring a separate complete sorting operation for top-K selection.',
    complexity: 'O(log n)',
    operation: 'Extract maximum',
    application: 'Top candidate selection',
    symbol: 'H',
  },
  {
    name: 'Merge Sort',
    category: 'Sorting Algorithm',
    description:
      'Organizes evaluated candidates by their overall match scores to produce the complete ranking.',
    complexity: 'O(n log n)',
    operation: 'Complete sorting',
    application: 'Full candidate ranking',
    symbol: 'M',
  },
  {
    name: 'Hash Table',
    category: 'Hash-Based Lookup',
    description:
      'Supports efficient membership checks when comparing candidate skills and qualifications against job requirements.',
    complexity: 'O(1)',
    operation: 'Average-case lookup',
    application: 'Qualification matching',
    symbol: '#',
  },
  {
    name: 'Trie',
    category: 'Tree-Based Lookup',
    description:
      'Organizes strings using character-based paths to support efficient skill lookup.',
    complexity: 'O(L)',
    operation: 'String lookup',
    application: 'Skill indexing and lookup',
    symbol: 'T',
  },
]

const workflow = [
  {
    title: 'Define Requirements',
    description:
      'Enter job requirements manually or extract them from a job description.',
  },
  {
    title: 'Upload Resumes',
    description:
      'Provide candidate resumes in supported document formats.',
  },
  {
    title: 'Extract Qualifications',
    description:
      'Identify relevant candidate information using standard or AI-assisted extraction.',
  },
  {
    title: 'Evaluate Candidates',
    description:
      'Compare extracted qualifications with the selected job requirements.',
  },
  {
    title: 'Rank and Review',
    description:
      'Generate candidate rankings, examine scores and review flagged information.',
  },
  {
    title: 'Save Results',
    description:
      'Store completed ranking sessions for future reference.',
  },
]

const scoringCategories = [
  {
    name: 'Skills',
    weight: 35,
    color: '#234b78',
  },
  {
    name: 'Experience',
    weight: 25,
    color: '#3974b5',
  },
  {
    name: 'Projects',
    weight: 20,
    color: '#528bc7',
  },
  {
    name: 'Education',
    weight: 10,
    color: '#729fd0',
  },
  {
    name: 'Certifications',
    weight: 5,
    color: '#8eb4db',
  },
  {
    name: 'Additional Requirements',
    weight: 5,
    color: '#a8c7e6',
  },
]

const technologies = [
  {
    name: 'React',
    category: 'Frontend',
    description:
      'Interactive user interface and recruitment dashboards.',
  },
  {
    name: 'TypeScript',
    category: 'Frontend Language',
    description:
      'Typed components and structured application data.',
  },
  {
    name: 'FastAPI',
    category: 'Backend',
    description:
      'Application endpoints and communication between services.',
  },
  {
    name: 'Python',
    category: 'Document Processing',
    description:
      'Document extraction, validation and application logic.',
  },
  {
    name: 'C++',
    category: 'Ranking Engine',
    description:
      'Data structures, weighted scoring and candidate ranking.',
  },
  {
    name: 'PostgreSQL',
    category: 'Database',
    description:
      'Persistent storage of recruitment and evaluation records.',
  },
  {
    name: 'Ollama',
    category: 'Local AI Service',
    description:
      'Local execution of language models for intelligent extraction.',
  },
  {
    name: 'Qwen3 1.7B',
    category: 'AI Model',
    description:
      'The configured language model for AI-assisted document analysis.',
  },
]

const developers = [
  {
    name: 'Mishkat',
    initials: 'M',
    rollNumber: 'BSIT51F25R005',
  },
  {
    name: 'Habiba Haider',
    initials: 'HH',
    rollNumber: 'BSIT51F25R007',
  },
]

function About() {
  return (
    <div className="about-page">

      {/* HERO SECTION */}

      <section className="about-hero">

        <div className="about-hero-content">

          <span className="about-hero-eyebrow">
            ABOUT OUR PLATFORM
          </span>

          <h2>
            Intelligence Meets
            <span> Recruitment.</span>
          </h2>

          <p>
            ResumeRank combines artificial intelligence,
            efficient data structures and transparent
            evaluation techniques to support informed
            recruitment decisions.
          </p>

          <div className="about-hero-tags">
            <span>Intelligent Extraction</span>
            <span>Weighted Ranking</span>
            <span>Human Verification</span>
          </div>

        </div>

        <div
          className="about-hero-decoration"
          aria-hidden="true"
        >
          <div className="about-decoration-ring">
            <div className="about-decoration-center">
              R
            </div>
          </div>
        </div>

      </section>

      {/* PROJECT OVERVIEW */}

      <section className="about-section">

        <div className="about-section-heading">
          <span className="about-eyebrow">
            PROJECT OVERVIEW
          </span>

          <h2>What is ResumeRank?</h2>

          <p>
            An Intelligent Resume Ranking System designed
            to demonstrate the practical application of
            Data Structures and Algorithms in recruitment.
          </p>
        </div>

        <div className="about-overview-grid">

          <article className="about-overview-card">
            <h3>The Problem</h3>

            <p>
              Manually reviewing large numbers of resumes
              can be time-consuming and inconsistent.
              Recruiters must compare multiple
              qualifications while identifying applicants
              who meet specific job requirements.
            </p>
          </article>

          <article className="about-overview-card">
            <h3>Our Solution</h3>

            <p>
              ResumeRank extracts relevant information,
              compares candidate qualifications against
              configurable requirements and produces
              structured rankings with understandable
              scoring breakdowns.
            </p>
          </article>

        </div>

      </section>

      {/* CORE FEATURES */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            PLATFORM CAPABILITIES
          </span>

          <h2>What Makes ResumeRank Different?</h2>

          <p>
            A complete workflow from document analysis
            to candidate evaluation and review.
          </p>

        </div>

        <div className="about-feature-grid">

          {features.map((feature) => (
            <article
              className="about-feature-card"
              key={feature.number}
            >

              <span className="about-feature-number">
                {feature.number}
              </span>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>

            </article>
          ))}

        </div>

      </section>

      {/* DATA STRUCTURES AND ALGORITHMS */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            THE CORE RANKING ENGINE
          </span>

          <h2>Data Structures & Algorithms</h2>

          <p>
            Four fundamental DSA concepts power
            candidate matching, sorting and selection.
          </p>

        </div>

        <div className="about-algorithm-grid">

          {algorithms.map((algorithm) => (
            <article
              className="about-algorithm-card"
              key={algorithm.name}
            >

              <div className="about-algorithm-header">

                <div className="about-algorithm-symbol">
                  {algorithm.symbol}
                </div>

                <div>
                  <h3>{algorithm.name}</h3>
                  <span>{algorithm.category}</span>
                </div>

              </div>

              <p>{algorithm.description}</p>

              <div className="about-complexity">

                <span>Time Complexity</span>

                <strong>{algorithm.complexity}</strong>

                <small>{algorithm.operation}</small>

              </div>

              <div className="about-algorithm-application">

                <span>Application</span>

                <strong>{algorithm.application}</strong>

              </div>

            </article>
          ))}

        </div>

        <p className="about-technical-note">
          Here, n represents the number of elements
          processed by the relevant data structure,
          and L represents the length of a lookup string.
          Hash table lookup complexity is an average-case
          estimate. These complexities describe individual
          operations, not the entire recruitment workflow.
        </p>

      </section>

      {/* SYSTEM WORKFLOW */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            FROM DOCUMENTS TO DECISIONS
          </span>

          <h2>How ResumeRank Works</h2>

          <p>
            Six stages connect document processing,
            evaluation and recruitment records.
          </p>

        </div>

        <div className="about-workflow-grid">

          {workflow.map((step, index) => (
            <article
              className="about-workflow-card"
              key={step.title}
            >

              <span className="about-workflow-number">
                {String(index + 1).padStart(2, '0')}
              </span>

              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>

            </article>
          ))}

        </div>

      </section>

      {/* SCORING METHODOLOGY */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            TRANSPARENT EVALUATION
          </span>

          <h2>Ranking Methodology</h2>

          <p>
            Candidate scores are calculated using
            multiple weighted qualification categories.
          </p>

        </div>

        <div className="about-scoring-grid">

          <article className="about-scoring-card">

            <h3>Default Scoring Weights</h3>

            <p>
              Recruiters can customize these values
              according to job priorities.
            </p>

            <div className="about-stacked-bar">

              {scoringCategories.map((category) => (
                <div
                  key={category.name}
                  style={{
                    width: `${category.weight}%`,
                    backgroundColor: category.color,
                  }}
                  title={
                    `${category.name}: ${category.weight}%`
                  }
                />
              ))}

            </div>

            <div className="about-weight-list">

              {scoringCategories.map((category) => (
                <div
                  className="about-weight-row"
                  key={category.name}
                >

                  <span
                    className="about-weight-dot"
                    style={{
                      backgroundColor: category.color,
                    }}
                  />

                  <span>{category.name}</span>

                  <strong>{category.weight}%</strong>

                </div>
              ))}

            </div>

          </article>

          <article className="about-formula-card">

            <h3>Weighted Evaluation</h3>

            <p>
              The ranking engine combines individual
              qualification scores using their
              applicable scoring weights.
            </p>

            <div className="about-formula">

              <strong>Overall Match Score</strong>

              <div className="about-fraction">

                <span>
                  Sum of (Score × Weight)
                </span>

                <span>
                  Sum of Active Weights
                </span>

              </div>

            </div>

            <p>
              Inactive evaluation categories are excluded,
              and applicable weights are normalized.
            </p>

            <div className="about-formula-note">
              Equal scores share the same dense rank.
              Top-K selection returns up to the requested
              number of candidates.
            </div>

          </article>

        </div>

      </section>

      {/* SYSTEM ARCHITECTURE */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            UNDER THE HOOD
          </span>

          <h2>System Architecture</h2>

          <p>
            A modular architecture separates the user
            interface, application logic, ranking engine,
            AI service and persistent storage.
          </p>

        </div>

        <div className="about-architecture">

          <div className="about-architecture-node">

            <span>PRESENTATION LAYER</span>

            <h3>React + TypeScript</h3>

            <p>Recruitment interface and dashboards</p>

          </div>

          <div
            className="about-architecture-arrow"
            aria-hidden="true"
          >
            ↕
          </div>

          <div className="about-architecture-node about-backend-node">

            <span>APPLICATION LAYER</span>

            <h3>FastAPI + Python</h3>

            <p>
              Document processing, validation and
              service coordination
            </p>

          </div>

          <div
            className="about-architecture-arrow"
            aria-hidden="true"
          >
            ↕
          </div>

          <div className="about-architecture-branches">

            <div className="about-architecture-node">

              <span>AI SERVICE</span>

              <h3>Ollama</h3>

              <p>AI-assisted extraction</p>

            </div>

            <div className="about-architecture-node">

              <span>COMPUTATION</span>

              <h3>C++ DSA Engine</h3>

              <p>Scoring and ranking</p>

            </div>

            <div className="about-architecture-node">

              <span>DATA STORAGE</span>

              <h3>PostgreSQL</h3>

              <p>Recruitment records</p>

            </div>

          </div>

          <p className="about-technical-note">
            The backend coordinates communication with
            the AI service, ranking engine and database
            independently.
          </p>

        </div>

      </section>

      {/* TECHNOLOGY STACK */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            BUILT WITH MODERN TECHNOLOGIES
          </span>

          <h2>Technology Stack</h2>

          <p>
            Specialized technologies work together
            to support the recruitment workflow.
          </p>

        </div>

        <div className="about-tech-grid">

          {technologies.map((technology) => (
            <article
              className="about-tech-card"
              key={technology.name}
            >

              <span>{technology.category}</span>

              <h3>{technology.name}</h3>

              <p>{technology.description}</p>

            </article>
          ))}

        </div>

      </section>

      {/* RESPONSIBLE USE */}

      <section className="about-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            RESPONSIBLE RECRUITMENT
          </span>

          <h2>Human Oversight & Limitations</h2>

          <p>
            Technology supports recruitment decisions.
            It does not replace professional judgment.
          </p>

        </div>

        <div className="about-responsibility-grid">

          <article className="about-responsibility-card">

            <h3>Human Verification</h3>

            <p>
              Extracted qualifications may be incomplete
              or inaccurate. Recruiters should verify
              original documents before making decisions.
            </p>

          </article>

          <article className="about-responsibility-card">

            <h3>AI Reliability</h3>

            <p>
              AI-assisted extraction is optional.
              Standard extraction is available as a
              fallback when AI processing fails.
            </p>

          </article>

          <article className="about-responsibility-card">

            <h3>Document Limitations</h3>

            <p>
              Scanned and image-only documents are not
              currently supported. Complex formatting
              may affect extraction accuracy.
            </p>

          </article>

          <article className="about-responsibility-card">

            <h3>Evaluation Limitations</h3>

            <p>
              Scores represent matches against configured
              requirements, not guaranteed candidate
              suitability. Specialized degrees and
              alternative qualifications may require
              manual interpretation.
            </p>

          </article>

        </div>

        <div className="about-responsibility-note">

          <strong>Decision-Support System</strong>

          <p>
            ResumeRank is an academic recruitment
            prototype. It does not independently verify
            resume claims, guarantee unbiased outcomes
            or make final hiring decisions.
          </p>

        </div>

      </section>

      {/* DEVELOPERS */}

      <section className="about-section about-team-section">

        <div className="about-section-heading">

          <span className="about-eyebrow">
            THE TEAM BEHIND RESUMERANK
          </span>

          <h2>Meet the Developers</h2>

          <p>
            Combining intelligent automation,
            software development and data structures
            in an academic recruitment project.
          </p>

        </div>

        <div className="about-developer-grid">

          {developers.map((developer) => (
            <article
              className="about-developer-card"
              key={developer.rollNumber}
            >

              <div className="about-developer-avatar">
                {developer.initials}
              </div>

              <h3>{developer.name}</h3>

              <span className="about-developer-role">
                Project Developer
              </span>

              <div className="about-developer-divider" />

              <p>BS Information Technology</p>

              <p>University of Sargodha</p>

              <span className="about-developer-roll">
                {developer.rollNumber}
              </span>

            </article>
          ))}

        </div>

      </section>

      {/* FOOTER */}

      <footer className="about-footer">

        <strong>ResumeRank</strong>

        <p>Intelligent Resume Ranking System</p>

        <span>
          Data Structures & Algorithms Project
          {' · '}
          University of Sargodha
          {' · '}
          2026
        </span>

      </footer>

    </div>
  )
}

export default About

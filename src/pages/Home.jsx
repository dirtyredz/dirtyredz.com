import { Link } from 'react-router'
import Steps from '../components/Steps.jsx'
import { workflow } from '../data/workflow.js'
import SelectedProjects from '../components/SelectedProjects.jsx'
import UpdateStory from '../components/UpdateStory.jsx'
import './Home.css'
export default function Home() {
  return (
    <div className="portfolio">
      <div className="opening">
        <div className="hero">
          <div className="bio">
            <h1>
              I lead AI agents <br />
              from plan to <em>release.</em>
            </h1>
            <p>
              I set the scope, make the technical decisions and decide whether the result meets the
              goal.
            </p>
          </div>
          <div className="panel">
            <svg aria-hidden="true" viewBox="0 0 200 200">
              <defs>
                <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
                  <circle cx="5" cy="5" r=".8" fill="#ff9191" />
                </pattern>
                <linearGradient id="plate" x2="1" y2="1">
                  <stop stopColor="#ec242b" />
                  <stop offset="1" stopColor="#650e18" />
                </linearGradient>
                <path id="layer" d="M30 64L100 27L170 64L100 101Z" />
              </defs>
              <path fill="url(#dots)" opacity=".45" d="M0 0h200v200H0z" />
              <g stroke="#fa555c">
                <use href="#layer" y="65" fill="#48101a" />
                <use href="#layer" y="43" fill="#87121c" />
                <path d="M30 64v65m140-65v65m-70-28v65" strokeDasharray="3 3" />
                <use href="#layer" fill="url(#plate)" stroke="#ff9a99" />
              </g>
              <path stroke="white" strokeWidth="6" d="M80 54l40 20m0-20L80 74" />
            </svg>
            <small>Command Deck · Before merge</small>
            <h2>It passed with a stand-in. It failed with the real program.</h2>
            <p>
              The program kept the higher effort setting but dropped the note that an agent had
              requested it. When the job wouldn’t resume, an independent validator failed the build.
            </p>
            <div className="actions">
              <Link className="button" to="/case-studies/stand-in">
                Read the case →
              </Link>
              <Link className="link" to="/how-i-work">
                How I work
              </Link>
            </div>
          </div>
        </div>
        <Steps items={workflow} compact />
      </div>
      <section>
        <div className="row">
          <h2>Two tests of my process</h2>
        </div>
        <div className="pair">
          <article>
            <small>Command Deck · Caught before merge</small>
            <h3>Could a saved job resume?</h3>
            <p>
              The job kept the higher effort setting. The program had dropped the note that the
              agent asked for it, so the routing rules refused the job on resume. After the fix, the
              job resumed and succeeded before the merge.
            </p>
            <Link className="link" to="/case-studies/stand-in">
              See what failed
            </Link>
          </article>
          <article id="update">
            <UpdateStory />
            <Link className="link" to="/how-i-work#evidence">
              How I check outcomes
            </Link>
          </article>
        </div>
      </section>
      <section>
        <div className="row">
          <h2>Selected projects</h2>
          <Link className="link" to="/projects">
            All projects
          </Link>
        </div>
        <SelectedProjects compact />
      </section>
    </div>
  )
}

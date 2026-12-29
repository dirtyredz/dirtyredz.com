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
            <h2>A saved job wouldn’t restart.</h2>
            <p>Command Deck is the private app I built to direct and watch my AI agents.</p>
            <p>
              An independent check passed with a substitute for the part that runs jobs. With the
              real part in place, the app refused to restart the saved job, so the agent
              couldn&apos;t pick up where it left off. After the fix, the job restarted and
              finished. The check passed before the change was merged.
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
          <h2>What my checks missed</h2>
        </div>
        <article id="update">
          <UpdateStory />
          <Link className="link" to="/how-i-work#evidence">
            How I check outcomes
          </Link>
        </article>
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

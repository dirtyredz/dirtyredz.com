import SelectedProjects from '../components/SelectedProjects.jsx'
import { Link } from 'react-router'
import { github } from '../data/site.js'
import { useReveal } from '../hooks/useReveal.js'
import { useGithub } from '../hooks/useGithub.js'
import Card, { CardSkeleton } from '../components/Card.jsx'

export default function Projects() {
  const { loading, projects, usingFallback } = useGithub()
  useReveal([loading, projects.length])

  return (
    <>
      <div className="portfolio">
        <div className="intro">
          <small>Public projects</small>
          <h1>
            Where I draw <em>the line</em>
          </h1>
          <p>
            What can a model decide? What belongs in code? When should a person take over? Here’s
            how I answered those questions in three projects.
          </p>
        </div>
        <SelectedProjects />
        <section>
          <div className="row">
            <h2>Beyond the desktop</h2>
          </div>
          <div className="pair">
            <article>
              <small>Screen checks</small>
              <h3>agent-eye</h3>
              <p>
                I turn an Android phone into a camera so an agent can see a physical screen. The
                snapshots stay on the local network.
              </p>
              <a className="link" href={github + '/agent-eye'}>
                GitHub
              </a>
            </article>
            <article>
              <small>Game mods</small>
              <h3>Moonlight Peaks</h3>
              <p>
                My Transplant mod lets players move planted crops. My modding notes cover how to
                build and release mods for the game.
              </p>
              <Link className="link" to="/mods">
                All mods
              </Link>
            </article>
          </div>
        </section>
        <section className="actions">
          <a className="button" href={github}>
            My code on GitHub ↗
          </a>
          <Link className="link" to="/how-i-work">
            How I work
          </Link>
        </section>
        <section>
          <div className="row">
            <h2>Private case studies</h2>
          </div>
          <div className="pair">
            <article>
              <small>Command Deck</small>
              <h3>The control room I built for steering agents</h3>
              <Link className="link" to="/case-studies/command-deck">
                Read the case study
              </Link>
            </article>
            <article>
              <small>Agentic-Harness</small>
              <h3>How I direct AI agents, and how I check them</h3>
              <Link className="link" to="/case-studies/agentic-harness">
                Read the case study
              </Link>
            </article>
          </div>
        </section>
        <div className="row feed-heading">
          <h2>More projects</h2>
        </div>
      </div>
      <div className="portfolio-feed">
        <div className="grid">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
            : projects.map((p) => <Card key={p.id} item={p} />)}
        </div>
        {!loading && projects.length === 0 && (
          <p className="feed-note">No projects found right now.</p>
        )}
        {usingFallback && (
          <p className="feed-note">Showing a saved list — couldn&#39;t reach GitHub just now.</p>
        )}
      </div>
    </>
  )
}

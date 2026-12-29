import { Link } from 'react-router'
import './CommandDeck.css'
export default function CommandDeck() {
  return (
    <div className="portfolio">
      <div className="intro">
        <small>Case study &nbsp; / &nbsp; Command Deck</small>
        <h1>The control room I built for steering agents</h1>
        <p>
          Once I had several agents working on several projects, the chat window stopped being
          enough. I could not easily see who was working, who was stuck, or who was waiting for me.
        </p>
        <p>
          Command Deck is the private app I built for that. It runs on my Windows PC, has an Android
          companion, and drives agent sessions through the Claude Agent SDK.
        </p>
      </div>
      <CommandDeckDiagram />
      <div className="story">
        <h2>How I steer</h2>
        <p>
          I mostly talk to one supervisor agent, called Skippy. It starts a lead for each project.
          Leads report back and ask it questions, and they keep doing independent work while they
          wait. Sessions I start myself ask me directly.
        </p>
        <p>
          When something needs my decision, it arrives in a mailbox with what is needed and why. I
          can tap a choice, add a note, or both, on the desktop or my phone.
        </p>
        <p>
          I can see the live sessions across projects, who started each one, and whether it is
          working or waiting. I can stop a turn, close a session, or choose the model and effort. An
          agent can say when it expects to report again. If it goes quiet past that time, the
          supervisor is told.
        </p>
        <h2>Choices that shaped it</h2>
        <p>
          Agent work runs in a separate background process. Closing or restarting the dashboard does
          not stop it.
        </p>
        <p>
          A newer message used to replace older decision cards. Agents&apos; own messages were
          settling the supervisor&apos;s cards within seconds: 256 of 338. Now a card stays open
          until it is answered, dismissed, retired or its chat is archived.
        </p>
        <p>
          A lead that was running out of context used to refuse messages. I wanted to be able to
          reach it anyway. It now accepts them and warns both sides to finish up and hand off.
        </p>
        <h2>Two times the work was tested</h2>
        <ul>
          <li>
            <Link className="link" to="/case-studies/stand-in">
              It passed with a stand-in. It failed with the real program.
            </Link>
          </li>
          <li>
            <Link className="link" to="/how-i-work#evidence">
              The checks passed. The real update took 471 seconds.
            </Link>
          </li>
        </ul>
      </div>
      <div className="actions">
        <Link className="button" to="/how-i-work">
          How I work →
        </Link>
        <Link className="link" to="/projects">
          All projects
        </Link>
      </div>
    </div>
  )
}
function CommandDeckDiagram() {
  return (
    <figure className="deck" aria-labelledby="attention" aria-describedby="attention-summary">
      <figcaption id="attention">Where my attention goes</figcaption>
      <p id="attention-summary" className="visually-hidden">
        I send goals through the supervisor and project leads to developers. Leads send reports and
        questions back. The supervisor sends decisions to my mailbox. I can see the status of all
        three teams and answer sessions I start directly.
      </p>
      <div className="hierarchy">
        <div className="station">
          <strong>Me</strong>Desktop · Phone
          <div className="mailbox">Mailbox · Needed / Why / Choices</div>
        </div>
        <div className="signals">
          <span>↓ Goals and briefs</span>
          <span>↑ Only what needs a decision</span>
        </div>
        <strong className="station">Supervisor</strong>
        <div className="signals">
          <span>↓ Goals and briefs</span>
          <span>↑ Reports and questions</span>
        </div>
        <ul>
          {[1, 2, 3].map((number) => (
            <li key={number}>
              <strong>Project lead {number}</strong>
              <span>↓ Briefs</span>Developer agents
            </li>
          ))}
        </ul>
        <div className="monitor">Live sessions · Working, waiting, idle</div>
        <div className="direct">Sessions I start ask me directly</div>
      </div>
    </figure>
  )
}

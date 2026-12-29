import { Link } from 'react-router'
import Steps from '../components/Steps.jsx'
import { workflow } from '../data/workflow.js'
import UpdateStory from '../components/UpdateStory.jsx'
export default function HowIWork() {
  return (
    <div className="portfolio">
      <div className="intro">
        <small>My process</small>
        <h1>
          How I work with <em>AI</em>
        </h1>
        <p>
          I give agents a goal and a way to test it. I keep the decisions about scope, tradeoffs and
          what I’ll accept.
        </p>
      </div>
      <Steps items={workflow} />
      <div className="note">
        <small>A planning mistake</small>
        <h3>Where did the rest of my question go?</h3>
        <p>
          I asked for status at three levels — overall, by project and by feature. The plan had
          narrowed that to looking up one ticket. Tracing the requirements back to my request
          exposed the gap. I now keep my exact words in the plan so reviewers can check each part
          during planning and at sign-off.
        </p>
      </div>
      <div className="note" id="evidence">
        <UpdateStory />
      </div>
      <div className="actions">
        <Link className="button" to="/case-studies/stand-in">
          The failed build →
        </Link>
        <Link className="link" to="/case-studies/agentic-harness">
          Agentic-Harness
        </Link>
        <Link className="link" to="/case-studies/command-deck">
          Command Deck
        </Link>
        <Link className="link" to="/projects#docket">
          How Docket keeps the record
        </Link>
      </div>
    </div>
  )
}

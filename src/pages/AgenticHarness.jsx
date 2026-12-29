import { Link } from 'react-router'
import './AgenticHarness.css'
export default function AgenticHarness() {
  return (
    <div className="portfolio">
      <div className="intro">
        <small>Case study &nbsp; / &nbsp; Agentic-Harness</small>
        <h1>How I direct AI agents, and how I check them</h1>
        <p>
          I use AI agents to build software. The hard part is not getting them to write code. It is
          making sure they build what I asked for, and finding out when they did not.
        </p>
        <p>
          Agentic-Harness is my answer. It is a private set of written rules, agent roles, planning
          templates and hooks around Claude Code.
        </p>
      </div>
      <AgenticHarnessDiagram />
      <div className="story">
        <h2>Who does what</h2>
        <p>
          I set the goal and make the product calls. A supervisor agent watches across projects.
          Each project has one lead agent that talks to the supervisor or to me. The lead does not
          write the code. It writes a short brief and hands it to a developer agent.
        </p>
        <p>
          Every piece of work gets a plan first, sized to the job. Large plans also get a second
          agent whose only job is to argue for less. Each cut or deferred item gets a one-line
          reason.
        </p>
        <h2>How the work is checked</h2>
        <p>
          The developer runs a fast build and the tests for what it touched. When a plan claims an
          outcome, such as something being faster, a separate validator measures it before and
          after. It gets the plan and both versions of the code. It never gets the developer&apos;s
          report.
        </p>
        <p>
          Code reviews start only with a go-ahead. Developer agents commit on their own branch and
          do not push.
        </p>
        <h2>Rules and enforcement are different things</h2>
        <p>
          A written rule can be skipped. So some rules are hooks that block: a developer cannot be
          dispatched without a plan, and a push is refused while a review is pending. Other hooks
          only warn. Some rules are still only words. I keep track of which is which.
        </p>
        <h2>When the system failed</h2>
        <p>
          I asked for three things: the latest on a project, the latest overall, and where a feature
          stood. The feature shipped without them. Each step had been checked only against the step
          before it, which had already narrowed the request. Items were closed after testing on fake
          data.
        </p>
        <p>
          I changed the process. Every plan now starts with my requests in my own words. Dropping or
          narrowing one needs my approval, and an item cannot close until each passes on real data.
          A hook warns when that table is missing. It does not block yet.
        </p>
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
function AgenticHarnessDiagram() {
  return (
    <figure className="harness" aria-labelledby="request-flow" aria-describedby="request-summary">
      <figcaption id="request-flow">From request to accepted work</figcaption>
      <p id="request-summary" className="visually-hidden">
        The validator receives my original goal with the plan. If validation or review fails, work
        returns to the developer agent.
      </p>
      <div className="request-path">1 → 5 · Original requests travel with the plan</div>
      <ol>
        <li>
          <strong>Me</strong>Goal, in my own words
          <span>
            <b>Warns</b> Missing owner requests
          </span>
        </li>
        <li>
          <strong>Project lead</strong>Plan and acceptance checks
          <span>
            <b>Blocks</b> Dispatch without a plan
          </span>
        </li>
        <li>
          <strong>Plan trimmer</strong>Argues for less on large jobs
          <span>
            <b>Written rule</b> Explain each cut
          </span>
        </li>
        <li>
          <strong>Developer agent</strong>Builds on its own branch and runs fast checks
          <span>
            <b>Written rule</b> Commit locally
          </span>
        </li>
        <li>
          <strong>Validator</strong>Measures outcome claims before and after
          <span>
            <b>Written rule</b> Test independently
          </span>
        </li>
        <li>
          <strong>Review and push</strong>Needs a go-ahead
          <span>
            <b>Warns</b> Starting a review
          </span>
          <span>
            <b>Blocks</b> Push during review
          </span>
        </li>
      </ol>
      <div className="fix-path">4 ← 5 or 6 · Failed: fix</div>
    </figure>
  )
}

import { Link } from 'react-router'
import Steps from '../components/Steps.jsx'
const checks = [
  {
    title: 'My goal',
    text: 'An agent can ask for more effort than the default for a job. My goal was to keep that request intact when the job resumed.',
  },
  {
    title: 'What the validator tested',
    text: 'The validator used the real program to save a job, then tried to resume it. The agent had asked for medium effort. The default was low.',
  },
  {
    title: 'Why it failed',
    text: 'When the program accepted the job, it dropped the note that the agent had asked for more effort. On resume, the routing rules saw a higher setting with no request behind it and refused the job.',
  },
  {
    title: 'My rule',
    text: 'Sign-off fails without a pass from the independent validator. The change waited until the real program could resume the job.',
  },
  {
    title: 'What that proves',
    text: 'After the fix, the program accepted the resumed job at medium effort and the job succeeded. The validator tested a build from source. The installed app was outside that test.',
  },
]
export default function StandIn() {
  return (
    <div className="portfolio">
      <div className="intro">
        <small>Case study &nbsp; / &nbsp; Command Deck</small>
        <h1>
          A saved job <em>wouldn’t restart.</em>
        </h1>
        <p>
          An independent check passed with a substitute for the part that runs jobs. With the real
          part in place, the app refused to restart the saved job, so the agent couldn&apos;t pick
          up where it left off. After the fix, the job restarted and finished. The check passed
          before the change was merged.
        </p>
      </div>
      <figure>
        <div className="diagram">
          <div>
            <small>Stand-in</small>
            <b>✓ Passed</b>
            <p>The validator’s check passed with a substitute for the part that runs jobs.</p>
          </div>
          <div className="fail">
            <small>Real program</small>
            <b>× Failed</b>
            <p>
              The saved job kept the higher setting but lost the note that the agent had asked for
              it.
            </p>
          </div>
          <div>
            <small>Real program after fix</small>
            <b>✓ Passed</b>
            <p>The job kept both the setting and the note. It resumed and succeeded.</p>
          </div>
        </div>
        <figcaption>
          What changed when the validator used a job saved by the program itself.
        </figcaption>
      </figure>
      <Steps items={checks} />
      <div className="actions">
        <Link className="button" to="/how-i-work">
          How I work →
        </Link>
        <Link className="link" to="/#update">
          The update I missed
        </Link>
        <Link className="link" to="/case-studies/command-deck">
          Command Deck
        </Link>
      </div>
    </div>
  )
}

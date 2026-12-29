import { Link } from 'react-router'
import { github } from '../data/site.js'
import { featuredProjects } from '../data/featuredProjects.js'

export default function SelectedProjects({ compact = false }) {
  return (
    <div className="cards">
      {featuredProjects.map(({ id, path, title, summary, detail, tag }) => (
        <article key={id} id={id}>
          <svg aria-hidden="true" viewBox="0 0 48 48">
            <path
              d={path}
              stroke="currentColor"
              fill="none"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
          <h3>{title}</h3>
          <p>{summary}</p>
          {compact ? (
            <Link className="link" to={'/projects#' + id}>
              Explore {title}
            </Link>
          ) : (
            <>
              <p>{detail}</p>
              <a className="tag" href={github + '/' + title}>
                {tag} ↗
              </a>
            </>
          )}
        </article>
      ))}
    </div>
  )
}

import { Link, NavLink } from 'react-router'
import { site, github } from '../data/site.js'
import './Nav.css'

export default function Nav() {
  return (
    <header id="top" className="masthead">
      <Link className="brand" to="/">
        <span aria-hidden="true">DR</span>
        {site.name}
      </Link>
      <nav aria-label="Main">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/case-studies/stand-in">Case study</NavLink>
        <NavLink to="/how-i-work">How I work</NavLink>
        <NavLink to="/projects">Projects</NavLink>
      </nav>
      <a className="link" href={github}>
        GitHub
      </a>
    </header>
  )
}

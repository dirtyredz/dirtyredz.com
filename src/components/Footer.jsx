import { Link } from 'react-router'
import { site } from '../data/site.js'
import './Footer.css'
export default function Footer() {
  return (
    <footer>
      {site.name}
      <Link to="/mods">Mods</Link>
      <Link to="/about">About</Link>
      <a href="#top" className="link">
        Back to top
      </a>
    </footer>
  )
}

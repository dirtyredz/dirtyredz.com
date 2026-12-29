import { Routes, Route, useLocation } from 'react-router'
import { useEffect } from 'react'
import Nav from './components/Nav.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Mods from './pages/Mods.jsx'
import Projects from './pages/Projects.jsx'
import About from './pages/About.jsx'
import NotFound from './pages/NotFound.jsx'
import StandIn from './pages/StandIn.jsx'
import AgenticHarness from './pages/AgenticHarness.jsx'
import CommandDeck from './pages/CommandDeck.jsx'
import HowIWork from './pages/HowIWork.jsx'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/case-studies/stand-in" element={<StandIn />} />
          <Route path="/case-studies/agentic-harness" element={<AgenticHarness />} />
          <Route path="/case-studies/command-deck" element={<CommandDeck />} />
          <Route path="/how-i-work" element={<HowIWork />} />
          <Route path="/mods" element={<Mods />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

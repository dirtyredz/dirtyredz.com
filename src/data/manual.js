import { github } from './site.js'

// ============================================================
//  MANUAL ENTRIES
//  Things you want shown on the site that AREN'T in the public
//  GitHub feed — private repos, client work, off-GitHub projects.
//
//  These merge in alongside the auto-pulled repos. If a title here
//  matches a public repo, this entry wins (lets you override a
//  public repo's card too).
//
//  Fields:
//    category : 'mod' | 'project'   (which section it shows in)
//    private  : true                 -> shows a "Private" badge, no repo link
//    title, blurb, year
//    tag      : small label (kicker). For mods this is the language/kind.
//    game     : (mods only) e.g. 'Avorion', 'Skyrim SE'
//    stack    : (projects only) chips, e.g. ['React', 'Node']
//    status   : 'live' | 'wip' | 'archived'  (optional; ignored if private)
//    links    : [{ label, href }]    (omit or leave [] for private repos)
// ============================================================

const project = (title, { blurb, year, stack, publicRepo = false, writeup, caseStudy }) => ({
  id: 'manual-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  category: 'project',
  title,
  tag: 'Project',
  year,
  private: !publicRepo,
  writeup,
  caseStudy,
  blurb,
  stack,
  links: publicRepo ? [{ label: 'GitHub', href: github + '/' + title }] : [],
})

/** @type {import('../lib/github.js').CardItem[]} (`category` required here: splitRepos splits on it) */
export const manualEntries = [
  // VelvetEmberX is the repo behind VEX, so it is not repeated here.
  project('VEX', {
    writeup: {
      problem:
        "Several groups need to run their own applications, events and RSVPs on one platform, without seeing each other's data.",
      choice:
        'One Postgres database with row-level security, so the database itself enforces the wall between groups. The app is built with Next.js and runs as a single Node service. I removed the second hosting path instead of maintaining two.',
      status: 'Pre-production, running as a preview only I can open.',
    },
    blurb: 'A multi-tenant web platform I’m building — Next.js, Postgres, Docker.',
    year: '2026',
    stack: ['Next.js', 'TypeScript', 'Postgres', 'Docker'],
  }),
  project('Agentic-Harness', {
    caseStudy: '/case-studies/agentic-harness',
    blurb:
      'My personal Claude Code setup: hooks, agents, skills and review gates for AI-assisted development.',
    year: '2026',
    stack: ['Node', 'PowerShell', 'Python'],
  }),
  project('Maoin', {
    writeup: {
      problem:
        'My spreadsheet tracked what I owed, but moving a payment to when money was available was manual work.',
      choice:
        "When an agent changes real data for me, it goes through the app's own request handlers, not straight into the database. Changes are a dry run by default, so history and rules are recorded the same way as in the app.",
      status:
        'Built, with a live bank feed. It syncs when I open it, with no background jobs or notifications.',
    },
    blurb:
      'A personal budgeting PWA that models when money is available, replacing a spreadsheet cash-flow workflow.',
    year: '2026',
    stack: ['React', 'TypeScript', 'Cloudflare'],
  }),
  project('Family-HQ', {
    writeup: {
      problem:
        'A wall screen and phones needed to share one set of data and behave like real devices, not browser tabs.',
      choice:
        'I retired the web app and kept native Android apps, written in Kotlin, over one API service on Cloudflare. Removing a whole client meant less to secure and keep in step. The plan shipped compatible code before changing the database, with a backup first.',
      status: 'The native apps are the product. Some retirement clean-up is still open.',
    },
    blurb:
      'A family command-center PWA for a wall touchscreen and phones, with chores, routines and a calendar.',
    year: '2026',
    stack: ['React', 'TypeScript', 'Cloudflare D1'],
  }),
  project('Grotti', {
    writeup: {
      problem:
        'A factory game has to simulate a very large number of moving parts and still give the same result every time.',
      choice:
        "Prove that first, with no graphics. I used a hand-written simulation core in C# with fixed-point math, and set the first phase's exit test as identical results across runs and operating systems.",
      status:
        'That test passed. Mod loading in Lua and the first playable factory pieces are still in progress.',
    },
    blurb:
      'A top-down 2D factory game in the Factorio tradition, set in Norse myth, with a C# simulation core.',
    year: '2026',
    stack: ['C#', 'Lua'],
  }),
  project('Resumes', {
    writeup: {
      problem: 'A résumé changes over time, and copies drift apart.',
      choice:
        'One structured source file holds the content, and the documents are built from it. The generated files are never edited by hand, so a change happens in one place.',
      status:
        'The repository keeps versioned résumé source and builds documents from it. Older versions stay available as a record of how the content changed.',
    },
    blurb: 'A versioned archive of résumé drafts and job-search tooling.',
    year: '2026',
    stack: ['Markdown', 'JavaScript'],
  }),
  project('Mia-Sync', {
    writeup: {
      problem: 'Data I needed sat in a web portal with no public API.',
      choice:
        'After checking that the login was a plain form, I skipped browser automation and made direct requests from a small scheduled Cloudflare Worker. It is cheaper and simpler, but the portal can change at any time, so failures have to be visible. It stores the data and serves it to another app of mine.',
      status: 'Deployed and running on a schedule.',
    },
    blurb:
      'A headless service that syncs grades, attendance and assignments from a K-12 school parent portal.',
    year: '2026',
    stack: ['TypeScript', 'Node'],
  }),
  project('MoonlightTogether', {
    publicRepo: true,
    writeup: {
      problem:
        'Moonlight Peaks has no multiplayer, and adding shared saves to a finished game is a very large job.',
      choice:
        'Start with friends appearing as live "ghosts" while each person plays their own world. The game already ships Steam\'s library, which can carry the connection. Each later phase has to be useful on its own.',
      status: 'Planning and feasibility. Nothing is built yet.',
    },
    blurb:
      'A planned multiplayer mod for Moonlight Peaks that shows friends as live ghost players over Steam.',
    year: '2026',
    stack: ['C#', 'Steam'],
  }),
  project('DigitalRedz-Command-Center', {
    writeup: {
      problem:
        'Building a Sims 4 script mod meant repeating the same compile and copy steps by hand.',
      choice:
        'Keep the mod code in Python, which the game runs, and use Node scripts for the chores around it: compiling, decompiling game code to read it, zipping and copying files into the game.',
      status: 'An older modding workspace from my Sims 4 days. I am not actively developing it.',
    },
    blurb:
      'A Sims 4 mod toolchain in Python with Node scripts to build and copy mod files into the game.',
    year: '2019–2023',
    stack: ['Python', 'Node'],
  }),
  project('Orange_Notification_Killer', {
    publicRepo: true,
    writeup: {
      problem: 'A popular Sims 4 mod showed a large error pop-up, with no setting to turn it off.',
      choice:
        "A small desktop app that unpacks the player's own copy of the mod, disables that one notification and repacks it. The installer was not code-signed, so I published all the source for people to inspect.",
      status: 'An old tool, built for the game and mod versions of its time.',
    },
    blurb:
      "A small tool that silences a popular Sims 4 mod's error pop-ups for players who don't want them.",
    year: '2018–2019',
    stack: ['Python', 'JavaScript'],
  }),
  project('paypal-bot', {
    writeup: {
      problem: 'A site needed to create and then complete PayPal payments and subscriptions.',
      choice:
        'One AWS Lambda function with a single entry point. It reads the request type and routes to one of four steps: create a payment, execute it, create a subscription or execute it. That kept the server side small, with nothing to keep running.',
      status: 'Old Node code from 2018. I am not claiming it is in service today.',
    },
    blurb: 'An AWS Lambda function that creates and runs PayPal payments and subscriptions.',
    year: '2018',
    stack: ['Node', 'AWS Lambda', 'PayPal'],
  }),
]

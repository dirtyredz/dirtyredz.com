export const featuredProjects = [
  {
    id: 'golem',
    path: 'M6 13L24 4l18 9-18 9zM6 23l18 9 18-9M6 33l18 9 18-9',
    title: 'golem',
    summary: 'I let a model set goals in a game. Code handles movement and combat.',
    detail: 'The agent has no web or wiki access. It has to learn by playing.',
    tag: 'Planner and reflexes',
  },
  {
    id: 'docket',
    path: 'M9 5h24v26H9zM16 13h10M16 20h8M18 35v5h12l7 5v-5h5V18h-5',
    title: 'Docket',
    summary:
      'I keep agreed requirements in the main text. Notes are for discussion, even when they sound like instructions.',
    detail:
      'An agent has to raise a suggestion with me before adding what we agree to the main text.',
    tag: 'Tests for notes',
  },
  {
    id: 'computer-use',
    path: 'M12 5l27 20-13 2 8 13-7 4-7-14-8 9z',
    title: 'computer-use',
    summary:
      'I can stop an agent while it controls the desktop by moving my mouse or pressing Stop.',
    detail: 'My tests check that cancelling an action releases the keys the agent was holding.',
    tag: 'Key release tests',
  },
]

export type LifeCircleKey =
  | 'work'
  | 'partner_kids'
  | 'parents_siblings'
  | 'food_weight'
  | 'solitude';

export interface CircleLoop {
  name: string;
  coreDriver: string;
  steps: string[];
  subtleTrap: string;
}

export interface CircleQuestion {
  id: string;
  prompt: string;
  options: Array<{
    label: string;
    theme: 'curiosity' | 'fear_comparison' | 'validation' | 'guilt_shame' | 'escape_control';
  }>;
}

export interface LifeCircleDefinition {
  key: LifeCircleKey;
  label: string;
  tagline: string;
  centralQuestion: string;
  contrastTitle: string;
  groundedPole: { title: string; bullets: string[] };
  fearPole: { title: string; bullets: string[] };
  loops: CircleLoop[];
  questions: CircleQuestion[];
  careNote?: string;
}

export const LIFE_CIRCLES: LifeCircleDefinition[] = [
  {
    key: 'work',
    label: 'Work & Career',
    tagline: 'Recognizing when ambition comes from curiosity vs. insecurity.',
    centralQuestion:
      'If you removed your job title, compensation, company prestige, promotions, and comparison with peers, what would you actually want to spend your intellectual energy doing?',
    contrastTitle: 'Pursuing growth vs. escaping fear',
    groundedPole: {
      title: 'Driven by curiosity',
      bullets: [
        'Explores complex systems and new ideas because the problem itself is fascinating.',
        'Learns deeply without needing constant comparison to feel valid.',
        'Enjoys building and contributing even when recognition is delayed.',
      ],
    },
    fearPole: {
      title: 'Driven by fear or comparison',
      bullets: [
        'Studies constantly out of fear of becoming irrelevant or falling behind.',
        'Evaluates self-worth through peer comparison and manager visibility.',
        'Feels temporary relief after a milestone, immediately followed by the next doubt.',
      ],
    },
    loops: [
      {
        name: 'The Competence Loop',
        coreDriver: 'Fear of inadequacy',
        steps: [
          'New technical challenge',
          '"Am I good enough to solve this?"',
          'Compare with stronger peers',
          'Overwork / study harder',
          'Temporary confidence → next challenge resets doubt',
        ],
        subtleTrap: 'Produces strong output, but never settles the underlying doubt.',
      },
      {
        name: 'The Recognition Loop',
        coreDriver: 'Fear of being undervalued',
        steps: [
          'Deliver meaningful work',
          'Watch manager & peer reactions closely',
          'Wonder if contribution is visible enough',
          'Chase bigger scope for external validation',
          'Repeat',
        ],
        subtleTrap: 'Ties daily peace of mind to visibility you cannot fully control.',
      },
      {
        name: 'The Falling-Behind Loop',
        coreDriver: 'Fear of obsolescence',
        steps: [
          'See a rapid industry or AI breakthrough',
          '"Am I learning fast enough?"',
          'Urgent exploration / restless switching',
          'Brief feeling of catching up',
          'Next breakthrough restarts anxiety',
        ],
        subtleTrap: 'Turns genuine intellectual curiosity into chronic urgency.',
      },
      {
        name: 'The Perfectionism Loop',
        coreDriver: 'Fear of making mistakes',
        steps: [
          'Receive high-stakes assignment',
          'Over-investigate every failure mode',
          'Delay decisions until pressure peaks',
          'Deliver under stress',
          'Criticize what could have been better',
        ],
        subtleTrap: 'Raises engineering rigor at the cost of exhaustion and self-criticism.',
      },
    ],
    questions: [
      {
        id: 'w1',
        prompt: 'When you think about your career, what occupies your mind most?',
        options: [
          { label: 'Am I technically good enough?', theme: 'fear_comparison' },
          { label: 'Am I progressing fast enough?', theme: 'fear_comparison' },
          { label: 'Am I being recognized and valued?', theme: 'validation' },
          { label: 'Am I missing better opportunities?', theme: 'fear_comparison' },
          { label: 'Am I secure in my current position?', theme: 'escape_control' },
          { label: 'I genuinely enjoy the work and exploration.', theme: 'curiosity' },
        ],
      },
      {
        id: 'w2',
        prompt: 'When you finish a productive day, what do you usually feel?',
        options: [
          { label: 'Satisfied and content', theme: 'curiosity' },
          { label: 'I could have done more', theme: 'guilt_shame' },
          { label: 'Relieved that nothing went wrong', theme: 'escape_control' },
          { label: 'Worried about tomorrow', theme: 'fear_comparison' },
          { label: 'Already thinking about the next milestone', theme: 'validation' },
        ],
      },
      {
        id: 'w3',
        prompt: 'When you see someone more successful or technically impressive, what happens internally?',
        options: [
          { label: 'I feel inspired', theme: 'curiosity' },
          { label: 'I compare myself and feel behind', theme: 'fear_comparison' },
          { label: 'I question my own abilities', theme: 'guilt_shame' },
          { label: 'I become motivated to prove myself', theme: 'validation' },
          { label: "I don't think much about it", theme: 'curiosity' },
        ],
      },
      {
        id: 'w4',
        prompt: 'If you had financial and career security for the next 10 years, what would change?',
        options: [
          { label: "I'd still pursue exactly the same things", theme: 'curiosity' },
          { label: "I'd explore more intellectually interesting problems", theme: 'curiosity' },
          { label: "I'd work less and spend more time with family", theme: 'guilt_shame' },
          { label: "I'd build my own products or ideas", theme: 'curiosity' },
          { label: "I'm not sure who I'd be without career ambition", theme: 'validation' },
        ],
      },
      {
        id: 'w5',
        prompt: 'What is the most repetitive thought you experience about work?',
        options: [
          { label: "I'm not doing enough", theme: 'guilt_shame' },
          { label: "I'm not as good as I should be", theme: 'fear_comparison' },
          { label: "People don't recognize my contribution", theme: 'validation' },
          { label: 'I might miss the next big opportunity', theme: 'fear_comparison' },
          { label: 'I need to keep proving myself', theme: 'validation' },
          { label: "I don't know why, but I feel restless", theme: 'escape_control' },
        ],
      },
    ],
  },
  {
    key: 'partner_kids',
    label: 'Partner & Kids',
    tagline: 'Noticing presence vs. mental spillover, control, and unspoken expectations.',
    centralQuestion:
      'When you are physically in the room with your partner and children, how much of you is actually present — and what mental weight is pulling you away?',
    contrastTitle: 'Present connection vs. reactive autopilot',
    groundedPole: {
      title: 'Grounded presence',
      bullets: [
        'Listens without immediately trying to optimize, fix, or defend.',
        'Notices irritability early and repairs calmly instead of shutting down.',
        'Separates work pressure from emotional availability at home.',
      ],
    },
    fearPole: {
      title: 'Preoccupied or reactive',
      bullets: [
        'Physically present while mentally replaying work or checking phone.',
        'Feels unseen or unappreciated, then withdraws or gets short-tempered.',
        'Tries to control schedules or outcomes to quiet internal stress.',
      ],
    },
    loops: [
      {
        name: 'The Spillover Presence Loop',
        coreDriver: 'Unprocessed work & mental load',
        steps: [
          'End a demanding day mentally depleted',
          'Be physically home while mind stays on tasks',
          'Snap or disengage during ordinary family noise',
          'Feel heavy guilt afterward',
          'Promise to do better without resting or resetting',
        ],
        subtleTrap: 'Guilt drains more energy instead of creating a real transition ritual.',
      },
      {
        name: 'The Fixer vs. Listener Loop',
        coreDriver: 'Discomfort with others’ distress',
        steps: [
          'Partner or child shares frustration or upset',
          'Feel urgent pressure to solve or correct it',
          'Offer logical advice too quickly',
          'Other person feels unheard and pushes back',
          'Feel unappreciated and withdraw',
        ],
        subtleTrap: 'Problem-solving habits that excel at work can create distance at home.',
      },
      {
        name: 'The Unspoken Scoreboard Loop',
        coreDriver: 'Fear of being taken for granted',
        steps: [
          'Carry responsibilities silently without asking for help',
          'Expect partner to notice the effort',
          'Feel resentful when it goes unacknowledged',
          'Respond with quiet distance or sarcasm',
          'Tension grows without naming the actual need',
        ],
        subtleTrap: 'Silently keeping score replaces clear, honest communication of needs.',
      },
    ],
    questions: [
      {
        id: 'pk1',
        prompt: 'During evenings or weekends at home, what pulls your attention away most?',
        options: [
          { label: 'Unfinished work or career thoughts', theme: 'fear_comparison' },
          { label: 'Phone, news, or passive scrolling to decompress', theme: 'escape_control' },
          { label: 'Worrying about finances or future planning', theme: 'escape_control' },
          { label: 'Feeling drained and wanting quiet space', theme: 'guilt_shame' },
          { label: 'I am mostly able to stay present', theme: 'curiosity' },
        ],
      },
      {
        id: 'pk2',
        prompt: 'When disagreement or tension arises with your partner, what is your first automatic move?',
        options: [
          { label: 'Defend my logic or explain why I am right', theme: 'escape_control' },
          { label: 'Go quiet, withdraw, or shut down', theme: 'escape_control' },
          { label: 'Give in quickly just to keep the peace', theme: 'validation' },
          { label: 'Feel guilty and replay what I did wrong', theme: 'guilt_shame' },
          { label: 'Pause and ask what they are actually experiencing', theme: 'curiosity' },
        ],
      },
      {
        id: 'pk3',
        prompt: 'When you lose patience with your kids or partner, what usually follows?',
        options: [
          { label: 'Harsh self-criticism ("I should be better than this")', theme: 'guilt_shame' },
          { label: 'Justifying why I was provoked', theme: 'escape_control' },
          { label: 'Moving on quickly without repairing', theme: 'escape_control' },
          { label: 'Acknowledging it simply and repairing the connection', theme: 'curiosity' },
        ],
      },
      {
        id: 'pk4',
        prompt: 'What unspoken need do you find hardest to express at home?',
        options: [
          { label: 'Needing uninterrupted quiet time without guilt', theme: 'guilt_shame' },
          { label: 'Wanting my effort to be noticed and appreciated', theme: 'validation' },
          { label: 'Admitting when I feel overwhelmed or uncertain', theme: 'fear_comparison' },
          { label: 'Setting a clear boundary without feeling selfish', theme: 'validation' },
          { label: 'I usually express my needs openly', theme: 'curiosity' },
        ],
      },
      {
        id: 'pk5',
        prompt: 'What do you most want your family to feel around you?',
        options: [
          { label: 'Calm, safe, and genuinely listened to', theme: 'curiosity' },
          { label: 'Proud of what I provide and achieve', theme: 'validation' },
          { label: 'Protected from stress and uncertainty', theme: 'escape_control' },
          { label: 'Free to be honest without walking on eggshells', theme: 'curiosity' },
        ],
      },
    ],
  },
  {
    key: 'parents_siblings',
    label: 'Parents & Siblings',
    tagline: 'Distinguishing genuine care from inherited guilt, roles, and conditional approval.',
    centralQuestion:
      'Which expectations from your parents or siblings do you honor out of genuine love, and which ones do you carry out of guilt or fear of disappointing them?',
    contrastTitle: 'Adult care vs. inherited family autopilot',
    groundedPole: {
      title: 'Conscious adult relationship',
      bullets: [
        'Loves and supports family without losing personal boundaries.',
        'Understands parents’ own limitations without resentment or self-erasure.',
        'Responds as an adult rather than slipping back into an old childhood role.',
      ],
    },
    fearPole: {
      title: 'Driven by duty, guilt, or old roles',
      bullets: [
        'Says yes out of guilt, then quietly feels resentful or drained.',
        'Still seeks unspoken approval or feels like a teenager after a brief call.',
        'Compares life paths or responsibilities with siblings.',
      ],
    },
    loops: [
      {
        name: 'The Duty & Guilt Loop',
        coreDriver: 'Fear of being a "bad" son/daughter/sibling',
        steps: [
          'Family expectation or unspoken disappointment arises',
          'Immediate wave of guilt or obligation',
          'Over-accommodate or suppress own boundaries',
          'Quiet resentment builds underneath',
          'Guilt about feeling resentful → repeat',
        ],
        subtleTrap: 'Confuses sacrificing your honesty with loving your family.',
      },
      {
        name: 'The Old Family Role Loop',
        coreDriver: 'Learned childhood survival role',
        steps: [
          'Call or visit with parents/siblings',
          'Familiar dynamic or tone appears',
          'Automatically step into old role (fixer, achiever, peacemaker, silent one)',
          'Feel strangely small, tense, or exhausted afterward',
          'Wonder why it still affects you so strongly',
        ],
        subtleTrap: 'Old family scripts can trigger in seconds even decades into adulthood.',
      },
      {
        name: 'The Sibling Comparison / Responsibility Loop',
        coreDriver: 'Unspoken fairness & approval tracking',
        steps: [
          'Notice unequal expectations or recognition between siblings',
          'Old feeling of "I have to carry more" or "I am compared"',
          'Either over-function to prove reliability or pull away coldly',
          'Distance grows without honest conversation',
        ],
        subtleTrap: 'Carrying unspoken fairness ledgers keeps adult siblings stuck in old rivalries.',
      },
    ],
    questions: [
      {
        id: 'fam1',
        prompt: 'After a long conversation or visit with your parents or sibling, how do you most often feel?',
        options: [
          { label: 'Warm and grounded', theme: 'curiosity' },
          { label: 'Subtly drained or tense without knowing why', theme: 'escape_control' },
          { label: 'Guilty that I am not doing enough for them', theme: 'guilt_shame' },
          { label: 'Defensive or misunderstood', theme: 'fear_comparison' },
          { label: 'Like I slipped back into a younger version of myself', theme: 'validation' },
        ],
      },
      {
        id: 'fam2',
        prompt: 'Which role did you most often play growing up in your family?',
        options: [
          { label: 'The responsible achiever who had to get things right', theme: 'validation' },
          { label: 'The peacemaker who absorbed tension', theme: 'guilt_shame' },
          { label: 'The quiet/independent one who hid needs', theme: 'escape_control' },
          { label: 'The fixer responsible for everyone’s feelings', theme: 'guilt_shame' },
          { label: 'I felt free to just be myself', theme: 'curiosity' },
        ],
      },
      {
        id: 'fam3',
        prompt: 'When your parents or sibling disagree with a choice you make, what happens internally?',
        options: [
          { label: 'I second-guess myself heavily', theme: 'fear_comparison' },
          { label: 'I feel guilty even when I know my choice is right', theme: 'guilt_shame' },
          { label: 'I get irritated and shut down the topic', theme: 'escape_control' },
          { label: 'I over-explain to win their approval', theme: 'validation' },
          { label: 'I hear their view calmly and still trust my decision', theme: 'curiosity' },
        ],
      },
      {
        id: 'fam4',
        prompt: 'How do you handle boundaries with family?',
        options: [
          { label: 'I rarely set them because it feels selfish', theme: 'guilt_shame' },
          { label: 'I hold things in until I snap or pull away', theme: 'escape_control' },
          { label: 'I avoid hard topics to keep everything smooth', theme: 'validation' },
          { label: 'I can be kind and clear at the same time', theme: 'curiosity' },
        ],
      },
      {
        id: 'fam5',
        prompt: 'What belief from your upbringing still echoes loudest today?',
        options: [
          { label: 'Love and respect must be earned through achievement', theme: 'validation' },
          { label: 'Other people’s comfort comes before my own needs', theme: 'guilt_shame' },
          { label: 'Mistakes or weakness are unacceptable', theme: 'fear_comparison' },
          { label: 'Emotions should be kept private and controlled', theme: 'escape_control' },
          { label: 'None of these feel dominant right now', theme: 'curiosity' },
        ],
      },
    ],
  },
  {
    key: 'food_weight',
    label: 'Food, Body & Weight',
    tagline: 'Understanding the stress-soothing, restriction-rebound, and shame loops with curiosity.',
    centralQuestion:
      'When the urge to eat appears outside physical hunger, what is your nervous system actually asking for — rest, comfort, a pause button, or relief from pressure?',
    contrastTitle: 'Nourishment & awareness vs. restriction & shame',
    groundedPole: {
      title: 'Curious & sustainable care',
      bullets: [
        'Distinguishes physical hunger from emotional fatigue, stress, or boredom.',
        'Notices an overeating episode as information rather than a moral failure.',
        'Builds steady, humane habits instead of extreme restriction cycles.',
      ],
    },
    fearPole: {
      title: 'Driven by urgency, rules, or shame',
      bullets: [
        'Uses food as the fastest off-switch after high-pressure days.',
        'Swings between strict rules ("restart Monday") and rebound eating.',
        'Turns eating choices into self-punishment ("something is wrong with me").',
      ],
    },
    loops: [
      {
        name: 'The Stress-Soothing Loop',
        coreDriver: 'Nervous system overload / exhaustion',
        steps: [
          'Long day of pressure, mental fatigue, or unspoken stress',
          'Strong urge for fast comfort / high-reward food',
          'Brief dopamine relief and numbing',
          'Physical heaviness + frustration afterward',
          'Next stressful day repeats the exact same off-switch',
        ],
        subtleTrap: 'Treating it as a "willpower failure" misses that food is acting as stress regulation.',
      },
      {
        name: 'The Restriction–Rebound Cycle',
        coreDriver: 'All-or-nothing rules & deprivation',
        steps: [
          'Frustration with weight → adopt strict diet rules',
          'Physical and mental deprivation builds up',
          'One slip triggers the "what-the-hell effect" ("already ruined today")',
          'Rebound overeating',
          'Shame → stricter rules tomorrow → repeat',
        ],
        subtleTrap: 'Rigid restriction directly fuels the biological and psychological rebound.',
      },
      {
        name: 'The Shame-to-Eating Loop',
        coreDriver: 'Self-judgment & body shame',
        steps: [
          'Step on scale or catch harsh self-critical thought',
          'Heavy shame ("I can never stick to this / what is wrong with me?")',
          'Emotional pain spikes',
          'Reach for food to soothe the pain of shame itself',
          'Shame deepens',
        ],
        subtleTrap: 'Shame never sustains weight loss — it creates the very distress that triggers soothing.',
      },
    ],
    questions: [
      {
        id: 'fw1',
        prompt: 'When do you notice eating beyond physical hunger most often?',
        options: [
          { label: 'Late evening after everyone settles down (decompression)', theme: 'escape_control' },
          { label: 'During work stress, tough problems, or afternoon fatigue', theme: 'escape_control' },
          { label: 'When feeling bored, restless, or unstimulated', theme: 'escape_control' },
          { label: 'After skipping meals or trying to eat too strictly earlier', theme: 'fear_comparison' },
          { label: 'When feeling lonely, criticized, or discouraged', theme: 'guilt_shame' },
        ],
      },
      {
        id: 'fw2',
        prompt: 'Right after eating more than you intended, what is the loudest internal voice?',
        options: [
          { label: 'Harsh self-blame ("I have no discipline / I ruined it")', theme: 'guilt_shame' },
          { label: '"Already blew it today, might as well restart Monday"', theme: 'escape_control' },
          { label: 'Urgency to compensate with strict rules tomorrow', theme: 'fear_comparison' },
          { label: 'Numbness — trying not to think about it at all', theme: 'escape_control' },
          { label: 'Curiosity about what triggered it without judging myself', theme: 'curiosity' },
        ],
      },
      {
        id: 'fw3',
        prompt: 'What happens inside when weight loss stalls or the scale goes up?',
        options: [
          { label: 'Discouragement that makes me want to give up', theme: 'guilt_shame' },
          { label: 'Tightening rules harder until I burn out', theme: 'fear_comparison' },
          { label: 'Avoiding the scale and tuning out my body', theme: 'escape_control' },
          { label: 'Comparing my body or discipline with others', theme: 'validation' },
          { label: 'Checking sleep, stress, and routines calmly', theme: 'curiosity' },
        ],
      },
      {
        id: 'fw4',
        prompt: 'If food could not be your evening off-switch tonight, what would you actually need?',
        options: [
          { label: 'Genuine rest or earlier sleep', theme: 'curiosity' },
          { label: 'A quiet transition ritual between work and home', theme: 'curiosity' },
          { label: 'Relief from carrying pressure silently', theme: 'guilt_shame' },
          { label: 'Something enjoyable that is just for me', theme: 'escape_control' },
          { label: "I'm not sure — food is the main way I unwind", theme: 'escape_control' },
        ],
      },
      {
        id: 'fw5',
        prompt: 'Which belief feels closest to your current relationship with food and weight?',
        options: [
          { label: 'I know what to do, I just lack willpower', theme: 'guilt_shame' },
          { label: 'If I am not strict with myself, I will lose control', theme: 'fear_comparison' },
          { label: 'Food is my quickest comfort when life feels heavy', theme: 'escape_control' },
          { label: 'I will only feel good about myself once I hit a target weight', theme: 'validation' },
          { label: 'I am learning to listen to both hunger and emotions', theme: 'curiosity' },
        ],
      },
    ],
    careNote:
      'Self-reflection helps uncover emotional triggers and restriction-shame loops, but it is not medical or clinical treatment. If eating feels compulsive or deeply distressing, working with a registered dietitian or eating-disorder-informed therapist can provide grounded, compassionate support.',
  },
  {
    key: 'solitude',
    label: 'Self & Solitude',
    tagline: 'Seeing how freely you relate to stillness, boredom, and your own company.',
    centralQuestion:
      'If you removed your job title, achievements, possessions, entertainment, and phone for a day, how comfortable would you be spending time with the person who remains?',
    contrastTitle: 'Inner freedom vs. stimulation dependency',
    groundedPole: {
      title: 'Comfortable in your own company',
      bullets: [
        'Enjoys coffee, entertainment, and pleasures without needing them to regulate every mood.',
        'Can sit with boredom or uncertainty without reaching for a phone in 10 seconds.',
        'Observes thoughts as passing events rather than commands.',
      ],
    },
    fearPole: {
      title: 'Restless & externally pulled',
      bullets: [
        'Reaches for scrolling, podcasts, or work the moment silence appears.',
        'Feels uneasy or "wasting time" when not producing something.',
        'Confuses constant stimulation with genuine rest.',
      ],
    },
    loops: [
      {
        name: 'The Restlessness-to-Phone Loop',
        coreDriver: 'Intolerance of boredom or quiet discomfort',
        steps: [
          'Brief gap of silence or waiting',
          'Subtle restlessness or anxious static arises',
          'Automatic reach for phone / news / Slack',
          '30 minutes vanish with lower energy',
          'Underlying restlessness remains untouched',
        ],
        subtleTrap: 'Stimulation masks fatigue and emotion without actually resting the mind.',
      },
      {
        name: 'The Worth-Through-Output Loop',
        coreDriver: 'Conditional self-acceptance',
        steps: [
          'Unstructured free time appears',
          'Inner voice: "You should be learning or building something"',
          'Cannot relax without guilt',
          'Fill every hour with tasks or optimization',
          'Chronic low-grade exhaustion',
        ],
        subtleTrap: 'Turns even rest and self-improvement into another performance metric.',
      },
    ],
    questions: [
      {
        id: 'sol1',
        prompt: 'When you have 20 completely unstructured minutes alone, what happens first?',
        options: [
          { label: 'I immediately reach for my phone or a screen', theme: 'escape_control' },
          { label: 'I start planning or optimizing my next task', theme: 'fear_comparison' },
          { label: 'I feel a subtle restlessness I want to escape', theme: 'escape_control' },
          { label: 'I feel guilty for not being productive', theme: 'guilt_shame' },
          { label: 'I can sit quietly and enjoy the stillness', theme: 'curiosity' },
        ],
      },
      {
        id: 'sol2',
        prompt: 'How do you relate to everyday pleasures (coffee, shows, shopping, good food)?',
        options: [
          { label: 'I enjoy them freely without depending on them to feel okay', theme: 'curiosity' },
          { label: 'I often use them to shift my mood after stress', theme: 'escape_control' },
          { label: 'I enjoy them briefly, then feel guilty afterward', theme: 'guilt_shame' },
          { label: 'I rarely pause long enough to actually savor them', theme: 'fear_comparison' },
        ],
      },
      {
        id: 'sol3',
        prompt: 'What is hardest for you to sit with without escaping?',
        options: [
          { label: 'Uncertainty about the future', theme: 'fear_comparison' },
          { label: 'Plain boredom or emptiness', theme: 'escape_control' },
          { label: 'Feeling unappreciated or misunderstood', theme: 'validation' },
          { label: 'Self-criticism after a mistake', theme: 'guilt_shame' },
        ],
      },
    ],
  },
];

export function summarizeCircleAnswers(
  circle: LifeCircleDefinition,
  answers: Record<string, number>
): {
  dominantTheme: string;
  reflection: string;
  suggestedExperiment: string;
} {
  const counts: Record<string, number> = {
    curiosity: 0,
    fear_comparison: 0,
    validation: 0,
    guilt_shame: 0,
    escape_control: 0,
  };

  for (const q of circle.questions) {
    const idx = answers[q.id];
    if (idx !== undefined && q.options[idx]) {
      counts[q.options[idx].theme] = (counts[q.options[idx].theme] || 0) + 1;
    }
  }

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = sorted[0]?.[0] || 'curiosity';

  const map: Record<string, { title: string; reflection: string; exp: string }> = {
    curiosity: {
      title: 'Grounded curiosity & awareness',
      reflection: `Your answers in ${circle.label} point toward meaningful pockets of curiosity and self-awareness. Keep noticing the specific moments when stress or fatigue pulls you off that center.`,
      exp: `Notice one moment this week in ${circle.label} where you chose your response deliberately instead of running on autopilot.`,
    },
    fear_comparison: {
      title: 'Fear of falling behind or inadequacy',
      reflection: `Several answers in ${circle.label} point toward urgency, comparison, or fear of not measuring up. One hypothesis to explore: is your effort here being fueled by curiosity, or by trying to outrun doubt?`,
      exp: `For 7 days, catch the exact moment comparison or "not enough" appears in ${circle.label}, and label it quietly: "The comparison story is running again."`,
    },
    validation: {
      title: 'External validation & approval tracking',
      reflection: `Your answers suggest that feeling recognized, approved of, or appreciated carries significant emotional weight in ${circle.label}. Notice when your peace depends on someone else's reaction.`,
      exp: `Before seeking reassurance or over-explaining in ${circle.label}, pause for 10 seconds and ask: "What do I genuinely think about my own effort here?"`,
    },
    guilt_shame: {
      title: 'Guilt, obligation & harsh self-criticism',
      reflection: `A recurring thread in ${circle.label} is turning imperfect moments into guilt, obligation, or self-criticism. Remember the distinction: constructive guilt invites one small repair; shame attacks your worth and fuels the loop.`,
      exp: `Next time self-criticism hits in ${circle.label}, pause and write one sentence separating the action ("I did X") from your identity ("I am flawed"), then pick one kind or practical next step.`,
    },
    escape_control: {
      title: 'Escape, numbing, or over-control under stress',
      reflection: `Your answers point toward reaching for quick relief, withdrawal, or tighter control when pressure rises in ${circle.label}. Rather than fighting the habit with willpower, get curious about what discomfort it is trying to soothe.`,
      exp: `When the automatic urge hits in ${circle.label}, pause for 2 minutes before acting and log: What happened right before? What emotion or fatigue is underneath?`,
    },
  };

  const chosen = map[top] || map.curiosity;
  return {
    dominantTheme: chosen.title,
    reflection: chosen.reflection,
    suggestedExperiment: chosen.exp,
  };
}

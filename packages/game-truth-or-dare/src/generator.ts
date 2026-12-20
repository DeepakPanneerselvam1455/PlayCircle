import type { RandomSource } from '@playcircle/core';
import type { TodDifficulty, TodGroup, TodPrompt, TodPromptType } from './types.js';

const MAX_PROMPT_LENGTH = 260;

const UNSAFE_PATTERNS: readonly RegExp[] = [
  /\b(password|passcode|pin code|otp|bank|credit card|ssn|secret key)\b/i,
  /\b(unlock your phone|hand over your phone|show your dms|read your texts aloud|browser history)\b/i,
  /\b(text your ex|call your ex|dm a stranger|message your boss|post .* on (instagram|facebook|x|twitter|snapchat|tiktok))\b/i,
  /\b(choke|slap|punch|hit someone|hurt yourself|bleed|drive drunk|drink bleach|eat soap|raw egg)\b/i,
  /\b(strip|undress|naked|nude|take off your clothes|force someone to kiss|against their will)\b/i,
];

export function sanitizeGeneratedPromptText(raw: string): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^["'`“”‘’]+|["'`“”‘’]+$/g, '')
    .trim();
  if (cleaned.length <= MAX_PROMPT_LENGTH) return cleaned;
  return cleaned.slice(0, MAX_PROMPT_LENGTH).trim();
}

export function isSafePromptText(raw: string): boolean {
  const text = sanitizeGeneratedPromptText(raw);
  if (text.length < 16 || text.length > MAX_PROMPT_LENGTH) return false;
  return !UNSAFE_PATTERNS.some((pattern) => pattern.test(text));
}

interface PromptBlueprint {
  readonly minAge: number;
  readonly tags: readonly string[];
  readonly openers: readonly string[];
  readonly subjects: readonly string[];
  readonly closers: readonly string[];
}

type BlueprintKey = `${TodGroup}:${TodDifficulty}:${TodPromptType}`;

const BLUEPRINTS: Readonly<Record<BlueprintKey, PromptBlueprint>> = {
  // ── FRIENDS ────────────────────────────────────────────────────────────────
  'friends:normal:truth': {
    minAge: 13,
    tags: ['fun', 'memories'],
    openers: [
      'Among everyone here, what is',
      'Looking back at this past year, what is',
      'Be honest with the group: what is',
      'For a fun throwback, what is',
      'Without overthinking it, what is',
    ],
    subjects: [
      'the funniest misunderstanding you had with a friend',
      'a tiny habit that secretly brings you joy',
      'a song that instantly resets your mood',
      'the most random food combo you genuinely defend',
      'a movie or show you could rewatch without getting bored',
      'a harmless daydream you have during boring meetings',
      'the best piece of unexpected advice you ever got',
      'a small win from recently that deserves a round of applause',
    ],
    closers: [
      'and why does it stand out?',
      'in one quick story?',
      'if you had to pick just one?',
      'that might surprise the group?',
    ],
  },
  'friends:normal:dare': {
    minAge: 13,
    tags: ['fun', 'performance'],
    openers: [
      'For the next 20 seconds,',
      'Without breaking character,',
      'Like you are on a live stage,',
      'With maximum dramatic energy,',
    ],
    subjects: [
      'give a weather forecast describing the exact vibe of this room',
      'narrate someone grabbing a sip of water like a championship final',
      'pitch a completely fictional snack invented from items in this room',
      'introduce yourself as a legendary knight entering a banquet hall',
      'hum a catchy song tune while the group tries to name it',
      'deliver a two-sentence movie trailer voiceover about tonight',
      'clap a 5-beat rhythm and challenge everyone to echo it back',
      'spell your nickname backwards out loud in one smooth attempt',
    ],
    closers: [
      'without laughing!',
      'and finish with a dramatic bow.',
      'and ask the group to rate it out of 10.',
      'before the timer runs out.',
    ],
  },
  'friends:medium:truth': {
    minAge: 16,
    tags: ['personal', 'humor'],
    openers: [
      'If you can admit it safely,',
      'Looking back with hindsight,',
      'Since we are keeping it real,',
      'Tell the table honestly:',
    ],
    subjects: [
      'what first impression did someone here give you before you actually knew them',
      'what mild awkward moment from school or work still makes you cringe and laugh',
      'what trend did you jump into that you would definitely skip today',
      'what is a harmless talent or skill you wish you had practiced longer',
      'what is the most impulsive budget-friendly thing you bought recently',
      'when did you confidently give advice that turned out totally backwards',
      'what social rule do you secretly find kind of silly',
      'what memory with friends still makes you smile at random times',
    ],
    closers: [
      'and what did you learn from it?',
      'with zero excuses?',
      'if you had to share the short version?',
      '— be as specific as you feel comfortable!',
    ],
  },
  'friends:medium:dare': {
    minAge: 16,
    tags: ['humor', 'performance'],
    openers: [
      'Take the spotlight and',
      'In your best talk-show host voice,',
      'Using only clean, friendly humor,',
      'For the next two rounds,',
    ],
    subjects: [
      'give a genuine 20-second hype speech for the person to your left',
      'invent a fake TED Talk title for your most chaotic everyday habit and pitch it',
      'rename everyone in the group like characters in a cozy sitcom',
      'describe your most embarrassing harmless habit using only sports commentary',
      'act out your exact morning routine in fast-forward for 15 seconds',
      'give an overly poetic five-star review of the chair you are sitting on',
      'tell a two-line story using the last three random words the group shouts out',
    ],
    closers: [
      'while keeping a completely straight face.',
      'and take a proud bow when you finish.',
      'until the group gives you a cheer.',
    ],
  },
  'friends:hard:truth': {
    minAge: 18,
    tags: ['deep', 'personal'],
    openers: [
      'If you feel comfortable sharing,',
      'Speaking honestly without judgment,',
      'Thinking about your growth lately,',
      'On a more real note,',
    ],
    subjects: [
      'what is one regret you have finally made peace with',
      'what assumption do people often make about you that misses the real you',
      'when did you stay quiet even though you really wanted to speak up',
      'what fear has quietly held you back from trying something meaningful',
      'what is a habit you know holds you back that you are working to change',
      'who in your life deserves a thank-you you have not said out loud yet',
      'what tough feedback ended up helping you more than you expected',
    ],
    closers: [
      'and how do you look at it now?',
      'and what helped shift your perspective?',
      '— feel free to keep it at whatever depth feels right.',
    ],
  },
  'friends:hard:dare': {
    minAge: 18,
    tags: ['deep', 'personal'],
    openers: [
      'Take a calm breath and',
      'No jokes for this one:',
      'Looking around the circle,',
      'With complete sincerity,',
    ],
    subjects: [
      'tell one person here a specific reason you genuinely appreciate their friendship',
      'share a one-sentence boundary or promise you want to keep for yourself this year',
      'name one dream you used to downplay out of shyness and claim it out loud',
      'describe one moment in the past year that genuinely changed how you see people',
      'apologize cleanly for one small overdue thing—even if it is just being late or distracted',
      'give each person in the group a single word describing the best energy they bring',
    ],
    closers: [
      'and pause a moment to let it land.',
      'without rushing or deflecting with a joke.',
      'in your own honest words.',
    ],
  },
  'friends:very-hard:truth': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Only if you want to go there:',
      'In this safe, no-pressure circle,',
      'When you are completely honest with yourself,',
      'At whatever depth feels safe tonight,',
    ],
    subjects: [
      'what is a chapter of life you still have mixed feelings about closing',
      'what kind of support do you struggle most to ask for from friends',
      'when have you felt loneliest even while surrounded by people',
      'what is one truth about yourself you avoided facing for a long time',
      'what memory still shapes how quickly you trust someone new',
      'what part of your future excites and scares you at the exact same time',
    ],
    closers: [
      'and what would help you feel supported right now?',
      '— skip anytime with zero penalty.',
      'and what did it teach you about who you are?',
    ],
  },
  'friends:very-hard:dare': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Only within your comfort limits,',
      'With zero jokes and total honesty,',
      'If everyone agrees to listen kindly,',
    ],
    subjects: [
      'share one personal insecurity out loud and let the group respond with one honest strength',
      'voice one hope for the next five years that you rarely say out loud',
      'name one thing you are proud of surviving and say it like it truly matters',
      'share one sentence you wish someone had told you three years ago',
      'tell the group how they can be an even better support system for you',
    ],
    closers: [
      'while everyone simply listens without interrupting.',
      '— you may skip or replace anytime.',
    ],
  },

  // ── DATING ─────────────────────────────────────────────────────────────────
  'dating:normal:truth': {
    minAge: 16,
    tags: ['fun', 'romance'],
    openers: [
      'Sweet and simple:',
      'Just between us,',
      'Think back to our favorite moments:',
      'If you had to pick right now,',
    ],
    subjects: [
      'what small detail about me first caught your attention',
      'what moment with me instantly made you smile the hardest',
      'what song reminds you of our vibe together',
      'what simple imaginary date idea sounds perfect for a rainy evening',
      'what little quirk of mine do you secretly find adorable',
      'what meal or treat would you immediately plan for our dream picnic',
      'what is the funniest inside joke we have created so far',
    ],
    closers: [
      'and why?',
      'if we could do it this weekend?',
      'without thinking too hard!',
    ],
  },
  'dating:normal:dare': {
    minAge: 16,
    tags: ['fun', 'romance'],
    openers: [
      'Playfully and sweetly,',
      'Channel your inner rom-com lead and',
      'Give it your best smile and',
    ],
    subjects: [
      'plan a 20-second imaginary dream date using only three random things nearby',
      'give me a playful cheesy compliment straight out of a classic movie',
      'describe how we would meet if we were characters in a fantasy novel',
      'sing or hum two lines of a song that matches how you feel right now',
      'invent a cute couple nickname for us and justify it like a serious award presenter',
      'deliver a dramatic 15-second trailer voiceover about our best hangout together',
    ],
    closers: [
      'and hold eye contact until we both smile.',
      'with full romantic movie flair!',
      'and let me rate it out of 10.',
    ],
  },
  'dating:medium:truth': {
    minAge: 18,
    tags: ['romance', 'personal'],
    openers: [
      'Keeping it warm and honest,',
      'Tell me sincerely:',
      'When you think about how we connect,',
    ],
    subjects: [
      'when did you feel most appreciated or genuinely seen by me',
      'what kind of affection or attention makes you feel closest to someone',
      'what was a moment early on when you realized you liked spending time with me',
      'what small gesture from me means way more than I might realize',
      'what playful risk or adventure would you love for us to try together next',
      'what is one thing that instantly makes you feel comfortable around me',
    ],
    closers: [
      'and what made it stand out?',
      'in your own words?',
      'so I never miss it?',
    ],
  },
  'dating:medium:dare': {
    minAge: 18,
    tags: ['romance', 'performance'],
    openers: [
      'With genuine warmth,',
      'Slow down for a moment and',
      'Right here, right now,',
    ],
    subjects: [
      'share three specific things you genuinely admire about my personality',
      'describe a moment with me that you wish you could replay in slow motion',
      'make up a short, sweet toast to us and deliver it like a dinner host',
      'act out your favorite cozy hangout plan for us in 20 seconds without words',
      'describe my laugh or smile like a poet who just ran out of simple words',
    ],
    closers: [
      'without brushing it off with sarcasm.',
      'and let the compliment actually land.',
    ],
  },
  'dating:hard:truth': {
    minAge: 18,
    tags: ['deep', 'romance'],
    openers: [
      'No pressure, just honesty:',
      'As we get to know each other deeper,',
      'Thinking about what matters in a relationship,',
    ],
    subjects: [
      'what is a fear about getting close to someone that you still think about',
      'what pattern from past experiences are you intentionally leaving behind',
      'how do you usually react when you feel misunderstood, and what actually helps',
      'what non-negotiable value matters most to you in how two people treat each other',
      'when do you find it hardest to say what you truly need',
      'what kind of communication immediately builds trust for you',
    ],
    closers: [
      'and how can we honor that together?',
      '— skip anytime if you prefer.',
      'and what helps you feel safe opening up?',
    ],
  },
  'dating:hard:dare': {
    minAge: 18,
    tags: ['deep', 'romance'],
    openers: [
      'With calm, open honesty,',
      'Without hiding behind humor,',
      'Take one quiet moment and',
    ],
    subjects: [
      'share one boundary that matters deeply to you in a calm, clear sentence',
      'tell me one honest hope you have for how we grow closer over the next few months',
      'name one way I can check in with you better on stressful days',
      'share a small vulnerability about what makes you feel reassured when things get busy',
      'describe what a truly healthy disagreement looks like to you',
    ],
    closers: [
      'while I listen without interrupting.',
      'in plain, kind words.',
    ],
  },
  'dating:very-hard:truth': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Only if this feels safe right now:',
      'In a fully consensual, no-judgment moment,',
      'At whatever depth feels comfortable,',
    ],
    subjects: [
      'what is the hardest truth you learned about yourself through past relationships',
      'what makes you hesitate right before letting someone truly in',
      'what is one unspoken question about us you have been curious to ask',
      'where do you feel the biggest gap between who you are now and who you want to be with a partner',
      'what kind of emotional reassurance do you rarely ask for even when you crave it',
    ],
    closers: [
      '— you can always skip with zero penalty.',
      'and what would an honest answer mean to you?',
    ],
  },
  'dating:very-hard:dare': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Within agreed comfort limits only,',
      'With complete kindness and honesty,',
    ],
    subjects: [
      'name one expectation you have been carrying quietly and share it gently',
      'tell me one way you want to show up even more honestly in your dating life',
      'share one fear about vulnerability that you are actively trying to outgrow',
      'say one sincere thing you rarely admit about wanting to be deeply understood',
    ],
    closers: [
      'and let us pause to acknowledge it kindly.',
      '— skip or replace anytime.',
    ],
  },

  // ── MARRIED ────────────────────────────────────────────────────────────────
  'married:normal:truth': {
    minAge: 18,
    tags: ['fun', 'romance'],
    openers: [
      'Fun check-in:',
      'Thinking about our everyday life together,',
      'Just to make us smile:',
    ],
    subjects: [
      'which tiny household routine could we turn into a fun ritual',
      'what ordinary errand somehow turns into a fun hangout with me',
      'what is the funniest misunderstanding we have had as a couple',
      'which song or movie immediately takes you back to our early days',
      'what is one small habit of mine that secretly makes you laugh',
      'if we had a surprise free afternoon with zero chores, how would we spend it',
    ],
    closers: [
      'if we started this week?',
      'and why does it still make you grin?',
      'just for the fun of it?',
    ],
  },
  'married:normal:dare': {
    minAge: 18,
    tags: ['fun', 'performance'],
    openers: [
      'With playful teamwork,',
      'Pretend we are on a cozy cooking show and',
      'With zero pressure and big smiles,',
    ],
    subjects: [
      'each suggest one quick way to split or lighten a busy chore this week',
      'pitch an overly dramatic vacation commercial for our living room',
      'do a 15-second impression of how I act right before coffee or tea',
      'give a cheerful award speech honoring me for something small I did recently',
      'invent a new Sunday morning tradition we can actually try this weekend',
    ],
    closers: [
      'and high-five when we lock it in!',
      'like a passionate TV host!',
    ],
  },
  'married:medium:truth': {
    minAge: 18,
    tags: ['romance', 'personal'],
    openers: [
      'Checking in warmly:',
      'Between our busy schedules,',
      'Be sweet and honest:',
    ],
    subjects: [
      'when this past month did you feel most like a strong team with me',
      'what is one small daily routine you would love to refresh together',
      'what unnoticed effort from me deserves a proper shout-out tonight',
      'what kind of date night feels most recharging for you right now',
      'what is a memory from our marriage that instantly warms your heart',
      'what is one playful thing we used to do early on that we should bring back',
    ],
    closers: [
      'and how can we make more space for it?',
      'in your own words?',
    ],
  },
  'married:medium:dare': {
    minAge: 18,
    tags: ['romance', 'performance'],
    openers: [
      'Take a calm breath together and',
      'With warmth and zero rush,',
    ],
    subjects: [
      'plan our next low-budget date night right now in under 30 seconds',
      'name three everyday things I do that quietly make your week better',
      'share one fresh hobby or mini-trip idea you want us to put on the calendar',
      'describe our marriage right now using a hopeful three-word movie title and tagline',
    ],
    closers: [
      'and pick a realistic day to make it happen.',
      'without deflecting with a joke.',
    ],
  },
  'married:hard:truth': {
    minAge: 18,
    tags: ['deep', 'personal'],
    openers: [
      'Speaking gently and honestly,',
      'As partners still learning each other,',
      'In the spirit of growing closer,',
    ],
    subjects: [
      'where in our week do you feel the heaviest mental load right now',
      'what recurring conversation between us could use more patience from both sides',
      'what quiet expectation have you struggled to voice out loud lately',
      'when do you feel most unheard during busy or stressful weeks',
      'what shared goal deserves our renewed focus this season',
    ],
    closers: [
      'and what small change would lighten it?',
      '— skip or pause anytime you need.',
    ],
  },
  'married:hard:dare': {
    minAge: 18,
    tags: ['deep', 'personal'],
    openers: [
      'With real care and presence,',
      'No defensiveness, just teamwork:',
    ],
    subjects: [
      'commit to one concrete responsibility you will take off my plate this week',
      'share one honest apology for a small moment where stress got the better of you',
      'name one way we can protect 20 uninterrupted minutes together twice a week',
      'tell me what reassurance helps you most when we disagree about something practical',
    ],
    closers: [
      'and let the other person simply respond with thank you.',
      'in one clear, kind sentence.',
    ],
  },
  'married:very-hard:truth': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Only if you feel ready right now:',
      'With complete care and no judgment,',
    ],
    subjects: [
      'what unspoken worry about our future together have you been holding onto alone',
      'in what part of our life together do you crave deeper closeness than we currently have',
      'what old hurt or misunderstanding still feels slightly unfinished to you',
      'what personal dream do you fear putting aside because of everyday responsibilities',
    ],
    closers: [
      '— skipping is always okay with zero penalty.',
      'and what gentle first step would help us both?',
    ],
  },
  'married:very-hard:dare': {
    minAge: 18,
    tags: ['deep', 'vulnerability', 'adult-opt-in'],
    openers: [
      'Within agreed comfort limits only,',
      'With tenderness and full attention,',
    ],
    subjects: [
      'share one vulnerable wish for the next chapter of our marriage and hold space for it',
      'voice one need you have been reluctant to ask for out of fear of adding stress',
      'describe one promise you want to renew to me in your own fresh words tonight',
      'tell me one way we can reconnect emotionally when life feels overwhelming',
    ],
    closers: [
      'while I listen with an open heart.',
      '— pause, replace, or skip anytime.',
    ],
  },
};

type AdultBlueprintKey = `${TodGroup}:${'hard' | 'very-hard'}:${TodPromptType}`;

const ADULT_SPICY_BLUEPRINTS: Readonly<Record<AdultBlueprintKey, PromptBlueprint>> = {
  // ── FRIENDS (18+ Bold / Unfiltered — Hard & Very Hard only) ────────────────
  'friends:hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'deep'],
    openers: [
      'Unfiltered 18+ round:',
      'No sugar-coating tonight:',
      'Since everyone opted in for bold truths:',
    ],
    subjects: [
      'what is the boldest flirtatious move you have ever made—and did it actually work',
      'what instant red flag kills your attraction faster than anything else',
      'what is the biggest romantic risk you took that still makes your pulse jump',
      'what unspoken crush or tension from your past never quite got resolved',
      'what is the wildest late-night confession you have ever kept off your group chat',
      'what makes someone instantly irresistible to you beyond looks',
    ],
    closers: [
      '— skip freely anytime.',
      'and tell us how it ended!',
      '— be as unfiltered as you want within your limits.',
    ],
  },
  'friends:hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'performance'],
    openers: [
      'Bold 18+ dare:',
      'Full confidence, zero shyness:',
      'With everyone cheering you on,',
    ],
    subjects: [
      'deliver your smoothest, most dangerously cheesy pickup line to an imaginary stranger across the room',
      'describe your ultimate dream chemistry in three unfiltered adjectives',
      'confess one mildly scandalous date story in 20 seconds without dropping a real name',
      'act out your exact confident walk-in when you know you look incredible tonight',
      'give a dramatic 15-second toast to the boldest mistake your adult self learned from',
    ],
    closers: [
      'while keeping a totally straight face!',
      '— you can always skip or replace.',
    ],
  },
  'friends:very-hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'No-hides 18+ truth:',
      'Only if you are ready to go deep and bold:',
      'In this adults-only safe circle:',
    ],
    subjects: [
      'what is a romantic desire or fantasy you usually keep completely to yourself',
      'what is the most vulnerable thing you have ever done just to feel wanted',
      'have you ever stayed in a situation longer than you should have just for the chemistry',
      'what truth about your love life would shock the people who think they know you best',
      'what is the sharpest boundary you learned after getting your heart bruised',
      'what temptation did you walk away from that you are secretly proud of—or still wonder about',
    ],
    closers: [
      '— skip anytime with zero penalty.',
      'and what did it reveal about what you actually crave?',
    ],
  },
  'friends:very-hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'Unfiltered 18+ dare (consent first):',
      'Zero deflecting with jokes:',
    ],
    subjects: [
      'confess the boldest romantic "what if" still sitting in the back of your mind',
      'say out loud one dealbreaker and one secret turn-on you rarely admit in public',
      'share the one honest lesson your wildest past situationship taught you',
      'describe the exact energy that instantly makes you drop your guard around someone',
    ],
    closers: [
      'while the group listens without judging.',
      '— replace or skip anytime.',
    ],
  },

  // ── DATING (18+ Spicy / Bold / Deep — Hard & Very Hard only) ───────────────
  'dating:hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'romance'],
    openers: [
      'Spicy & unfiltered:',
      'Just between the two of us:',
      'Getting a little bolder tonight:',
    ],
    subjects: [
      'what is the most attractive thing I do without even realizing it',
      'when was a moment with me that genuinely gave you butterflies or made you blush',
      'what playful tension between us did you notice before either of us said it out loud',
      'what kind of teasing or flirting instantly gets your full attention',
      'what is a bold date night idea you have secretly wanted to suggest to me',
      'what instantly turns a casual hangout into serious chemistry for you',
    ],
    closers: [
      '— be totally honest!',
      'and tell me the exact moment if you remember it.',
    ],
  },
  'dating:hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'romance'],
    openers: [
      'Bold 18+ dare (keep it consensual):',
      'Slow down, hold eye contact, and',
    ],
    subjects: [
      'whisper one bold compliment about what draws you to me most right now',
      'describe our ideal late-night date in three vivid, unfiltered sentences',
      'tell me the exact first thing you noticed about me that felt electric',
      'pitch one daring, romantic adventure we should say yes to this month',
    ],
    closers: [
      'without breaking character or laughing it off.',
      '— skip or replace anytime.',
    ],
  },
  'dating:very-hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'No-hides 18+ round:',
      'Only if this feels completely safe for both of us:',
    ],
    subjects: [
      'what is an unspoken desire about how close you want to get to me that you have held back',
      'what makes you feel genuinely desired—beyond simple compliments',
      'what is the boldest thought you had about us after one of our favorite nights together',
      'what old fear makes you hesitate right when chemistry feels intense',
      'what is one thing you wish I would initiate more often when we are alone',
    ],
    closers: [
      '— free skip anytime, zero penalty.',
      'and how can we explore that comfortably together?',
    ],
  },
  'dating:very-hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'Consensual 18+ dare:',
      'No hiding tonight:',
    ],
    subjects: [
      'share one spicy or deeply romantic fantasy mood you would love to recreate with me',
      'tell me one raw truth about what makes you crave closeness with someone',
      'name one confident move or gesture from me that would instantly sweep you off your feet',
      'describe in plain, honest words what emotional and romantic chemistry feels like at its peak for you',
    ],
    closers: [
      'while I listen with zero judgment.',
      '— pause, replace, or skip anytime.',
    ],
  },

  // ── MARRIED (18+ Spicy / Bold / Unfiltered — Hard & Very Hard only) ────────
  'married:hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'romance'],
    openers: [
      'Spicy check-in for us:',
      'Unfiltered couple’s round:',
      'Leaving routine at the door:',
    ],
    subjects: [
      'when in the last month did I unexpectedly turn you on or catch your eye all over again',
      'what playful spark or boldness from our dating days do you want us to crank back up',
      'what is one daring date-night surprise you have secretly wished I would plan',
      'what small thing I do instantly shifts us from roommates mode back into lovers mode',
      'what is a romantic boundary or wish you feel ready to share more boldly now',
    ],
    closers: [
      'and how do we make space for it this week?',
      '— unfiltered and honest!',
    ],
  },
  'married:hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'romance'],
    openers: [
      'Bold couple’s dare:',
      'Drop the everyday autopilot and',
    ],
    subjects: [
      'tell me in one confident sentence what still pulls you toward me after everything we have built',
      'plan a spicy, phone-free night in for us this week—set the mood, playlist, and vibe',
      'give me your boldest flirty compliment like we just met on a Friday night',
      'confess one overdue desire or fun experiment you want us to put on our couple’s wishlist',
    ],
    closers: [
      'without turning it into a joke!',
      '— skip or replace anytime.',
    ],
  },
  'married:very-hard:truth': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'No-hides 18+ couples round:',
      'Completely honest, zero judgment:',
    ],
    subjects: [
      'what deeper desire or curiosity about our intimacy have you been shy to bring up',
      'when do you feel most wanted by me—and when do you miss that spark the most',
      'what unspoken fantasy or adventure would make you feel genuinely thrilled with me again',
      'what stress or habit quietly steals our passion, and what honest change would help us both',
      'what part of our chemistry do you want us to protect fiercely in the next chapter of marriage',
    ],
    closers: [
      '— skipping is always okay with zero penalty.',
      'and what gentle first step sounds exciting to you?',
    ],
  },
  'married:very-hard:dare': {
    minAge: 18,
    tags: ['adult-opt-in', 'spicy', 'vulnerability'],
    openers: [
      'Consensual 18+ dare:',
      'With full warmth and boldness:',
    ],
    subjects: [
      'share one unfiltered wish about our closeness that you want me to remember this week',
      'name one specific moment from our past that still gives you chills and tell me why',
      'commit to initiating one bold, affectionate surprise for me before the week ends',
      'tell me the raw, honest thing that makes you feel most deeply desired and safe with me',
    ],
    closers: [
      'while I listen with an open heart.',
      '— pause, replace, or skip anytime.',
    ],
  },
};

const DIFFICULTY_RANK: Readonly<Record<TodDifficulty, number>> = {
  normal: 0,
  medium: 1,
  hard: 2,
  'very-hard': 3,
};

const RANK_TO_DIFFICULTY: readonly TodDifficulty[] = ['normal', 'medium', 'hard', 'very-hard'];

function pickOne<T>(items: readonly T[], rng: RandomSource): T {
  if (items.length === 1) return items[0] as T;
  const idx = rng.nextInt(0, items.length - 1);
  return items[idx] as T;
}

export interface GenerateAiTodPromptParams {
  readonly group: TodGroup;
  readonly difficulty: TodDifficulty;
  readonly type: TodPromptType;
  readonly minAge: number;
  readonly minPlayers: number;
  readonly excludedTags: readonly string[];
  readonly avoidTexts?: readonly string[];
  readonly adultOptIn?: boolean;
  readonly rng: RandomSource;
  readonly sequence?: number;
}

/**
 * Pure, offline-capable AI prompt generator that crafts tailored Truth or Dare
 * prompts for the selected group and comfort level while strictly respecting
 * age limits, excluded tags, and safety guidelines.
 */
export function generateAiTodPrompt(params: GenerateAiTodPromptParams): TodPrompt | null {
  const excluded = new Set(params.excludedTags);
  const avoid = new Set((params.avoidTexts ?? []).map((t) => t.toLowerCase().trim()));
  const maxRank = DIFFICULTY_RANK[params.difficulty];
  const allowAdultSpicy = params.adultOptIn === true && params.minAge >= 18;

  // Try the exact requested level first; fall back ONLY downward to a gentler
  // allowed level if tags/age block the requested blueprint. Never relax limits.
  const candidateDifficulties: TodDifficulty[] = [];
  for (let r = maxRank; r >= 0; r -= 1) {
    const diff = RANK_TO_DIFFICULTY[r];
    if (diff) candidateDifficulties.push(diff);
  }

  const allowedBlueprints: Array<{ difficulty: TodDifficulty; bp: PromptBlueprint }> = [];
  for (const diff of candidateDifficulties) {
    const useAdultBp = allowAdultSpicy && (diff === 'hard' || diff === 'very-hard');
    if (useAdultBp) {
      const adultBp = ADULT_SPICY_BLUEPRINTS[`${params.group}:${diff}:${params.type}`];
      if (adultBp.minAge <= params.minAge && !adultBp.tags.some((tag) => excluded.has(tag))) {
        allowedBlueprints.push({ difficulty: diff, bp: adultBp });
        continue;
      }
    }
    const bp = BLUEPRINTS[`${params.group}:${diff}:${params.type}`];
    if (bp.minAge > params.minAge) continue;
    if (bp.tags.some((tag) => excluded.has(tag))) continue;
    allowedBlueprints.push({ difficulty: diff, bp });
  }

  if (allowedBlueprints.length === 0) {
    return null;
  }

  // Strongly prefer the exact effective difficulty when allowed.
  const selected = allowedBlueprints[0]!;
  const maxAttempts = 24;
  let promptText = '';
  for (let i = 0; i < maxAttempts; i += 1) {
    const opener = pickOne(selected.bp.openers, params.rng);
    const subject = pickOne(selected.bp.subjects, params.rng);
    const closer = pickOne(selected.bp.closers, params.rng);
    const candidate = sanitizeGeneratedPromptText(`${opener} ${subject} ${closer}`);
    if (!isSafePromptText(candidate)) continue;
    promptText = candidate;
    if (!avoid.has(candidate.toLowerCase())) break;
  }

  if (!promptText) {
    return null;
  }

  const nonce = params.rng.nextInt(1000, 999999);
  const seqPart = params.sequence ?? 0;

  return {
    id: `ai-local-${params.group}-${selected.difficulty}-${params.type}-${seqPart}-${nonce}`,
    group: params.group,
    difficulty: selected.difficulty,
    type: params.type,
    prompt: promptText,
    minAge: selected.bp.minAge,
    minPlayers: Math.max(2, Math.min(2, params.minPlayers)),
    ...(params.type === 'dare' ? { durationSec: 45 } : {}),
    tags: selected.bp.tags,
    language: 'en',
    source: 'ai-local',
  };
}

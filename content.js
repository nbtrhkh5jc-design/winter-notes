"use strict";
/* ================= CONTENT (all original) =================
   {me} = the player whose turn it is (they lead the scene), {p} = their partner.
   Each list: [teasing lines, intense lines]. */
const ROLES = [
 {n:'The Billionaire', t:[["{me} plays the Billionaire, used to getting their way. Give {p} three commands; {p} follows each one.","{me} plays the Billionaire and has just bought {p}'s undivided attention for two minutes."],["{me} plays the Billionaire. {p} may not move unless {me} says so.","{me} plays the Billionaire and signs {p} to an exclusive contract: one clause, whispered, binding for the rest of the game."]]},
 {n:'The Ingénue', t:[["{me} plays the Ingénue, curious and new to all this. {p} explains each move before making it.","{me} plays the Ingénue and asks {p} three questions they must answer honestly."],["{me} plays the Ingénue and wants a lesson. {p} demonstrates slowly; {me} copies exactly.","{me} plays the Ingénue, hands at their sides, answering only 'yes' or 'not yet'."]]},
 {n:'The Boss', t:[["{me} plays the Boss. {p} answers every instruction with 'Yes, boss.'","{me} plays the Boss and conducts a very thorough performance review of {p}."],["{me} plays the Boss. {p} stands still, hands behind their back, and waits for instructions.","{me} plays the Boss and decides exactly where {p} sits, stands or kneels."]]},
 {n:'The Brat', t:[["{me} plays the Brat and breaks one rule on purpose. {p} chooses the playful punishment.","{me} plays the Brat and teases {p} without letting them touch back."],["{me} plays the Brat and must earn every kiss by asking very nicely.","{me} plays the Brat. Every time {me} answers back, {p} starts the scene again."]]},
 {n:'The Butler', t:[["{me} plays the Butler, at {p}'s service, asking permission before every touch.","{me} plays the Butler and attends to {p}'s every whim for one minute."],["{me} plays the Butler and does exactly what {p} orders, nothing more.","{me} plays the Butler, eyes lowered, until {p} clicks their fingers."]]},
 {n:'The Masked Stranger', t:[["{me} plays the Masked Stranger and says nothing at all. {p} keeps their eyes closed.","{me} plays the Masked Stranger and speaks only through touch."],["{me} plays the Masked Stranger. Before each move, {p} has to guess what's coming.","{me} plays the Masked Stranger and leaves {p} one whispered promise before vanishing."]]}
];
const ITEMS = [
 {n:'Silk tie', lim:'restraint', t:[["Loosely tie {p}'s wrists with a silk tie or scarf, loose enough to slip free, for two minutes.","Use the silk tie as a blindfold instead, and whisper what happens next."],["Tie {p}'s wrists loosely above their head and kiss your way down from their fingertips.","Tie {p}'s hands loosely behind their back. They must ask nicely for every kiss."]]},
 {n:'Blindfold', lim:'blindfold', t:[["Blindfold {p} and kiss them in three places they have to guess.","Blindfold yourself and find {p}'s lips without using your hands."],["Blindfold {p} until your next turn. Everything that happens is a surprise.","Blindfold {p}, then slowly undo one button, zip or tie."]]},
 {n:'Handcuffs', lim:'restraint', t:[["Cuff {p}'s hands in front of them, key in sight, for one minute of teasing.","Cuff yourself to {p} for this scene. Wherever one goes, the other follows."],["Cuff {p} and remove one item of their clothing, slowly.","Cuff {p}'s hands behind them and feed them a treat. No hands allowed."]]},
 {n:'Feather', lim:'', t:[["Trace the feather slowly along {p}'s neck and arms for a minute.","Fingertips only: brush {p}'s arm so lightly they shiver."],["Trace the feather wherever {p} least expects it. {p} mustn't laugh.","Feather {p} from wrist to shoulder, then from ankle to knee."]]},
 {n:'Ice cube', lim:'ice', t:[["Run an ice cube along {p}'s collarbone, then warm the spot with a kiss.","Hold an ice cube in your mouth and kiss {p}'s neck."],["Trace an ice cube down {p}'s spine, as far as their clothes allow, and follow it with your lips.","{p} chooses where the ice cube goes. You follow it with kisses."]]},
 {n:'Riding crop', lim:'impact', t:[["Three light taps with the crop, or your hand, wherever {p} chooses. Count each one aloud.","Trace the crop slowly along {p}'s arm, then one light tap on their palm."],["{p} picks a number up to five: that many light taps, each followed by a kiss in the same spot.","One light tap for every word {p} says in the next minute."]]},
 {n:'Satin ribbon', lim:'', t:[["Tie the ribbon in a bow somewhere on {p}, then unwrap your present slowly.","Loop the ribbon round your own wrists and let {p} decide what to do with you."],["Lead {p} across the room by a ribbon round their wrist, then decide what happens next.","Bind {p}'s wrists in a loose ribbon bow. You have one minute before it comes undone."]]},
 {n:'Massage oil', lim:'oil', t:[["A slow two-minute oil massage of {p}'s shoulders and back.","Warm the oil in your hands and massage {p}'s hands and wrists."],["A three-minute oil massage, wherever {p} guides your hands.","An oil massage of {p}'s legs, from the ankle up as far as they allow."]]}
];
const PLACES = [
 {n:'The Velvet Room', s:'In the Velvet Room, lights down low', ic:'<path d="M4 20V8l8-5 8 5v12M9 20v-6h6v6"/>', t:[["Dim the lights and put on something slow. {p} chooses the song.","{p} gives you one instruction. Follow it without a word."],["Kneel in front of {p} and wait for your instructions.","{p} chooses an item for you to use on them in your next scene."]]},
 {n:'The Penthouse Shower', s:'In the penthouse shower, steam rising', ic:'<path d="M6 4h7a5 5 0 0 1 5 5v1M14 10h8M9 14v2M13 14v3M17 14v2M11 19v2M15 19v2"/>', t:[["Whisper to {p} exactly how you'd wash their hair.","Promise {p} a shower together later, and seal it with a long kiss."],["Describe, slowly, the steamy shower you want to share with {p} tonight.","Take off one item of clothing as if you're about to step into the shower."]]},
 {n:'The Elevator', s:'In the elevator, before the doors open', ic:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18M9 8l-1.5 2h3zM15 10l1.5-2h-3z"/>', t:[["Steal a kiss before the doors open. Ten seconds.","Stand back to back with {p}. Whoever turns round first owes a kiss."],["Press {p} gently against the wall and kiss their neck while you count to twenty.","Count down from ten floors, one kiss on {p} for every floor."]]},
 {n:'The Study', s:'In the study, behind a locked door', ic:'<path d="M3 21h18M5 21V11h14v10M8 11V7h8v4M12 3v4"/>', t:[["Write one line of a contract for tonight. {p} signs it with a kiss.","Sit behind {p} and whisper what you've been thinking about all day."],["{p} sits in the big chair. Stand behind them, hands on their shoulders, and tell them what happens later.","Read {p} the rules for the rest of the evening. They may negotiate one."]]},
 {n:'The Private Jet', s:'On the private jet, cabin lights dimmed', ic:'<path d="M2 14l8-2 4-8h2l-2 8 6 1 2-2h1l-1 4 1 4h-1l-2-2-6 1 2 8h-2l-4-8-8-2z"/>', t:[["Turbulence! Hold {p} close for thirty seconds.","Whisper something you've never told {p}."],["Blanket over both your laps. Hands underneath, eyes locked, for one minute.","Apply to the mile-high club: convince {p} in under thirty seconds."]]},
 {n:'The Library', s:'In the library, where you must be quiet', ic:'<path d="M4 19V5h4v14M8 19V7h4v12M13 19l2-13 4 1-2 12z"/>', t:[["{p} kisses your neck. You mustn't make a sound for twenty seconds.","Read {p} a line from any book in your most seductive voice."],["{p} has one minute to make you break your silence.","Whisper your most daring fantasy so quietly that {p} has to lean in close."]]},
 {n:'The Ballroom', s:'In the ballroom, at a masked ball', ic:'<path d="M3 10c3-4 6-4 9-2 3-2 6-2 9 2-2 3-5 4-7 2-1-1-1-2-2-2s-1 1-2 2c-2 2-5 1-7-2zM12 14v7"/>', t:[["Slow dance with {p}, so close nothing fits between you.","Bow, take {p}'s hand and kiss it like it's the ball of the season."],["Dance with {p} and remove one item of their clothing before the song ends.","Blindfold {p} and lead them in a slow dance."]]},
 {n:'The Wine Cellar', s:'In the wine cellar, by candlelight', ic:'<path d="M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v6M8 21h8"/>', t:[["Feed {p} a sip from your glass.","Make a toast to tonight, with a kiss for every clink."],["Taste a drop of wine from {p}'s neck.","Blindfold {p} for a taste test: they guess what's on your lips."]]},
 {n:'The Master Suite', s:'In the master suite, door locked', ic:'<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M6 12a1.5 1.5 0 1 0 0-.01"/>', t:[["Lie down together for one minute. Kissing only, no hands.","Tell {p} which side of the bed is theirs tonight, and why."],["{p} lies back. You have one minute to explore with kisses.","Choose the item you want for your next scene and leave it where {p} can see it."]]}
];
const FORFEITS0 = ["Take off one item of clothing of {p}'s choosing.","Follow one instruction from {p}, whatever it is, for two minutes.","Wear the blindfold until your next turn.","{p} gives you three light taps, wherever they choose.","Serve {p} a drink on bended knee.","Kiss {p} wherever they point."];
const FINALES = ["The winner plays the role from the envelope. The loser follows their lead for the rest of the night.","Tonight's scene: the role, the item and the room from the envelope, with no time limit.","The winner writes tonight's contract: three clauses, signed with a kiss.","The loser wears the blindfold, and the winner decides what happens next."];
const HI = ["Your scene, darling.","Velvet is watching.","Do exactly as it says.","No rushing this one.","Take your time."];
const LIMITS = [
 ['clothes','Taking clothes off',/cloth|undress|\bundo\b|button|zip|take (\S+ )?off|remove one|strip|underwear|naked|\bnude|\bbare\b|unwrap|lingerie|nothing (but|else)/i],
 ['restraint','Ties, cuffs and restraints',/\bties?\b|\btying\b|tied|cuff|\bbind|\bbound\b|restrain|\bpin(s|ned)?\b|wrists? (in|with|against|above|behind|held|to )|(round|around) (their|your|your own|{p}'s) wrists?|hands (held )?behind|behind (their|your) back/i],
 ['blindfold','Blindfolds',/blindfold/i],
 ['impact','Taps and spanking (riding crop)',/\btaps?\b|\bcrop|spank|swat|smack|\bslap|\bwhip|paddle|punish/i],
 ['ice','Ice',/\bice\b/i],
 ['oil','Massage oil',/\boil(s|ed|y)?\b/i],
 ['kneel','Kneeling',/kneel|knelt|(on|to) (their|your|both|bended|one) knees?|\bbended knee/i],
 ['wine','Wine and drinks',/wine|\bsips?\b|glass|drink|toast|champagne|cocktail|bottle/i]
];


/* Action dice: what you do, where, and how. Each list is [teasing, intense]. {p} = the partner. */
const DICE = {
  act: { t: [["Kiss", "Trace a fingertip along", "Blow softly on", "Run the feather over", "Plant slow kisses on", "Whisper something wicked against"],
             ["Nibble", "Slowly lick", "Massage oil into", "Drag an ice cube along", "Give three light taps to", "Kiss your way along"]] },
  where: { t: [["{p}'s neck", "{p}'s ear", "{p}'s wrists", "{p}'s collarbone", "{p}'s lips", "{p}'s shoulders"],
               ["{p}'s inner thigh", "{p}'s lower back", "{p}'s stomach", "{p}'s hips", "{p}'s spine", "anywhere {p} points"]] },
  how: { t: [["for 30 seconds", "slowly, for 20 seconds", "while {p} keeps their hands behind their back", "for 45 seconds, eyes locked", "while {p} tells you how it feels", "for a whole minute"],
             ["for a whole minute while {p} stays perfectly still", "while {p} wears the blindfold, for 45 seconds", "while {p} kneels, for 30 seconds", "until {p} says please", "with {p}'s wrists held behind their back, for a whole minute", "for 90 seconds"]] }
};

/* Scorching: the third heat level. Added to the end of each list so saved edits still line up. */
[
 ["{me} plays the Billionaire and pays for a private show: {p} undresses slowly while {me} watches from the chair. No touching allowed.", "{me} plays the Billionaire and owns {p} until the next turn: every touch, every kiss and every item of clothing is {me}'s call.", "{me} plays the Billionaire and inspects the merchandise: {p} stands perfectly still while {me} explores with hands and lips for two minutes."],
 ["{me} plays the Ingénue and asks {p} to show them exactly where they like to be touched. Then {me} tries it, slowly.", "{me} plays the Ingénue, down to their underwear, blushing and asking permission for every kiss lower down.", "{me} plays the Ingénue and wants to learn {p}'s favourite thing. {p} whispers it, and {me} practises until it's perfect."],
 ["{me} plays the Boss and orders {p} to strip to their underwear, one item at a time, on command.", "{me} plays the Boss. {p} kneels at {me}'s feet and isn't allowed up until they've earned it.", "{me} plays the Boss and bends {p} over the desk (or the arm of the sofa) for a very thorough review."],
 ["{me} plays the Brat and refuses to take anything off until {p} makes them. Negotiate it, piece by piece.", "{me} plays the Brat and has earned a spanking: five, counted aloud, with a kiss on the spot after each one.", "{me} plays the Brat and teases {p} in nothing but underwear, just out of reach, for a whole minute."],
 ["{me} plays the Butler and undresses {p} slowly, folding each item neatly before starting on the next.", "{me} plays the Butler and attends to every inch of {p} with warm oil and kisses until {p} rings for them to stop.", "{me} plays the Butler, on their knees, and doesn't stop kissing upwards until {p} says 'that will be all'."],
 ["{me} plays the Masked Stranger. {p} is blindfolded, down to their underwear, with no idea where the next touch will land.", "{me} plays the Masked Stranger and leaves a trail of kisses from {p}'s ankle upwards, stopping only when {p} says so.", "{me} plays the Masked Stranger and whispers exactly what they'll do to {p} later, in detail, without touching once."]
].forEach((l, i) => ROLES[i].t.push(l));
[
 ["Loosely tie {p}'s wrists to the headboard or a chair, then take your time undressing them.", "Tie {p}'s hands and kiss every inch the silk doesn't cover."],
 ["Blindfold {p} and undress them, slowly, as far as they'll let you.", "Blindfold {p}. For two minutes your hands and lips go anywhere they say yes to."],
 ["Cuff {p} and strip them to their underwear. The key stays in your pocket until you say so.", "Cuff {p}'s hands behind them, then kiss them everywhere their hands can't reach."],
 ["Undress {p} to their underwear and feather every inch, slowly, for two minutes.", "Feather {p}'s inner thighs while they stay perfectly still. Every flinch earns a kiss somewhere new."],
 ["Trace an ice cube from {p}'s lips down their bare chest and stomach, and follow it with your tongue.", "Run an ice cube along {p}'s inner thighs, then warm them up again with your mouth."],
 ["Bend {p} over the bed: five swats with the crop on their bottom, counted aloud.", "One crop tap on {p}'s inner thigh every time they make a sound in the next minute."],
 ["Tie {p}'s ankles together with the ribbon, then decide what to do with the rest of them.", "Unwrap {p} like a present: every piece of clothing comes off before the ribbon does."],
 ["A full-body oil massage, clothes off, starting at {p}'s feet and going as high as they let you.", "Oil {p}'s bare back and bottom, then let your hands wander as far as {p} allows."]
].forEach((l, i) => ITEMS[i].t.push(l));
[
 ["Undress {p} down to their underwear, one item for every kiss.", "{p} sits back and watches you strip, slowly, to a song of their choice."],
 ["Take off everything you'd take off for a shower. {p} decides when you can dress again.", "Undress {p} as if you're about to step into the shower together, and stop just before the last item."],
 ["Pin {p}'s wrists against the wall and kiss them hard until the doors open: thirty seconds.", "Slip your hands under {p}'s clothes until the doors open: twenty seconds."],
 ["Bend {p} over the desk and give them three slow spanks.", "{p} sits in the chair. Sit in their lap and undo every button you can find."],
 ["Blanket over your laps: hands wherever {p} says yes, for one minute.", "The mile-high club, almost: get as far as you can in sixty seconds, then stop."],
 ["Kiss your way down {p}'s stomach. If they make a sound, start again from the top.", "Whisper, in explicit detail, what you want {p} to do to you tonight."],
 ["Give {p} a strip dance: one item of clothing per verse.", "Dance pressed against {p}, hands everywhere, until the song ends."],
 ["Drip wine down {p}'s bare chest and lick it off.", "Pour a drop of wine into {p}'s navel and drink it."],
 ["Both of you down to your underwear, under the covers, for two minutes.", "{p} lies back, eyes closed. Undress them completely, then decide where your kisses go."]
].forEach((l, i) => PLACES[i].t.push(l));
DICE.act.t.push(["Trace your tongue along", "Kiss, lick and gently bite", "Drip warm oil on", "Suck gently on", "Slowly undress and kiss", "Grip and kiss"]);
DICE.where.t.push(["{p}'s inner thighs", "{p}'s bottom", "{p}'s bare chest", "{p}'s bare stomach", "{p}'s hipbones", "wherever {p} wants it most"]);
DICE.how.t.push(["for 90 seconds, clothes off", "while {p} is tied and blindfolded, for a whole minute", "while {p} begs, for 45 seconds", "until {p} moans your name", "with {p} kneeling, for a whole minute", "for two minutes, no stopping"]);
FINALES.push("The winner undresses the loser completely, very slowly, and they stay that way until morning.", "No more game: just the two of you, every item from tonight, and the whole night ahead.");

/* Secret orders: one each, privately on your phone. {p} = the partner. */
const SECRETS = [
 "Get {p} to take off one item of clothing before your next turn, without ever asking for it directly.",
 "Kiss {p}'s neck three times during their turns, without being asked.",
 "Get {p} to say 'please' to you.",
 "Make {p} blush, and get them to admit it.",
 "Sit in {p}'s lap for at least a minute without explaining why.",
 "Get {p} to kiss you somewhere below the collarbone.",
 "Touch {p}'s thigh every time they roll the dice, without saying a word about it.",
 "Whisper something filthy in {p}'s ear when they least expect it.",
 "Get {p} to call you Sir, Miss or Boss at least once.",
 "Lose one item of your own clothing without {p} noticing when it happened.",
 "Get {p}'s hands on you for ten seconds without asking.",
 "Leave a love bite or a lipstick mark somewhere on {p} that only you two will see."
];

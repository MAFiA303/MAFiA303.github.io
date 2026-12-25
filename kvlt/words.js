// Headlines, interruptions and things people shout.

import { short, owned, strings, lineup, rankOf } from './economy.js?v=24';

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

const ANY = [
  'Bassist audible for first time. Investigation under way',
  'Fan wears band shirt to that band’s concert. Arrested',
  'Man says “I like all kinds of music”. He does not',
  'Study: 100% of sound checks are the word “check”',
  'Local drummer arrives on time. Doctors baffled',
  'Genre argument enters ninth year. Nobody remembers the band',
  'Guitarist tunes for 40 minutes, plays two chords',
  'Black T-shirts sold out in black',
  'Man in corpse paint still waiting for his coffee order',
  'Support band thanks headliner. Headliner asks who they are',
  'Setlist found: it just says “the heavy one” eleven times',
  'Neck pain now recognised as a hobby',
  'Vinyl collector finally opens one',
  'Singer reveals the lyrics. Nobody is happier for it',
  'Scientists find sub-sub-genre. Only member has left',
  'Triplets banned in three villages',
  'Guitar shop bans one riff. Then another. Then guitars',
  'Man finds lost pick. Loses it again while celebrating',
  'Mosh pit elects a mayor',
  'Local fog refuses to work for free',
  'Tall fan stands in front again. Nobody has seen the band since 2009',
  'Earplug found in ear, three concerts later',
  'Cover band becomes better than original. Original covers cover band',
  'Rehearsal ends early: somebody mentioned jazz',
  'Bootleg found: 90 minutes of a man shouting “louder”',
  'Church bell joins band. Finally on time',
  'Leather jacket survives third owner',
  'Sound engineer smiles. Emergency services called',
  'Blast beat mistaken for helicopter. Again',
  'Wind machine blames hair',
];
const BY_BAND = {
  garage: ['Neighbour buys earplugs, then a house further away', 'Band practice cancelled: Mum needs the car out', 'Garage band discovers reverb is just the garage'],
  orphic: ['Orphic plays one slow note. Guitarist fits 96 in before the next', 'Fan asks about Orpheus. Orphic plays “No Orpheus”', 'Voyager lost in forest. Refuses to ask the cats', 'First Orphic show: nobody claps louder than Mum'],
  btbam: ['Hotel guest opens wrong door, finds polka', 'Song changes genre mid-word', 'Room 7/8 has no bed, only a bridge section'],
  immortal: ['Winter extended by popular demand', 'Man walks sideways through snow, looks incredible', 'Forest photo shoot enters week three. Nobody is smiling'],
  devin: ['Coffee now load-bearing', 'Wall of sound needs planning permission', 'Crowd hugged so loudly that windows broke'],
  meshuggah: ['Fan nods on the one. There is no one', 'Metronome files a complaint', 'Audience claps along. All 5,000 at different times'],
  opeth: ['Growler asks politely for candles', 'Quiet part so quiet a man was heard regretting nachos', 'Moon requests softer second half'],
  gojira: ['Whale joins mosh pit. Mosh pit moves', 'Mountain nods along', 'Ocean asks for one more song'],
  dream: ['Encore begins. Spring arrives', 'Fan learns one bar of solo, retires proud', 'Song ends. Baby born during it now walks'],
  megadeth: ['Riff breaks speed limit, riff released with a warning', 'Snarl heard from two counties away', 'Solo ends before audience notices it began'],
  a7x: ['Bats unionise', 'Castle rented for one photo', 'Sunglasses worn indoors, at night, underground'],
  maiden: ['Bassist gallops off. Horse impressed', 'Pilot asks passengers to scream for him', 'Pyramid added to stage. Real one'],
  sabbath: ['It rains. A bell rings. Everybody cheers', 'Three notes still enough', 'Fog cancelled due to heavier fog'],
  metallica: ['Everybody’s uncle knows this one', 'Snare drum discussed again', 'Stadium full. Second stadium full of people listening to the first'],
  mafium: ['Metallica asks for a photo. Octopus blinks first', 'mafium sells out the sky', 'mafium returns to first venue. Venue now a museum'],
};
export function headline(s, band) {
  const pool = [...ANY, ...(BY_BAND[band] || []), ...(BY_BAND[band] || [])]; const c = s.crew;
  if (c.mum) pool.push('Mum shares song. Aunties confused, supportive');
  if (c.list) pool.push(`Band earns ${short(Math.max(1, c.list) * 0.003)} euros from streaming, splits it five ways`, 'Algorithm suggests your band to a man who only wanted rain sounds');
  if (c.merch) pool.push('Band sells 400 hoodies, plays one song');
  if (c.van) pool.push('Van starts first time. Band suspicious');
  if (c.qc) pool.push('Guitarist scrolls presets for six hours, returns to the first one');
  if (c.studio) pool.push('Snare drum sounds “almost right”, says man, day 12');
  if (c.label) pool.push('Label loves album, asks for a different one');
  if (c.viking) pool.push('Longship gets parking ticket. Ticket gets axe', 'Vikings rate hotel: “burned nicely”');
  if (c.dino) pool.push('T-rex praised for guitar solo, plays only the high strings', 'Time machine late');
  if (c.kraken) pool.push('Kraken signs eight autographs at once', 'Drummer sees kraken practise. Drummer lies down');
  if (s.heroes.includes('sharkas')) pool.push('Cemetery reports 40 missing. All had wristbands');
  if (s.lucky > 4) pool.push('Band wins lottery, spends it on cables');
  if (s.gear.includes('drum1')) pool.push('Drummer from Oddmeter counts to four, stops at three, starts at seven');
  if (strings(s) >= 8) pool.push('Guitar now officially a fence');
  const guitars = lineup(s).length; if (guitars >= 3) pool.push(`Band now has ${guitars} guitarists. Bassist still “on the way”`);
  if (s.rescues) pool.push('Aliens describe human music: “too short, more solos”');
  if (s.quiet) pool.push('Band admits nobody read page 214');
  if (s.tours > 1) pool.push(`Farewell tour ${s.tours - 1} ends. Farewell tour ${s.tours} on sale Friday`);
  if (owned(s) > 200) pool.push('Catering asks how many. Is told. Leaves');
  if (rankOf(s) >= 8) pool.push('Children now named after riffs');
  return pickOne(pool);
}

// People with an offer. One small detail decides whether doing it is the right call,
// so it pays to read. Most questions have a twin with the other answer.
// asks: [what they say, is doing it right?, if you were right, if you were wrong]
export const OFFERS = [
  { name: 'Promoter', icon: 'fest', yes: 'Play it', no: 'No thanks', asks: [
    ['Play my festival! You get paid in exposure.', 0, 'You can’t eat exposure.', 'Paid in exposure. It bounced.'],
    ['Play my festival! Real money, hot food, clean towels.', 1, 'Even the towels were great.', 'They booked a DJ. The DJ got your towels.'],
    ['Play at noon, behind the toilets?', 0, 'Nobody has found that stage yet.', 'Your fans held their breath. Literally.'],
    ['Play at midnight, right after the fireworks?', 1, 'People still think you were the fireworks.', 'A magician took the slot. The rabbit was good.']] },
  { name: 'Neighbour', icon: 'ear', yes: 'Turn it down', no: 'Louder', asks: [
    ['Turn it down! It’s two in the afternoon!', 0, 'The neighbour air-drums now.', 'A quiet metal band. Fans checked their ears.'],
    ['Five quiet minutes? The baby just fell asleep.', 1, 'The baby’s first word was “riff”.', 'The baby out-screamed your singer.'],
    ['Turn it down! My tomatoes are headbanging!', 0, 'The tomatoes joined the fan club.', 'The tomatoes are bored. So are your fans.'],
    ['One quiet minute? I’m defusing a bomb in here.', 1, 'It was the red wire. They bought a shirt.', 'They jumped. So did the house.']] },
  { name: 'Record Exec', icon: 'label', yes: 'Sign', no: 'Walk away', asks: [
    ['Sign here. Don’t worry about page 214.', 0, 'Page 214 wanted your cat.', 'Page 214 owns your cat now.'],
    ['Sign here. One page, and you keep your songs.', 1, 'A fair deal. Lawyers are confused.', 'A jazz trio signed it. They own a boat now.'],
    ['Sign here and you’re famous by Friday! Which Friday? Shh.', 0, 'It was a Friday in 2071.', 'See you on Friday. In 2071.'],
    ['Sign here. You get paid, and nobody touches the solos.', 1, 'Even the solos got a raise.', 'A ringtone got your deal.']] },
  { name: 'Health & Safety', icon: 'smoke', yes: 'Put it out', no: 'Let it burn', asks: [
    ['There’s a fire. It’s not on your list.', 1, 'It was somebody’s toast.', 'The drum kit is charcoal now.'],
    ['There’s a fire. It’s on your list: “big fire”.', 0, 'Health & Safety took a selfie.', 'You put out your own show.'],
    ['The smoke machine is smoking. It’s switched on.', 0, 'That’s its whole job.', 'You watered a smoke machine. It quit.'],
    ['The smoke machine is smoking. It isn’t plugged in.', 1, 'You saved the stage and a sandwich.', 'Great smoke. No stage.']] },
  { name: 'Pyro Technician', icon: 'fire', yes: 'More fire', no: 'No fire', asks: [
    ['More fire? The roof is made of straw.', 0, 'The roof thanks you.', 'There was a roof.'],
    ['More fire? We’re outside and it’s raining.', 1, 'Warm fans. Dry socks. Best show ever.', 'Cold, wet fans went home.'],
    ['More fire? The singer’s beard is right there.', 0, 'The beard lives to growl again.', 'It was a fine beard. It went quickly.'],
    ['More fire? The front row brought marshmallows.', 1, 'Crunchy outside, heavy inside.', '4,000 cold marshmallows. Nobody sang.']] },
  { name: 'Van Driver', icon: 'van', yes: 'Take it', no: 'Drive around', asks: [
    ['Shortcut over the frozen lake? It’s July.', 0, 'The lake was very wet.', 'The van is a submarine now.'],
    ['Shortcut? New road, no lake.', 1, 'Early for soundcheck. A world first.', 'So late that the support act headlined.'],
    ['Shortcut through the car wash? The roof is open.', 0, 'Dry amps, dirty van. As it should be.', 'Very clean amps. Very dead amps.'],
    ['Shortcut through the car wash? Everything’s shut.', 1, 'The van was white all along.', 'The van got a ticket for being a swamp.']] },
  { name: 'Merch Seller', icon: 'merch', yes: 'Order them', no: 'Skip it', asks: [
    ['500 wool hoodies for the desert show?', 0, 'It was 45 degrees. The cactus agrees.', 'It was 45 degrees. A cactus bought one.'],
    ['500 wool hoodies for the show in Norway?', 1, 'Sold out before the doors opened.', 'Frozen fans can’t clap.'],
    ['500 white shirts for the mud festival?', 0, 'White lasts four minutes out there.', 'They were white for four minutes.'],
    ['500 black shirts for the mud festival?', 1, 'Nobody can see the mud. Genius.', 'Fans bought bin bags instead.']] },
  { name: 'The Algorithm', icon: 'list', yes: 'Do it', no: 'Never', asks: [
    ['Cut your 11-minute song to nine seconds?', 0, 'Fans heard all 11 minutes. Twice.', 'It was only the count-in.'],
    ['Put your 11-minute song on a huge playlist, uncut?', 1, 'People missed their bus stops for it.', 'They played whale sounds instead.'],
    ['Rename your song “Rain Sounds for Babies”?', 0, 'Babies everywhere sleep on.', '4,000 babies are awake. So are the parents.'],
    ['Put your song on “Music for Lifting Cars”?', 1, 'Eleven cars are in the air right now.', 'They used a flute. The cars stayed down.']] },
  { name: 'Airline Desk', icon: 'tour', yes: 'OK', no: 'No way', asks: [
    ['Your guitar can fly with the heavy bags.', 0, 'The guitar got the window seat.', 'It came back as two guitars.'],
    ['Your guitar gets its own seat. For free.', 1, 'The guitar had the fish.', 'It flew with the bags. It’s a ukulele now.'],
    ['We found your drummer a seat. It’s on the wing.', 0, 'The drummer sat inside. And tapped.', 'The drummer landed an hour before you.'],
    ['We found your drummer a seat. It’s in first class.', 1, 'Nine hours of tapping on a silver tray.', 'A poodle got it. And the tray.']] },
  { name: 'Man With a Coin', icon: 'pick', yes: 'Deal', no: 'No deal', asks: [
    ['Put your fans in MoshCoin! It only goes up!', 0, 'It went up, then away. Your fans stayed.', 'It went up, then away. With your fans.'],
    ['My two fans for your one broken cable?', 1, 'One of them can drive.', 'You still own nine broken cables.'],
    ['Heads I win, tails you lose. Fair, right?', 0, 'You noticed. He needs a new coin.', 'It was tails. You lost.'],
    ['Heads you win, tails we try again. Fair, right?', 1, 'Heads, after 41 tries. You won a goat.', 'It was heads. Somebody else has your goat.']] },
  { name: 'Your Mum', icon: 'mum', yes: 'OK, Mum', no: 'Mum, no', asks: [
    ['Shall I put your school photos on the band page?', 0, 'The bowl haircut stays secret.', 'The bowl haircut has its own fan club.'],
    ['I made soup for the whole crew. Five minutes?', 1, 'The crew cried. Then worked twice as hard.', 'The singer fainted on the high note.'],
    ['Shall I iron your leather trousers?', 0, 'The trousers live.', 'They’re a wallet now.'],
    ['Shall I sell the tickets? Nobody says no to me.', 1, 'Sold out. Even the neighbour came.', 'The roadies ate the tickets.']] },
  { name: 'Sound Engineer', icon: 'studio', yes: 'Turn it up', no: 'Leave it', asks: [
    ['Nobody can hear the bass. Turn it up?', 1, 'The bassist was heard. There were tears.', 'The bassist went home. Nobody noticed.'],
    ['It’s past the red and something smells. Turn it up?', 0, 'It was the last good fuse. It lives.', 'It was the last good fuse.'],
    ['The singer can’t hear the singer. Turn the singer up?', 1, 'The singer found the note. It was hiding.', 'The singer sang another band’s song.'],
    ['The microphone is howling like a wolf. Turn it up?', 0, 'The wolf left.', 'Now there are real wolves.']] },
  { name: 'Manager', icon: 'tie', yes: 'Wear it', no: 'No', asks: [
    ['New look: white suits. Everybody smiles.', 0, 'Black it is. Again.', 'People thought you were the wedding band.'],
    ['New look: black shirts. But blacker.', 1, 'Fans can’t see you. They love it.', 'Somebody wore grey.'],
    ['Stage clothes: full armour. You play on a small boat.', 0, 'The armour sank alone.', 'You now play under a small boat.'],
    ['Stage clothes: full armour. You play in a castle.', 1, 'The castle wants you every summer.', 'They thought you were the plumbers.']] },
  { name: 'Guitar Tech', icon: 'string', yes: 'Do it', no: 'Leave it', asks: [
    ['New strings now? You’re on in ten seconds.', 0, 'Old strings. Fast show.', 'You opened the show with one string.'],
    ['New strings now? You’re on in an hour.', 1, 'The riff cuts like a knife.', 'A string snapped in the solo. Of course.'],
    ['Paint your guitar black? You’re on in four minutes.', 0, 'Dry hands. Loud show.', 'You and the guitar are one now. Literally.'],
    ['New battery for the pedal? The light is blinking.', 1, 'The pedal lived. So did the solo.', 'It died in the solo. It said “eep”.']] },
  { name: 'TV Host', icon: 'tape', yes: 'Go on TV', no: 'No thanks', asks: [
    ['Come on my show! But no guitars and no screaming.', 0, 'They booked a choir. It screamed.', 'You clapped for three minutes. Live.'],
    ['Come on my show! Full volume, whole band.', 1, 'The cameras are still shaking.', 'A cook took your slot. Only cheese got shredded.'],
    ['Come on my show! You get covered in slime. That’s all.', 0, 'The slime got its own show.', 'The slime had better reviews.'],
    ['Come on my show! Somebody else gets covered in slime.', 1, 'You played. The mayor got slimed.', 'A pop star played. The slime missed.']] },
  { name: 'Lawyer', icon: 'scales', yes: 'Sue', no: 'Let it go', asks: [
    ['A band stole your riff! All three notes! Sue?', 0, 'You got them from Birmingham anyway.', 'The judge is from Birmingham.'],
    ['A shop spells your name wrong on its shirts. Sue?', 1, 'The real shirts sold out.', 'Your fans now follow “Kevin Following”.'],
    ['A blackbird sings your riff every morning. Sue?', 0, 'It opens for you now. At five a.m.', 'The bird had a better lawyer.'],
    ['A car advert plays your song. Nobody asked you. Sue?', 1, 'You won. The van has heated seats.', 'They used the next song, too.']] },
  { name: 'Gatekeeper', icon: 'horns', yes: 'Sure', no: 'Ignore', asks: [
    ['Prove you’re metal. Name 40 drummers.', 0, 'Still waiting. It’s very peaceful.', 'You got 39. Your own drummer left.'],
    ['I only like the demo. Can I buy ten?', 1, 'Sold ten. They hate nine of them.', 'They bought ten of another band’s demo.'],
    ['Take off that shirt. You weren’t there in 1983.', 0, 'You kept it on. It looks great.', 'You played in a towel.'],
    ['I have a spare ticket for a kid’s first show. OK?', 1, 'The kid lost a shoe and found a hobby.', 'The kid went to see a magician instead.']] },
  { name: 'Drummer', icon: 'drums', yes: 'Go', no: 'Not now', asks: [
    ['Drum solo? The bar closes in two minutes.', 0, 'Everyone got a drink and came back.', 'A great solo. The hall was empty.'],
    ['Drum solo? The guitar amp needs five minutes.', 1, 'Nobody noticed the amp.', 'Five minutes of the singer telling jokes.'],
    ['Can I add a cymbal? There are only 40.', 0, '40 was enough. The stage agrees.', 'The stage gave up. Very brightly.'],
    ['Can I oil my pedal? It squeaks on every beat.', 1, 'So that’s what silence sounds like.', 'The squeak got the best review.']] },
  { name: 'Video Director', icon: 'moon', yes: 'Film it', no: 'No', asks: [
    ['A dry forest and 300 candles. What could go wrong?', 0, 'You filmed it in a fridge. Very cold.', 'The forest is a field now.'],
    ['A forest at night, in deep snow. Zero candles.', 1, 'The darkest video ever. Nobody can see it.', 'You filmed it in a kitchen. The toaster got fan mail.'],
    ['You walk away slowly from an explosion. A real one.', 0, 'You filmed a candle. It looked huge.', 'You walked slowly. The explosion didn’t.'],
    ['You walk away slowly from an explosion. A drawn one.', 1, 'Everyone still has eyebrows.', 'You walked away from a small dog. Fast.']] },
  { name: 'Journalist', icon: 'umlaut', yes: 'Answer', no: 'No comment', asks: [
    ['Which of your fans do you like least?', 0, 'Headline: “Band likes everyone”.', 'They all think it’s them.'],
    ['What do you love about your fans?', 1, 'They framed it.', 'Headline: “Band can’t think of anything”.'],
    ['Who writes the songs? Only one name, please.', 0, 'The band still talks to each other.', 'You said “me”. The band stood behind you.'],
    ['Who writes the songs? You can name everybody.', 1, 'Five happy people. One long quote.', 'They wrote “nobody”. The bassist believes it.']] },
  { name: 'Support Band', icon: 'pedal', yes: 'Sure', no: 'Sorry, no', asks: [
    ['Can we play our whole album first? It’s 71 songs.', 0, 'You started on the same day. Luxury.', 'It’s Tuesday. They’re on song 40.'],
    ['Can we borrow your spare amp?', 1, 'They thank you at every show now.', 'They played through a radio. And won.'],
    ['Can we play your biggest song before you do?', 0, 'You played it. It’s yours. Good.', 'Everybody clapped. Then they went home.'],
    ['Can we watch you from the side of the stage?', 1, 'They took notes. One of them fainted.', 'They watched another band. Now they sound like it.']] },
  { name: 'Alien', icon: 'ufo', yes: 'Deal', no: 'No deal', asks: [
    ['Twelve space fans for your drummer?', 0, 'The drummer was touched. Still late.', 'Space fans have no ears.'],
    ['Your amp landed on our roof. Want it back?', 1, 'It goes to 12 now.', 'Space is louder than you now.'],
    ['We’ll improve your ears. You only need one.', 0, 'Two ears. Twice the riff.', 'You hear half of everything now.'],
    ['Play on our planet! You’re home before you left.', 1, 'Nine moons, ten encores, back for lunch.', 'They booked the whales.']] },
  { name: 'Tattoo Artist', icon: 'ink', yes: 'Ink it', no: 'No ink', asks: [
    ['The band’s name, on your back. I spell by ear.', 0, 'Your back has a clean record.', 'Your back says “Quilt Swallowing”.'],
    ['The band’s name, on my back. You spell it.', 1, 'The best poster in town. It walks.', 'They got a dolphin. A sad one.'],
    ['A skull on your picking hand? You’re on in five minutes.', 0, 'The skull can wait. It has time.', 'You played with one elbow.'],
    ['A skull on your picking hand? You’re free all month.', 1, 'It headbangs when you play.', 'Somebody else got your skull.']] },
  { name: 'Tour Doctor', icon: 'doctor', yes: 'Yes, doctor', no: 'I’m fine', asks: [
    ['Your neck went all the way round. Ten minutes’ rest?', 1, 'It turns both ways again.', 'You’re facing the drummer. For good.'],
    ['Your neck is perfect. Six weeks’ rest?', 0, 'It was perfect. You played.', 'You saw 300 films. Fans saw another band.'],
    ['These earplugs cost peanuts. Want them?', 1, 'You’ll still hear encores at ninety.', 'What? WHAT?'],
    ['These earplugs are peanuts. Want them?', 0, 'You had ears and a snack.', 'There’s a squirrel in your ear.']] },
  { name: 'Wizard', icon: 'wizard', yes: 'Cast it', no: 'No magic', asks: [
    ['I can make your guitar invisible!', 0, 'You can still find your guitar.', 'It’s here somewhere. Probably.'],
    ['I can make your bassist visible!', 1, 'So that’s who that is.', 'Something waved at you. You walked past.'],
    ['I can double your fans! Half will be geese.', 0, 'No geese. Fewer bites.', 'The geese hate ballads. They said so.'],
    ['I can stop the rain! It costs one sock.', 1, 'Sunshine and one cold foot. Worth it.', 'Everyone’s wet. You have both socks.']] },
  { name: 'Goat', icon: 'goat', yes: 'Let it', no: 'Shoo', asks: [
    ['Baaa. (It wants to eat your contract.)', 1, 'Page 214 is gone. Good goat.', 'You still have page 214.'],
    ['Baaa. (It wants to eat the setlist.)', 0, 'You know what comes next. Rare.', 'You played the same song 14 times.'],
    ['Baaa. (It wants to stand on an amp.)', 1, 'Album cover of the year.', 'It joined a folk band.'],
    ['Baaa. (It wants to stand on the drummer.)', 0, 'Drummer 1, goat 0.', 'It’s the drummer now.']] },
  { name: 'Dentist', icon: 'tooth', yes: 'Open wide', no: 'Not today', asks: [
    ['Gold teeth for the whole band? It’s on me.', 1, 'Your smile needs its own lighting.', 'A pirate has your teeth now.'],
    ['Gold teeth for the whole band? It costs one van.', 0, 'Plain teeth. Four wheels.', 'Lovely smiles. You walked to Berlin.'],
    ['A check-up? You’re free until eight.', 1, 'No holes. Keep growling.', 'Toothache in the quiet part. It got loud.'],
    ['A check-up? You’re on stage right now.', 0, 'The dentist waited. And moshed.', 'You sang “aaah” for ten minutes.']] },
  { name: 'Librarian', icon: 'book', yes: 'Be quiet', no: 'Be loud', asks: [
    ['Shh! This is a library.', 1, 'You whispered a whole set. They wept.', 'They threw books. Hardcovers.'],
    ['Shh! I’m reading. At your concert.', 0, 'The book was about you anyway.', 'You played for one reader. Three stars.']] },
  { name: 'Delivery Driver', icon: 'parcel', yes: 'Open it', no: 'Send it back', asks: [
    ['A parcel for you. It’s ticking.', 0, 'It was a metronome. The drummer is safe.', 'It was a metronome. The drummer wept.'],
    ['A parcel for you. It smells of cake.', 1, 'It was cake. From Mum.', 'Somebody in Leeds ate your cake.'],
    ['A parcel for you. It’s snoring.', 0, 'It was a fan. They’re home again.', 'It was a fan. They live in the van now.'],
    ['A parcel for you. It says “strings”.', 1, 'It was strings. What a day.', 'You played the encore on a rubber band.']] },
  { name: 'Cook', icon: 'pot', yes: 'Eat it', no: 'Not hungry', asks: [
    ['Chilli for the crew! It ate the spoon.', 0, 'You had toast. You’re alive.', 'You sang so high that dogs came.'],
    ['Chilli for the crew! Grandma’s recipe.', 1, 'Grandma is on the guest list for life.', 'You rhymed “doom” with “food”.'],
    ['Sushi! I found it in the van.', 0, 'Nobody was ill. A new record.', 'Nobody remembers Belgium.'],
    ['Pizza! I found it in the oven.', 1, 'Hot, round, gone.', 'The drummer ate five and missed three songs.']] },
  { name: 'Weather Forecaster', icon: 'cloud', yes: 'Play on', no: 'Wait', asks: [
    ['Lightning! You’re on a metal roof.', 0, 'The roof did a solo without you.', 'Your hair got a standing ovation.'],
    ['Lightning! You’re in a cellar.', 1, 'Nobody noticed. It was louder inside.', 'You waited for the rain to stop. In a cellar.'],
    ['It’s raining frogs! Your stage has a roof.', 1, 'Some of the frogs could sing.', 'The frogs played your slot.'],
    ['It’s raining frogs! Your stage has no roof.', 0, 'Dry band. Happy frogs.', 'There’s a frog in every amp now.']] },
  { name: 'Ghost', icon: 'ghost', yes: 'Sure', no: 'Go away', asks: [
    ['I’ve haunted this hall since 1987. Can I sing one?', 1, 'It went through the crowd. Literally.', 'It’s in your van now. It hums.'],
    ['I’ve haunted this hall since 1987. Can I read my poems?', 0, 'It read them to the cleaners. They left.', 'There were 1,987 poems.'],
    ['Can I do the spooky bit? I’m a real ghost.', 1, 'Best effect of the tour. It was free.', 'You used a bed sheet. With flowers on it.'],
    ['Can I live inside your bassist?', 0, 'The bassist is still empty. As usual.', 'The bassist speaks Latin now. Backwards.']] },
  { name: 'Bassist', icon: 'bass', yes: 'Go on', no: 'Not now', asks: [
    ['Can I have a solo? It’s one note. For nine minutes.', 0, 'Maybe at the next show.', 'It was a good note. For one minute.'],
    ['Can I have a solo? I’ve waited eleven years.', 1, 'Grown adults cried. One was the bassist.', 'Make that twelve years.'],
    ['Can I stand in the light tonight?', 1, 'Fans met a new band member.', 'Fans still think the bass is a recording.'],
    ['Can I stand on the light tonight?', 0, 'The light works. So do the knees.', 'It was hot. It was a short dance.']] },
  { name: 'Singer', icon: 'mic', yes: 'Do it', no: 'Please don’t', asks: [
    ['Shall I jump into the crowd? Their hands are up.', 1, 'Caught by 40 hands and one mum.', 'They waited. Their arms fell asleep.'],
    ['Shall I jump into the crowd? They’ve gone for a drink.', 0, 'The floor is grateful.', 'Only the floor caught the singer.'],
    ['Shall I talk between the songs? One sentence.', 1, '“This one’s heavy.” They went wild.', 'Silence. Somebody coughed.'],
    ['Shall I talk between the songs? I brought slides.', 0, 'The slides stay in the van.', 'Slide 40 was about the van.']] },
  { name: 'Bank Clerk', icon: 'coin', yes: 'Borrow', no: 'No thanks', asks: [
    ['Money for a bigger van? You pay it back. That’s all.', 1, 'The drummer has a seat now. A whole one.', 'The drummer still travels on the roof.'],
    ['Money for a bigger van? You pay it back in knees.', 0, 'You can still kneel for the solo.', 'Big van. Nobody can climb in.']] },
  { name: 'Bat', icon: 'bat', yes: 'Let it stay', no: 'Open a window', asks: [
    ['Squeak! (One bat in the lights. It looks happy.)', 1, 'It runs the lights now. They’re better.', 'It left. It took a light with it.'],
    ['Squeak! (800 bats in the lights. They look hungry.)', 0, 'They’re eating outside. Good table.', 'They ate the snacks, the cables and a hat.']] },
  { name: 'Superfan', icon: 'skull', yes: 'Of course', no: 'Sorry, no', asks: [
    ['Can I come backstage? For a minute?', 1, 'They fixed the amp. And the van.', 'They follow a harp trio now.'],
    ['Can I come backstage? For a month?', 0, 'They waved from the car park. All night.', 'They sleep in the drum case. They bite.'],
    ['Sign my plaster cast? I broke it in your pit.', 1, 'They broke the other arm to get one more.', 'Somebody else signed it. It says “Kevin”.'],
    ['Sign my exam? My teacher thinks you’re my parent.', 0, 'They had to study. It worked.', 'You have to go to parents’ evening now.']] },
  { name: 'Roadie', icon: 'qc', yes: 'Do it', no: 'Wait', asks: [
    ['This cable is on fire. Shall I pull it out?', 1, 'Fire out. Show on.', 'The fire learned the second verse.'],
    ['No idea what this cable does. Shall I pull it out?', 0, 'It was holding up the lights.', 'It was holding up the lights.'],
    ['I’ll carry the amps. One at a time, OK?', 1, 'Slow. Boring. Nothing broke.', 'You carried them. You play lying down now.'],
    ['I’ll carry the amps. All eight at once, OK?', 0, 'Eight trips. Ten toes.', 'One trip. Six toes.']] },
  { name: 'Make-up Artist', icon: 'paint', yes: 'Paint me', no: 'No paint', asks: [
    ['Corpse paint that lasts all night?', 1, 'You look dead. Wonderful.', 'Everyone could see your holiday tan.'],
    ['Corpse paint that lasts all year?', 0, 'Your passport photo is safe.', 'In your passport photo you’re a panda.']] },
  { name: 'Scientist', icon: 'flask', yes: 'Let’s go', no: 'Stop', asks: [
    ['We built the loudest amp ever. Stand in front of it?', 0, 'A scarecrow did. It’s in Norway now.', 'You’re in Norway now.'],
    ['We built the loudest amp ever. Play through it?', 1, 'Norway clapped. You were in Spain.', 'Someone put a flute through it. Norway cried.']] },
  { name: 'Viking', icon: 'viking', yes: 'I’m coming', no: 'I’m busy', asks: [
    ['Join our feast! We have mead, a hall and a stage.', 1, 'They sang so loudly that Odin looked up.', 'They sang without you. It rhymed.'],
    ['Join our raid! We row at four in the morning.', 0, 'You slept. They came back with nine cows.', 'You own nine cows. They hate soundchecks.']] },
  { name: 'Time Traveller', icon: 'dino', yes: 'Get in', no: 'Stay here', asks: [
    ['Come to Birmingham in 1970! Something heavy begins.', 1, 'You stood in the front row. It rained.', 'You missed it. Twice.'],
    ['Come to the last day of the dinosaurs! Front row!', 0, 'You got a postcard. It’s very bright.', 'Great light show. Short.']] },
  { name: 'Sea Captain', icon: 'kraken', yes: 'Sail', no: 'Stay on land', asks: [
    ['Play on my ship! It has never sunk.', 1, 'Smooth sea. Only the singer was green.', 'The seagulls took your slot.'],
    ['Play on my ship! It has only sunk once.', 0, 'It has sunk twice now. Without you.', 'It has sunk twice now.']] },
  { name: 'Choir Leader', icon: 'choir', yes: 'Let them sing', no: 'No choir', asks: [
    ['40 monks want to sing on your record. They’re great.', 1, 'Goosebumps. Even on the goose.', 'They sang for a yoghurt. It won awards.'],
    ['40 monks want to sing on your record. They’ve sworn silence.', 0, 'They bowed. Very quietly.', 'Track four is nine minutes of breathing.']] },
  { name: 'Comment Section', icon: 'chat', yes: 'Reply', no: 'Scroll on', asks: [
    ['“Their old stuff was better.” You have one song.', 0, 'They came to the show. They sang along.', 'You argued until Tuesday. The show was Monday.'],
    ['“Where can I buy a ticket?”', 1, 'They brought eleven friends.', 'They bought a ticket for the zoo.'],
    ['“My grandma plays this riff faster. Here’s a video.”', 1, 'Grandma joined for the encore.', 'Grandma has her own band now.'],
    ['“fake. nobody can play that. fake.”', 0, 'The nicest thing anyone has said.', 'You played it live for them. They blinked.']] },
  { name: 'Landlord', icon: 'beast', yes: 'Rent it', no: 'No', asks: [
    ['A practice room, very cheap! It’s above a library.', 0, 'The library sent a card. Quietly.', 'You practised by blinking.'],
    ['A practice room, very cheap! It’s under a motorway.', 1, 'Trucks honk on the beat now.', 'A harp club took it. The trucks are bored.']] },
  { name: 'Museum', icon: 'cup', yes: 'Give it', no: 'Keep it', asks: [
    ['Can we have your broken string?', 1, 'It hangs next to a king’s spoon.', 'They hung up a mop. People love it.'],
    ['Can we have your only guitar?', 0, 'You have a guitar and a show.', 'You can visit it on Sundays.']] },
  { name: 'Cat', icon: 'cat', yes: 'Let it sleep', no: 'Wake it', asks: [
    ['Purr. (It’s asleep on your spare amp.)', 1, 'The spare amp purrs now.', 'You have a scratch on every finger.'],
    ['Purr. (It’s asleep on your mute pedal.)', 0, 'It moved. It will remember this.', 'You played nine silent songs. The cat approved.']] },
  { name: 'Fortune Teller', icon: 'dice', yes: 'Believe it', no: 'Laugh', asks: [
    ['The cards say: pack a spare string.', 1, 'It snapped. You smiled.', 'It snapped. The cards smiled.'],
    ['The cards say: hand me your wallet.', 0, 'The cards looked disappointed.', 'The cards went shopping.']] },
];

// A short name for each question, so a save can remember which ones you have had.
export const idOf = (text) => { let h = 5381; for (const c of text) h = (h * 33 + c.codePointAt(0)) % 4294967291; return h.toString(36); };
export const CLASSICS = OFFERS.slice(0, 22).flatMap((who) => who.asks.slice(0, 2).map((a) => idOf(a[0])));

export const YELLS = ['SLAYER!', 'SLAYER!!', 'ONE MORE SONG', 'PLAY THE DEMO', 'I LOVE YOU', 'MY NECK', 'WHERE’S THE BASS', 'YEEEAAAH', 'WALL OF DEATH!', 'THAT’S MY DENTIST', 'I LOST A SHOE', 'FREEBIRD!'];

// Headlines, interruptions and things people shout.

import { short, owned, strings, lineup, rankOf } from './economy.js?v=27';

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// Every line has a picture, and the words between * * get a colour.
export const plain = (words) => words.replaceAll('*', '');

const ANY = [
  ['bass', 'Bassist *audible* for first time. Investigation under way'],
  ['merch', 'Fan wears band shirt to *that band’s concert*. Arrested'],
  ['ear', 'Man says “I like *all kinds of music*”. He does *not*'],
  ['mic', 'Study: *100%* of sound checks are the word “*check*”'],
  ['drums', 'Town rings bells as local drummer *arrives on time*'],
  ['chat', '*Genre argument* enters ninth year. Nobody remembers *the band*'],
  ['string', 'Guitarist tunes for *40 minutes*, plays *two chords*'],
  ['merch', '*Black* T-shirts sold out in *black*'],
  ['paint', 'Man in *corpse paint* still waiting for his *coffee order*'],
  ['mic', 'Support band thanks headliner. Headliner asks *who they are*'],
  ['book', 'Setlist found: it just says “*the heavy one*” eleven times'],
  ['doctor', '*Neck pain* now recognised as *a hobby*'],
  ['parcel', '*Vinyl collector* finally *opens one*'],
  ['mic', 'Singer reveals *the lyrics*. Fans ask for *the growl* back'],
  ['flask', 'Scientists find *sub-sub-genre*. Only member *has left*'],
  ['scales', '*Triplets* banned in *three* villages'],
  ['string', 'Guitar shop bans *one riff*. Then another. Then *guitars*'],
  ['pick', 'Man finds lost pick. Loses it again *while celebrating*'],
  ['pit', '*Mosh pit* elects *a mayor*'],
  ['smoke', 'Local *fog* refuses to work *for free*'],
  ['horns', '*Tall fan* stands in front again. Row two last saw a band in *2009*'],
  ['ear', '*Earplug* found in ear, *three concerts* later'],
  ['fest', 'Cover band becomes better than original. Original covers *cover band*'],
  ['chat', 'Rehearsal ends early: somebody mentioned *jazz*'],
  ['tape', 'Bootleg found: 90 minutes of a man shouting “*louder*”'],
  ['skull', '*Church bell* joins band, tunes *down to C*'],
  ['vest', '*Leather jacket* survives *third owner*'],
  ['studio', 'Sound engineer *smiles* for the first time since *1994*'],
  ['stick', '*Blast beat* mistaken for *helicopter*, waved in to land'],
  ['cloud', '*Wind machine* blames *hair*'],
];
const BY_BAND = {
  garage: [['ear', 'Neighbour buys *earplugs*, then a house *further away*'], ['van', 'Band practice cancelled: *Mum* needs *the car out*'], ['studio', 'Garage band discovers reverb is *just the garage*']],
  orphic: [['saad', 'Orphic plays *one slow note*. Guitarist fits *96* in before the next'], ['ghost', 'Fan asks about *Orpheus*. Orphic plays “*No Orpheus*”'], ['cat', 'Voyager lost in forest. Refuses to ask *the cats*'], ['mum', 'First Orphic show: nobody claps louder than *Mum*']],
  btbam: [['chat', 'Hotel guest opens wrong door, finds *polka*'], ['dice', 'Song changes genre *mid-word*'], ['book', 'Room *7/8* has no bed, only a *bridge section*']],
  immortal: [['cloud', '*Winter* extended by *popular demand*'], ['paint', 'Man walks *sideways* through snow, looks *incredible*'], ['paint', 'Forest photo shoot enters week three. *One smile*, deleted at once']],
  devin: [['pot', '*Coffee* asks for a *writing credit*'], ['smoke', '*Wall of sound* needs *planning permission*'], ['horns', 'Crowd *hugged* so loudly that *windows broke*']],
  meshuggah: [['horns', 'Fan nods on *the one*. There is no *one*'], ['stick', '*Metronome* files a *complaint*'], ['drums', 'Audience claps along. *All 5,000* at *different times*']],
  opeth: [['mic', '*Growler* asks politely for *candles*'], ['ear', 'Quiet part so quiet a man was heard *regretting nachos*'], ['moon', '*Moon* requests *softer* second half']],
  gojira: [['pit', '*Whale* joins mosh pit, *wins*'], ['horns', '*Mountain* nods along'], ['kraken', '*Ocean* asks for *one more song*']],
  dream: [['tour', 'Encore begins in *winter*, ends in *spring*'], ['string', 'Fan learns *one bar* of solo, *retires proud*'], ['parcel', 'Song ends. *Baby* born during it *waves goodbye*']],
  megadeth: [['scales', 'Riff breaks *speed limit*, released with *a warning*'], ['mic', '*Snarl* heard from *two counties* away'], ['fire', 'Solo ends before audience notices it *began*']],
  a7x: [['bat', '*Bats* unionise'], ['fest', '*Castle* rented for *one photo*'], ['skull', '*Sunglasses* worn indoors, at night, *underground*']],
  maiden: [['bass', 'Bassist *gallops* past *a horse*'], ['tour', '*Pilot* asks passengers to *scream for him*'], ['fest', '*Pyramid* added to stage. *Egypt* asks for it back']],
  sabbath: [['cloud', 'Crowd cheers as *rain* starts and *a bell* rings'], ['string', '*Three notes* still *enough*'], ['smoke', '*Fog* cancelled due to *heavier fog*']],
  metallica: [['chat', 'Everybody’s *uncle* knows *this one*'], ['drums', '*Snare drum* discussed *again*'], ['fest', 'Stadium full. *Second stadium* full of people *listening to the first*']],
  doomsday: [['fire', 'The *apocalypse* is *sold out*. There is a *waiting list*'], ['skull', '*World ends*, comes back for *one encore*'], ['viking', '*Horsemen* complain about *parking*. The van took *all five spaces*']],
  mafium: [['horns', '*Metallica* asks for a photo. *Octopus* blinks first'], ['ufo', 'mafium sells out *the sky*'], ['coin', 'mafium returns to first venue, pays *museum entry*']],
};
export function headline(s, band) {
  const pool = [...ANY, ...(BY_BAND[band] || []), ...(BY_BAND[band] || [])]; const c = s.crew;
  if (c.mum) pool.push(['mum', 'Mum shares song. *Aunties* ask when it *starts*']);
  if (c.list) pool.push(['list', `Band earns *${short(Math.max(1, c.list) * 0.003)} euros* from streaming, splits it *five ways*`], ['list', 'Algorithm suggests your band to a man who only wanted *rain sounds*']);
  if (c.merch) pool.push(['merch', 'Band sells *400 hoodies*, plays *one song*']);
  if (c.van) pool.push(['van', 'Van starts *first time*. Band checks it’s *the right van*']);
  if (c.qc) pool.push(['qc', 'Guitarist scrolls presets for *six hours*, returns to *the first one*']);
  if (c.studio) pool.push(['studio', 'Snare drum sounds “*almost right*”, says man, *day 12*']);
  if (c.label) pool.push(['label', 'Label *loves* album, asks for *a different one*']);
  if (c.viking) pool.push(['viking', 'Longship gets *parking ticket*. Ticket gets *axe*'], ['viking', 'Vikings rate hotel: “*burned nicely*”']);
  if (c.dino) pool.push(['dino', '*T-rex* praised for guitar solo, plays only *the high strings*'], ['dino', '*Time machine* late']);
  if (c.kraken) pool.push(['kraken', 'Kraken signs *eight autographs* at once'], ['kraken', 'Drummer watches *kraken* practise, goes for *a long walk*']);
  if (s.heroes.includes('sharkas')) pool.push(['sharkas', 'Cemetery reports *60 missing*, all with *wristbands*']);
  if (s.lucky > 4) pool.push(['clover', 'Band wins lottery, spends it on *cables*']);
  if (s.gear.includes('drum1')) pool.push(['drums', 'Drummer from *Oddmeter* counts to four, stops at *three*, starts at *seven*']);
  if (strings(s) >= 8) pool.push(['string', 'Council says guitar counts as *a fence*']);
  const guitars = lineup(s).length; if (guitars >= 3) pool.push(['bass', `Band hires guitarist *number ${guitars}*. Bassist still “*on the way*”`]);
  if (s.rescues) pool.push(['ufo', 'Aliens describe human music: “*too short*, more *solos*”']);
  if (s.quiet) pool.push(['book', 'Band admits nobody read *page 214*']);
  if (s.tours > 1) pool.push(['tour', `Farewell tour *${s.tours - 1}* ends. Farewell tour *${s.tours}* on sale Friday`]);
  if (owned(s) > 200) pool.push(['pot', 'Catering asks *how many*, then asks for *a chair*']);
  if (rankOf(s) >= 8) pool.push(['parcel', 'Three *babies* named after *riffs* this week']);
  return pickOne(pool);
}

// What else there is to say about somebody you hire, after the line in economy.js.
export const HIRED = {
  mum: ['Knitted a *backdrop* for the stage. The skull is wearing *a scarf*.', 'Asked the *bouncers* if they *eat enough*.', 'Told the whole choir you play “*the loud kind*”.'],
  tape: ['Sounds like a *wasp* in a *bucket*. Nine out of ten.', 'Side B is *Dad* looking for the *stop button*.', 'Limited to *66 copies*, and 60 are *in your room*.'],
  list: ['Filed under “*Dinner with Friends*”. Two friends *went home*.', 'Put you between a *whale song* and a *hair dryer*.', 'Someone played you 900 times. It was *a cat* on a *laptop*.'],
  merch: ['Black in S, black in M, and a *grey* one from *the wash*.', 'The *patch* costs more than *the ticket*, and both are *sold out*.', 'Sold a shirt to a man who was *already wearing it*.'],
  van: ['Does zero to sixty *by Thursday*.', 'Heated entirely by *the drummer*.', 'Its radio only gets *polka*. You know *a lot of polka* by now.'],
  qc: ['Has a preset called “*final*” and one called “*final2 REAL*”.', 'Updated itself *right before the solo*.', 'Fits a *wall of amps* in a backpack. Your back *sends flowers*.'],
  studio: ['The *coffee machine* has a *producer credit*.', 'Somebody said “*one last take*” *nine hours* ago.', 'The *click track* quit. It said the band *never listens*.'],
  label: ['Sent a *fruit basket*. It’s coming *off your royalties*.', 'Wants a *Christmas single* by Friday, in the middle of *July*.', 'Your *contract* is getting *a sequel*.'],
  fest: ['This year the *mud* has its own *stage time*.', 'Someone brought a *tent*. Someone else is *wearing it*.', '*€14* for a beer, but the *pit* is free.'],
  tour: ['Forty cities, *one pair of socks*.', 'You left the *keyboard player* in *Lisbon*. The show went fine.', 'Day 60: the *tour bus* has started *answering questions*.'],
  choir: ['The *triangle player* waited two hours and *nailed it*.', '*Eighty violins*, and the guitarist still *turned up*.', 'Their conductor waves a *drumstick* and *never hits anything*.'],
  volcano: ['Comes with a *fog machine* the size of *a mountain*.', 'Seats near the front are *warm*. The front is *gone*.', 'Did its own *soundcheck*, and the village *moved house*.'],
  moon: ['A *stage dive* takes *four minutes*.', '*Crowd surfers* land *on Thursday*.', 'Tuned down to *one sixth* of a *G*.'],
  hole: ['Somebody *leaned on it*. They’ll be back by *3021*.', '*Light* can’t escape it, but the *feedback* does.', 'Pulls in *fans* from *very far away*.'],
  viking: ['*Odin* is on the guest list. So are *both ravens*.', 'All the *mead* comes from *one goat*, who wants *ten percent*.', 'They *raised the roof*, then *rowed it home*.'],
  dino: ['A *T-rex* tried to *clap*. Everyone was *very kind about it*.', 'Your next album is already *a classic*. You still have to *write it*.', 'That *meteor* was *your encore*.'],
  kraken: ['Runs the *merch*, the *lights* and the *mixing desk*, and still *waves*.', 'Its *dressing room* is the *North Sea*.', 'Holds up *eight lighters* at once, and all eight are *lighthouses*.'],
};
// Said when a guitarist walks on for a solo.
export const WALKS_ON = {
  saad: ['Saad plays *left-handed*, so the neck comes from *the other side*. Duck!', 'The *green half* of Saad’s hair is already *four bars ahead*.', 'The band asked for *one slow note*. Saad heard *96*.', 'Every *goth* in town felt that, and *none of them* were invited.', '*Eyeliner* is running in the first *four rows*. Saad has started.'],
  sharkas: ['First the *sharkas* walks on, then you notice *Adam* under it.', 'Lantern on. Somewhere a graveyard is looking for *its shoes*.', 'The *hat* takes a bow, so Adam has to *follow it*.'],
  james: ['James is only going *down*. The next *upstroke* is due in *2041*.', '“*YEAH!*” says James, and the speakers *need a minute*.', 'James’s right arm arrived in *its own van*.'],
  john: ['John’s *beard* has already played *the first solo*.', 'Your speakers *counted the notes* and *handed in their notice*.', 'John is still *warm* from the warm-up. It was *in March*.'],
  devin: ['One man, *340 guitars* and one very tired *coffee machine*.', 'Devin is about to *hug* 5,000 people with *one chord*.', 'The *wall of sound* would like *a window*.'],
  clem: ['Clem takes *one breath*, and the front row *runs out of air*.', 'Clem holds a note so long that it gets *its own birthday*.', 'Every *dog* in town just asked for *the setlist*.'],
  bursheh: ['You can *hear the bassist*. Doctors are *on their way*.', 'Bursheh plays bass *and* sings, so the van has *one more seat*.', 'First the *beard* walks on. *Bursheh* is right behind it.'],
  qais: ['They let *the drummer* out front. Somebody *hold the stool*.', 'Qais counts to *four*. The building counts *its walls*.', 'All the *clocks* have stopped. They want to *see this*.'],
  mikael: ['Mikael whispers *a joke*. The back row laughs *on Tuesday*.', 'Sssh. *The bear* is *tuning*.', 'The *candles* know what’s coming and are *holding hands*.'],
};

// People with an offer. One small detail decides whether doing it is the right call,
// so it pays to read. Most questions have a twin with the other answer.
// asks: [what they say, is doing it right?, if you were right, if you were wrong]
export const OFFERS = [
  { name: 'Promoter', icon: 'fest', yes: 'Play it', no: 'No thanks', asks: [
    ['Play my festival! You get paid in exposure.', 0, 'You can’t eat exposure.', 'Your landlord doesn’t take exposure.'],
    ['Play my festival! Real money, hot food, clean towels.', 1, 'Even the towels were great.', 'They booked a DJ. The DJ got your towels.'],
    ['Play at noon, behind the toilets?', 0, 'Two bands went there and never came back.', 'Your fans held their breath for the whole set.'],
    ['Play at midnight, right after the fireworks?', 1, 'Half the crowd thought you were the fireworks.', 'A magician took the slot. The rabbit was good.']] },
  { name: 'Neighbour', icon: 'ear', yes: 'Turn it down', no: 'Louder', asks: [
    ['Turn it down! It’s two in the afternoon!', 0, 'The neighbour plays air drums at the window.', 'Fans checked their ears, then the exit.'],
    ['Five quiet minutes? The baby just fell asleep.', 1, 'The baby’s first word was “riff”.', 'The baby out-screamed your singer.'],
    ['Turn it down! My tomatoes are headbanging!', 0, 'The tomatoes joined the fan club.', 'Those tomatoes were your best fans.'],
    ['One quiet minute? I’m defusing a bomb in here.', 1, 'It was the red wire. They bought a shirt.', 'They jumped, and the house jumped with them.']] },
  { name: 'Record Exec', icon: 'label', yes: 'Sign', no: 'Walk away', asks: [
    ['Sign here. Don’t worry about page 214.', 0, 'Page 214 wanted your cat.', 'Page 214 says they own your cat.'],
    ['Sign here. One page, and you keep your songs.', 1, 'A fair deal. Three lawyers had to lie down.', 'A jazz trio signed it and bought a boat.'],
    ['Sign here and you’re famous by Friday! Which Friday? Shh.', 0, 'It was a Friday in 2071.', 'Fame is booked for Friday 13 March 2071.'],
    ['Sign here. You get paid, and nobody touches the solos.', 1, 'The solos got longer and so did the money.', 'A ringtone got your deal.']] },
  { name: 'Health & Safety', icon: 'smoke', yes: 'Put it out', no: 'Let it burn', asks: [
    ['There’s a fire. It’s not on your list.', 1, 'It was somebody’s toast.', 'The drummer is playing on charcoal.'],
    ['There’s a fire. It’s on your list: “big fire”.', 0, 'Health & Safety took a selfie.', 'You put out your own show.'],
    ['The smoke machine is smoking. It’s switched on.', 0, 'That’s its whole job.', 'You watered a smoke machine. It wants a lawyer.'],
    ['The smoke machine is smoking. It isn’t plugged in.', 1, 'You saved the stage and a sandwich.', 'The smoke looked great. It was the stage.']] },
  { name: 'Pyro Technician', icon: 'fire', yes: 'More fire', no: 'No fire', asks: [
    ['More fire? The roof is made of straw.', 0, 'The roof thanks you.', 'There was a roof.'],
    ['More fire? We’re outside and it’s raining.', 1, 'The first outdoor show with dry socks.', 'The crowd went home to look for a towel.'],
    ['More fire? The singer’s beard is right there.', 0, 'The beard lives to growl again.', 'It was a fine beard, right up to the chorus.'],
    ['More fire? The front row brought marshmallows.', 1, 'Crunchy outside, heavy inside.', 'You can’t sing along with a cold marshmallow.']] },
  { name: 'Van Driver', icon: 'van', yes: 'Take it', no: 'Drive around', asks: [
    ['Shortcut over the frozen lake? It’s July.', 0, 'The lake was very wet.', 'The van makes a good submarine.'],
    ['Shortcut? New road, no lake.', 1, 'Early for soundcheck. The venue called the police.', 'So late that the support act headlined.'],
    ['Shortcut through the car wash? The roof is open.', 0, 'The van stays filthy and the amps stay dry.', 'The amps are clean enough to bury.'],
    ['Shortcut through the car wash? Everything’s shut.', 1, 'The van was white all along.', 'The van got a ticket for being a swamp.']] },
  { name: 'Merch Seller', icon: 'merch', yes: 'Order them', no: 'Skip it', asks: [
    ['500 wool hoodies for the desert show?', 0, 'You sold ice cubes instead and got rich.', 'It was 45 degrees. A cactus bought one.'],
    ['500 wool hoodies for the show in Norway?', 1, 'Sold out before the doors opened.', 'Frozen fans can’t clap.'],
    ['500 white shirts for the mud festival?', 0, 'You’d have needed 500 washing machines.', 'They were white for four minutes.'],
    ['500 black shirts for the mud festival?', 1, 'You can’t see the mud, so they wore them to work.', 'Fans bought bin bags instead.']] },
  { name: 'The Algorithm', icon: 'list', yes: 'Do it', no: 'Never', asks: [
    ['Cut your 11-minute song to nine seconds?', 0, 'Fans heard all 11 minutes and asked for more.', 'It was only the count-in.'],
    ['Put your 11-minute song on a huge playlist, uncut?', 1, 'People missed their bus stops for it.', 'They played whale sounds instead.'],
    ['Rename your song “Rain Sounds for Babies”?', 0, 'Babies everywhere sleep on.', '4,000 babies are awake. So are the parents.'],
    ['Put your song on “Music for Lifting Cars”?', 1, 'Seven cars are in the air as we speak.', 'They used a flute. The cars stayed down.']] },
  { name: 'Airline Desk', icon: 'tour', yes: 'OK', no: 'No way', asks: [
    ['Your guitar can fly with the heavy bags.', 0, 'The guitar got the window seat.', 'It came back as two guitars.'],
    ['Your guitar gets its own seat. For free.', 1, 'The guitar had the fish.', 'It flew with the bags and landed as a ukulele.'],
    ['We found your drummer a seat. It’s on the wing.', 0, 'The drummer sat inside, between two babies.', 'The drummer landed an hour before you.'],
    ['We found your drummer a seat. It’s in first class.', 1, 'Nine hours of tapping on a silver tray.', 'A poodle got the seat and the hot towel.']] },
  { name: 'Man With a Coin', icon: 'pick', yes: 'Deal', no: 'No deal', asks: [
    ['Put your fans in MoshCoin! It only goes up!', 0, 'MoshCoin is worth one sock. Your fans are fine.', 'It went up, then away, and took your fans along.'],
    ['My two fans for your one broken cable?', 1, 'One of them can drive.', 'Lovely cable. Shame about the two fans.'],
    ['Heads I win, tails you lose. Fair, right?', 0, 'You noticed. He needs a new coin.', 'Tails. He looked as surprised as you.'],
    ['Heads you win, tails we try again. Fair, right?', 1, 'Heads, after 41 tries. You won a goat.', 'It was heads. Somebody else has your goat.']] },
  { name: 'Your Mum', icon: 'mum', yes: 'OK, Mum', no: 'Mum, no', asks: [
    ['Shall I put your school photos on the band page?', 0, 'The bowl haircut stays secret.', 'The bowl haircut has its own fan club.'],
    ['I made soup for the whole crew. Five minutes?', 1, 'The crew cried into it, then worked twice as hard.', 'The singer fainted on the high note.'],
    ['Shall I iron your leather trousers?', 0, 'The trousers live.', 'They’re a wallet now.'],
    ['Shall I sell the tickets? Nobody says no to me.', 1, 'Sold out by lunch. The neighbour bought four.', 'The roadies ate the tickets.']] },
  { name: 'Sound Engineer', icon: 'studio', yes: 'Turn it up', no: 'Leave it', asks: [
    ['Nobody can hear the bass. Turn it up?', 1, 'The bassist was heard, and hugged by strangers.', 'The bassist went home. You noticed on Thursday.'],
    ['It’s past the red and something smells. Turn it up?', 0, 'You saved the last good fuse in town.', 'It was the last good fuse.'],
    ['The singer can’t hear the singer. Turn the singer up?', 1, 'The singer found the note behind the drums.', 'The singer sang another band’s song.'],
    ['The microphone is howling like a wolf. Turn it up?', 0, 'The wolf left.', 'Now there are real wolves.']] },
  { name: 'Manager', icon: 'tie', yes: 'Wear it', no: 'No', asks: [
    ['New look: white suits. Everybody smiles.', 0, 'Black it is, for the 900th show in a row.', 'People thought you were the wedding band.'],
    ['New look: black shirts. But blacker.', 1, 'The fans love what they can’t see.', 'Somebody wore grey.'],
    ['Stage clothes: full armour. You play on a small boat.', 0, 'The armour sank alone.', 'The fish said it was a heavy show.'],
    ['Stage clothes: full armour. You play in a castle.', 1, 'The castle wants you every summer.', 'They gave you a bucket and showed you the drains.']] },
  { name: 'Guitar Tech', icon: 'string', yes: 'Do it', no: 'Leave it', asks: [
    ['New strings now? You’re on in ten seconds.', 0, 'Old strings have better stories anyway.', 'You opened the show with one string.'],
    ['New strings now? You’re on in an hour.', 1, 'The riff cut a cake in the third row.', 'A string snapped in the solo and hit the bassist.'],
    ['Paint your guitar black? You’re on in four minutes.', 0, 'Black can wait. It’s a patient colour.', 'You and the guitar are stuck together for life.'],
    ['New battery for the pedal? The light is blinking.', 1, 'The light stopped blinking and so did you.', 'It died in the solo with a small “eep”.']] },
  { name: 'TV Host', icon: 'tape', yes: 'Go on TV', no: 'No thanks', asks: [
    ['Come on my show! But no guitars and no screaming.', 0, 'The choir they booked screamed anyway.', 'You clapped for three minutes on live TV.'],
    ['Come on my show! Full volume, whole band.', 1, 'The cameras are still shaking.', 'A cook took your slot. Only cheese got shredded.'],
    ['Come on my show! You get covered in slime. That’s all.', 0, 'The slime got its own show.', 'The slime had better reviews.'],
    ['Come on my show! Somebody else gets covered in slime.', 1, 'You played. The mayor got slimed.', 'You watched it from the sofa, dry and unknown.']] },
  { name: 'Lawyer', icon: 'scales', yes: 'Sue', no: 'Let it go', asks: [
    ['A band stole your riff! All three notes! Sue?', 0, 'You got them from Birmingham anyway.', 'The judge is from Birmingham.'],
    ['A shop spells your name wrong on its shirts. Sue?', 1, 'The real shirts sold out.', 'Everyone in town follows “Kevin Following”.'],
    ['A blackbird sings your riff every morning. Sue?', 0, 'It opens for you every day at five a.m.', 'The bird had a better lawyer.'],
    ['A car advert plays your song. Nobody asked you. Sue?', 1, 'You won. The van has heated seats.', 'They used the next song, too.']] },
  { name: 'Gatekeeper', icon: 'horns', yes: 'Sure', no: 'Ignore', asks: [
    ['Prove you’re metal. Name 40 drummers.', 0, 'They’re waiting for an answer. It’s so peaceful.', 'You got 39. Your own drummer left.'],
    ['I only like the demo. Can I buy ten?', 1, 'You sold ten. They hate nine of them.', 'They bought ten of another band’s demo.'],
    ['Take off that shirt. You weren’t there in 1983.', 0, 'That shirt looks better on you anyway.', 'You played in a towel.'],
    ['I have a spare ticket for a kid’s first show. OK?', 1, 'The kid lost a shoe and found a hobby.', 'The kid took up the recorder instead.']] },
  { name: 'Drummer', icon: 'drums', yes: 'Go', no: 'Not now', asks: [
    ['Drum solo? The bar closes in two minutes.', 0, 'Everyone got a drink and came back.', 'A great solo. The hall was empty.'],
    ['Drum solo? The guitar amp needs five minutes.', 1, 'Nobody noticed the amp.', 'Five minutes of the singer telling jokes.'],
    ['Can I add a cymbal? There are only 40.', 0, 'Cymbal 41 will have to wait.', 'Cymbal 41 was too much for the stage.'],
    ['Can I oil my pedal? It squeaks on every beat.', 1, 'So that’s what silence sounds like.', 'The squeak got the best review.']] },
  { name: 'Video Director', icon: 'moon', yes: 'Film it', no: 'No', asks: [
    ['A dry forest and 300 candles. What could go wrong?', 0, 'You filmed it in a fridge. The singer shivers well.', 'That used to be a forest.'],
    ['A forest at night, in deep snow. Zero candles.', 1, 'The darkest video ever made. You can’t see a thing.', 'You filmed it in a kitchen. The toaster got fan mail.'],
    ['You walk away slowly from an explosion. A real one.', 0, 'You filmed a candle from very close up.', 'You walked slowly. The explosion didn’t.'],
    ['You walk away slowly from an explosion. A drawn one.', 1, 'Everyone kept their eyebrows.', 'You walked away from a small dog, quite fast.']] },
  { name: 'Journalist', icon: 'umlaut', yes: 'Answer', no: 'No comment', asks: [
    ['Which of your fans do you like least?', 0, 'Headline: “Band likes everyone”.', 'They all think it’s them.'],
    ['What do you love about your fans?', 1, 'They framed it.', 'Headline: “Band can’t think of anything”.'],
    ['Who writes the songs? Only one name, please.', 0, 'You said the van writes them.', 'You said “me”. The band stood behind you.'],
    ['Who writes the songs? You can name everybody.', 1, 'Five people bought ten copies each.', 'They wrote “nobody”. The bassist believes it.']] },
  { name: 'Support Band', icon: 'pedal', yes: 'Sure', no: 'Sorry, no', asks: [
    ['Can we play our whole album first? It’s 71 songs.', 0, 'You got to start on the same day.', 'It’s Tuesday and they’re on song 52.'],
    ['Can we borrow your spare amp?', 1, 'They thank you at every show, even at yours.', 'They played through a radio and stole the show.'],
    ['Can we play your biggest song before you do?', 0, 'It’s your song. 4,000 people sang it back.', 'Everybody clapped. Then they went home.'],
    ['Can we watch you from the side of the stage?', 1, 'They took notes. One of them fainted.', 'They watched another band and stole that sound.']] },
  { name: 'Alien', icon: 'ufo', yes: 'Deal', no: 'No deal', asks: [
    ['Twelve space fans for your drummer?', 0, 'The drummer was touched. Still late.', 'Space fans have no ears.'],
    ['Your amp landed on our roof. Want it back?', 1, 'It came home, and it goes to 12.', 'Mars is playing your best riff on your amp.'],
    ['We’ll improve your ears. You only need one.', 0, 'You hear the riff in stereo, as planned.', 'You hear half of every song.'],
    ['Play on our planet! You’re home before you left.', 1, 'Ten encores, and you were back for lunch.', 'They booked the whales.']] },
  { name: 'Tattoo Artist', icon: 'ink', yes: 'Ink it', no: 'No ink', asks: [
    ['The band’s name, on your back. I spell by ear.', 0, 'Your back has a clean record.', 'Your back says “Quilt Swallowing”.'],
    ['The band’s name, on my back. You spell it.', 1, 'The best poster in town walks to the shops.', 'They went for a sad dolphin.'],
    ['A skull on your picking hand? You’re on in five minutes.', 0, 'The skull can wait. Skulls have plenty of time.', 'You played with one elbow.'],
    ['A skull on your picking hand? You’re free all month.', 1, 'It headbangs when you play.', 'Somebody else got your skull.']] },
  { name: 'Tour Doctor', icon: 'doctor', yes: 'Yes, doctor', no: 'I’m fine', asks: [
    ['Your neck went all the way round. Ten minutes’ rest?', 1, 'It turns both ways again.', 'You play every show facing the drummer.'],
    ['Your neck is perfect. Six weeks’ rest?', 0, 'It was perfect, so you used it.', 'You saw 300 films. Fans saw another band.'],
    ['These earplugs cost peanuts. Want them?', 1, 'You’ll hear encores when you’re ninety.', 'What? WHAT?'],
    ['These earplugs are peanuts. Want them?', 0, 'You had ears and a snack.', 'There’s a squirrel in your ear.']] },
  { name: 'Wizard', icon: 'wizard', yes: 'Cast it', no: 'No magic', asks: [
    ['I can make your guitar invisible!', 0, 'You know where your guitar is.', 'Please don’t sit down until you find it.'],
    ['I can make your bassist visible!', 1, 'So that’s who that is.', 'You walked past something that was waving.'],
    ['I can double your fans! Half will be geese.', 0, 'None of your fans have beaks.', 'The geese hate ballads and told everyone.'],
    ['I can stop the rain! It costs one sock.', 1, 'Sunshine for everyone and one cold foot for you.', 'Everyone’s wet. You have both socks.']] },
  { name: 'Goat', icon: 'goat', yes: 'Let it', no: 'Shoo', asks: [
    ['Baaa. (It wants to eat your contract.)', 1, 'Page 214 is gone. Good goat.', 'Page 214 says you pay for the goat.'],
    ['Baaa. (It wants to eat the setlist.)', 0, 'You know which song comes next, which is rare.', 'You played the same song 14 times.'],
    ['Baaa. (It wants to stand on an amp.)', 1, 'Album cover of the year.', 'It joined a folk band.'],
    ['Baaa. (It wants to stand on the drummer.)', 0, 'Drummer 1, goat 0.', 'It’s the drummer now.']] },
  { name: 'Dentist', icon: 'tooth', yes: 'Open wide', no: 'Not today', asks: [
    ['Gold teeth for the whole band? It’s on me.', 1, 'Your smile needs its own lighting.', 'A pirate is smiling with your teeth.'],
    ['Gold teeth for the whole band? It costs one van.', 0, 'Plain teeth look fine in a warm van.', 'You walked to Berlin, smiling beautifully.'],
    ['A check-up? You’re free until eight.', 1, 'No holes. The dentist asked for a growl.', 'Your tooth came in early on the quiet part.'],
    ['A check-up? You’re on stage right now.', 0, 'The dentist waited in the pit.', 'You sang “aaah” for ten minutes.']] },
  { name: 'Librarian', icon: 'book', yes: 'Be quiet', no: 'Be loud', asks: [
    ['Shh! This is a library.', 1, 'You whispered a whole set. They stamped your hand.', 'They threw books. Hardcovers.'],
    ['Shh! I’m reading. At your concert.', 0, 'The book was about you anyway.', 'One reader gave you three stars for silence.']] },
  { name: 'Delivery Driver', icon: 'parcel', yes: 'Open it', no: 'Send it back', asks: [
    ['A parcel for you. It’s ticking.', 0, 'It was a metronome. The drummer is safe.', 'It was a metronome. The drummer wants to talk.'],
    ['A parcel for you. It smells of cake.', 1, 'It was cake from Mum, with a note about scarves.', 'Somebody in Leeds ate your cake.'],
    ['A parcel for you. It’s snoring.', 0, 'It was a fan. Their mum says thank you.', 'It was a fan. You have to feed them.'],
    ['A parcel for you. It says “strings”.', 1, 'It was strings, as it said on the box.', 'You played the encore on a rubber band.']] },
  { name: 'Cook', icon: 'pot', yes: 'Eat it', no: 'Not hungry', asks: [
    ['Chilli for the crew! It ate the spoon.', 0, 'You had toast and lived to tell the tale.', 'You sang so high that dogs came.'],
    ['Chilli for the crew! Grandma’s recipe.', 1, 'Grandma is on the guest list for life.', 'You rhymed “doom” with “food”.'],
    ['Sushi! I found it in the van.', 0, 'The whole band remembers Belgium.', 'Nobody remembers Belgium.'],
    ['Pizza! I found it in the oven.', 1, 'It was gone before the photo.', 'The drummer ate five and missed three songs.']] },
  { name: 'Weather Forecaster', icon: 'cloud', yes: 'Play on', no: 'Wait', asks: [
    ['Lightning! You’re on a metal roof.', 0, 'The roof did a solo without you.', 'Your hair got a standing ovation.'],
    ['Lightning! You’re in a cellar.', 1, 'The storm complained about the noise.', 'You sat in a cellar until the rain stopped.'],
    ['It’s raining frogs! Your stage has a roof.', 1, 'Some of the frogs could sing.', 'The frogs went on without you.'],
    ['It’s raining frogs! Your stage has no roof.', 0, 'The frogs had the stage and a lovely time.', 'There’s a frog in every amp.']] },
  { name: 'Ghost', icon: 'ghost', yes: 'Sure', no: 'Go away', asks: [
    ['I’ve haunted this hall since 1987. Can I sing one?', 1, 'It went right through the crowd.', 'It moved into your van. It hums all night.'],
    ['I’ve haunted this hall since 1987. Can I read my poems?', 0, 'It read them to the cleaners. They left.', 'There were 1,987 poems.'],
    ['Can I do the spooky bit? I’m a real ghost.', 1, 'The best effect of the tour cost nothing.', 'You used a bed sheet with flowers on it.'],
    ['Can I live inside your bassist?', 0, 'The bassist prefers to live alone.', 'The bassist only speaks Latin, backwards.']] },
  { name: 'Bassist', icon: 'bass', yes: 'Go on', no: 'Not now', asks: [
    ['Can I have a solo? It’s one note. For nine minutes.', 0, 'Maybe at the next show.', 'It was a good note for the first minute.'],
    ['Can I have a solo? I’ve waited eleven years.', 1, 'Grown adults cried. One was the bassist.', 'Make that twelve years.'],
    ['Can I stand in the light tonight?', 1, 'Fans met a new band member.', 'Fans still think the bass is a recording.'],
    ['Can I stand on the light tonight?', 0, 'The light bulb sends its thanks.', 'It was hot. It was a short dance.']] },
  { name: 'Singer', icon: 'mic', yes: 'Do it', no: 'Please don’t', asks: [
    ['Shall I jump into the crowd? Their hands are up.', 1, 'Caught by 40 hands and one mum.', 'They waited until their arms fell asleep.'],
    ['Shall I jump into the crowd? They’ve gone for a drink.', 0, 'The floor is grateful.', 'Only the floor caught the singer.'],
    ['Shall I talk between the songs? One sentence.', 1, '“This one’s heavy.” Two people got engaged.', 'The only cheer went to a man who coughed.'],
    ['Shall I talk between the songs? I brought slides.', 0, 'The slides stay in the van.', 'Slide 62 was about the van.']] },
  { name: 'Bank Clerk', icon: 'coin', yes: 'Borrow', no: 'No thanks', asks: [
    ['Money for a bigger van? You pay it back. That’s all.', 1, 'The drummer has a whole seat to sit on.', 'The drummer travels on the roof.'],
    ['Money for a bigger van? You pay it back in knees.', 0, 'You can kneel for the solo and get up again.', 'It’s a big van with a step you can’t climb.']] },
  { name: 'Bat', icon: 'bat', yes: 'Let it stay', no: 'Open a window', asks: [
    ['Squeak! (One bat in the lights. It looks happy.)', 1, 'It runs the lights and never asks for pay.', 'It left. It took a light with it.'],
    ['Squeak! (800 bats in the lights. They look hungry.)', 0, 'They ate outside and left a tip.', 'They ate the snacks, the cables and a hat.']] },
  { name: 'Superfan', icon: 'skull', yes: 'Of course', no: 'Sorry, no', asks: [
    ['Can I come backstage? For a minute?', 1, 'They fixed the amp, then the van.', 'They follow a harp trio these days.'],
    ['Can I come backstage? For a month?', 0, 'They waved from the car park until sunrise.', 'They sleep in the drum case, so knock first.'],
    ['Sign my plaster cast? I broke it in your pit.', 1, 'They broke the other arm to get one more.', 'Another band signed it and drew a goat on it.'],
    ['Sign my exam? My teacher thinks you’re my parent.', 0, 'They had to study. They got an A in riffs.', 'You have to go to parents’ evening.']] },
  { name: 'Roadie', icon: 'qc', yes: 'Do it', no: 'Wait', asks: [
    ['This cable is on fire. Shall I pull it out?', 1, 'The fire went out and the show went on.', 'The fire learned the second verse.'],
    ['No idea what this cable does. Shall I pull it out?', 0, 'It was holding up the lights.', 'It was holding up the lights.'],
    ['I’ll carry the amps. One at a time, OK?', 1, 'It took until sunrise. All eight of them work.', 'You carried them, then played lying down.'],
    ['I’ll carry the amps. All eight at once, OK?', 0, 'Eight trips. Ten toes.', 'One trip. Six toes.']] },
  { name: 'Make-up Artist', icon: 'paint', yes: 'Paint me', no: 'No paint', asks: [
    ['Corpse paint that lasts all night?', 1, 'You look wonderfully dead.', 'Everyone could see your holiday tan.'],
    ['Corpse paint that lasts all year?', 0, 'Your passport photo is safe.', 'In your passport photo you’re a panda.']] },
  { name: 'Scientist', icon: 'flask', yes: 'Let’s go', no: 'Stop', asks: [
    ['We built the loudest amp ever. Stand in front of it?', 0, 'They used a scarecrow. It landed in Norway.', 'Say hello to Norway.'],
    ['We built the loudest amp ever. Play through it?', 1, 'You played in Spain and Norway clapped.', 'They gave it to a triangle player.']] },
  { name: 'Viking', icon: 'viking', yes: 'I’m coming', no: 'I’m busy', asks: [
    ['Join our feast! We have mead, a hall and a stage.', 1, 'They sang so loudly that Odin banged on the floor.', 'They wrote a rude song about you. It has 90 verses.'],
    ['Join our raid! We row at four in the morning.', 0, 'You slept in. They came back with cows.', 'You own nine cows, and they hate soundchecks.']] },
  { name: 'Time Traveller', icon: 'dino', yes: 'Get in', no: 'Stay here', asks: [
    ['Come to Birmingham in 1970! Something heavy begins.', 1, 'You got wet in the front row of history.', 'That’s twice you’ve missed it.'],
    ['Come to the last day of the dinosaurs! Front row!', 0, 'They sent a postcard with burnt edges.', 'Great light show. Short.']] },
  { name: 'Sea Captain', icon: 'kraken', yes: 'Sail', no: 'Stay on land', asks: [
    ['Play on my ship! It has never sunk.', 1, 'Smooth sea. Only the singer was green.', 'The seagulls did your set, all in one key.'],
    ['Play on my ship! It has only sunk once.', 0, 'It has sunk twice, both times without you.', 'It has sunk twice now.']] },
  { name: 'Choir Leader', icon: 'choir', yes: 'Let them sing', no: 'No choir', asks: [
    ['40 monks want to sing on your record. They’re great.', 1, 'Goosebumps for everyone, even the goose.', 'They sang for a yoghurt advert and won a prize.'],
    ['40 monks want to sing on your record. They’ve sworn silence.', 0, 'They bowed and left without a sound.', 'Track four is nine minutes of breathing.']] },
  { name: 'Comment Section', icon: 'chat', yes: 'Reply', no: 'Scroll on', asks: [
    ['“Their old stuff was better.” You have one song.', 0, 'They came to the show and knew every word.', 'You argued until Tuesday. The show was Monday.'],
    ['“Where can I buy a ticket?”', 1, 'They brought a whole bus of friends.', 'They bought a ticket for the zoo.'],
    ['“My grandma plays this riff faster. Here’s a video.”', 1, 'Grandma joined for the encore.', 'Grandma started her own band.'],
    ['“fake. nobody can play that. fake.”', 0, 'The nicest thing anyone has said.', 'You played it live. They had their eyes shut.']] },
  { name: 'Landlord', icon: 'beast', yes: 'Rent it', no: 'No', asks: [
    ['A practice room, very cheap! It’s above a library.', 0, 'The library sent a very quiet thank-you.', 'You practised by blinking.'],
    ['A practice room, very cheap! It’s under a motorway.', 1, 'The trucks honk on the beat.', 'A chess club took it. The trucks are bored.']] },
  { name: 'Museum', icon: 'cup', yes: 'Give it', no: 'Keep it', asks: [
    ['Can we have your broken string?', 1, 'It hangs next to a king’s spoon.', 'They hung up a mop. It has its own postcard.'],
    ['Can we have your only guitar?', 0, 'You’d have had to hum the whole show.', 'You can visit it on Sundays.']] },
  { name: 'Cat', icon: 'cat', yes: 'Let it sleep', no: 'Wake it', asks: [
    ['Purr. (It’s asleep on your spare amp.)', 1, 'The spare amp has started to purr.', 'You have a scratch on every finger.'],
    ['Purr. (It’s asleep on your mute pedal.)', 0, 'It moved. It will remember this.', 'You played nine silent songs for a happy cat.']] },
  { name: 'Fortune Teller', icon: 'dice', yes: 'Believe it', no: 'Laugh', asks: [
    ['The cards say: pack a spare string.', 1, 'It snapped. You didn’t even stop playing.', 'It snapped, just like the cards said.'],
    ['The cards say: hand me your wallet.', 0, 'The cards looked disappointed.', 'The cards went shopping.']] },
];

// A short name for each question, so a save can remember which ones you have had.
export const idOf = (text) => { let h = 5381; for (const c of text) h = (h * 33 + c.codePointAt(0)) % 4294967291; return h.toString(36); };
export const CLASSICS = OFFERS.slice(0, 22).flatMap((who) => who.asks.slice(0, 2).map((a) => idOf(a[0])));

export const YELLS = ['SLAYER!', 'SLAYER!!', 'ONE MORE SONG', 'PLAY THE DEMO', 'I LOVE YOU', 'MY NECK', 'WHERE’S THE BASS', 'YEEEAAAH', 'WALL OF DEATH!', 'THAT’S MY DENTIST', 'I LOST A SHOE', 'FREEBIRD!'];

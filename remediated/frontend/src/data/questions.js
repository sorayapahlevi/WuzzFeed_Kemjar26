import katseyeImg from '../assets/katseye.png'
import chappellImg from '../assets/chappell.png'
import badbunnyImg from '../assets/badbunny.png'
import partynextdoorImg from '../assets/partynextdoor.png'
import ngamenImg from '../assets/ngamen.png'
import kanyeImg from '../assets/kanye.png'

import uggsImg from '../assets/uggs.png'
import pumaredImg from '../assets/pumared.png'
import flatredImg from '../assets/flatred.png'
import crocsImg from '../assets/crocs.png'
import flatcomfyImg from '../assets/flatcomfy.png'
import sneakersImg from '../assets/sneakers.png'

import dexterImg from '../assets/dexter.png'
import modernFamilyImg from '../assets/modern_family.png'
import bigbangImg from '../assets/bigbang.png'
import gossipGirlImg from '../assets/gossip_girl.png'
import arcaneImg from '../assets/arcane.png'
import residenceImg from '../assets/residence.png'

import frogImg from '../assets/frog.png'
import dumbdonkeyImg from '../assets/dumbdonkey.png'
import chipmunkImg from '../assets/chipmunk.png'
import alphaWolfImg from '../assets/alpha_wolf.png'
import jungleskogImg from '../assets/jungleskog.png'
import koalaImg from '../assets/koala.png'

export const quizQuestions = [
  {
    id: 'q1',
    title: 'What type of person are you in class?',
    type: 'text',
    choices: [
      { id: 'q1-sleep', label: 'Sleep', character: 'thalita' },
      { id: 'q1-games', label: 'Play offline games', character: 'joanna' },
      { id: 'q1-draw', label: 'Draw the professor', character: 'raya' },
      { id: 'q1-pay', label: 'Pay attention', character: 'nirmala' },
      { id: 'q1-absent', label: "Jokes on you: i'm not in class", character: 'finn' },
      { id: 'q1-netflix', label: 'Watch every Netflix series', character: 'kallita' },
    ],
  },
  {
    id: 'q2',
    title: 'In a zombie apocalypse, what would you do ?',
    type: 'text',
    choices: [
      { id: 'q2-die', label: 'Immediately dying first', character: 'nirmala' },
      { id: 'q2-lazy', label: "Get bitten because i'm too lazy to run", character: 'kallita' },
      {
        id: 'q2-dnd',
        label: 'Sleep through the entire outbreak because my phone is on DND',
        character: 'thalita',
      },
      { id: 'q2-leader', label: 'Become the leader of the group', character: 'joanna' },
      {
        id: 'q2-movies',
        label: 'Put those hours watching zombie movies to good use',
        character: 'finn',
      },
      { id: 'q2-isolate', label: 'Isolate self', character: 'raya' },
    ],
  },
  {
    id: 'q3',
    title: 'How do you approach conflict?',
    type: 'text',
    choices: [
      {
        id: 'q3-temper',
        label: "Lose my temper and refuse to admit I'm wrong.",
        character: 'finn',
      },
      { id: 'q3-avoid', label: 'Avoid confrontation', character: 'raya' },
      { id: 'q3-solution', label: 'Focus on finding a solution', character: 'kallita' },
      { id: 'q3-sleep', label: 'Sleep it off', character: 'thalita' },
      { id: 'q3-cry', label: 'Cry out of frustration', character: 'joanna' },
      { id: 'q3-complain', label: 'Complain to other people', character: 'nirmala' },
    ],
  },
  {
    id: 'q4',
    title: 'What song would you play in aux?',
    type: 'image',
    imageFit: 'cover',
    choices: [
      {
        id: 'q4-katseye',
        label: 'Hootie Frutti',
        sublabel: 'KATSEYE',
        image: katseyeImg,
        character: 'joanna',
      },
      {
        id: 'q4-chappell',
        label: 'Casual',
        sublabel: 'Chappell Roan',
        image: chappellImg,
        character: 'raya',
      },
      {
        id: 'q4-badbunny',
        label: 'NUEVAYoL',
        sublabel: 'Bad Bunny',
        image: badbunnyImg,
        character: 'nirmala',
      },
      {
        id: 'q4-partynextdoor',
        label: 'TBH',
        sublabel: 'PARTYNEXTDOOR',
        image: partynextdoorImg,
        character: 'finn',
      },
      {
        id: 'q4-ngamen',
        label: 'Ngamen 4',
        sublabel: 'DJamputh',
        image: ngamenImg,
        character: 'kallita',
      },
      {
        id: 'q4-kanye',
        label: 'Ghost Town',
        sublabel: 'Kanye West',
        image: kanyeImg,
        character: 'thalita',
      },
    ],
  },
  {
    id: 'q5',
    title: 'What type of shoes do you wear?',
    type: 'image',
    imageFit: 'contain',
    choices: [
      { id: 'q5-uggs', label: 'UGGS', image: uggsImg, character: 'raya' },
      { id: 'q5-flashy', label: 'Flashy Shoes', image: pumaredImg, character: 'finn' },
      { id: 'q5-flatred', label: 'Red Flat Shoes', image: flatredImg, character: 'thalita' },
      { id: 'q5-crocs', label: 'Red Sparkly Crocs', image: crocsImg, character: 'kallita' },
      {
        id: 'q5-flatcomfy',
        label: 'Comfortable Flat Shoes',
        image: flatcomfyImg,
        character: 'joanna',
      },
      { id: 'q5-sneakers', label: 'Reliable Sneakers', image: sneakersImg, character: 'nirmala' },
    ],
  },
  {
    id: 'q6',
    title: 'What tv shows are you obsessed with?',
    type: 'image',
    imageFit: 'cover',
    choices: [
      { id: 'q6-dexter', label: 'Dexter', image: dexterImg, character: 'finn' },
      {
        id: 'q6-modern-family',
        label: 'Modern Family',
        image: modernFamilyImg,
        character: 'kallita',
      },
      {
        id: 'q6-bigbang',
        label: 'The Big Bang Theory',
        image: bigbangImg,
        character: 'joanna',
      },
      { id: 'q6-gossip', label: 'Gossip Girl', image: gossipGirlImg, character: 'thalita' },
      { id: 'q6-arcane', label: 'Arcane', image: arcaneImg, character: 'nirmala' },
      {
        id: 'q6-residence',
        label: 'The Residence',
        image: residenceImg,
        character: 'raya',
      },
    ],
  },
  {
    id: 'q7',
    title: 'What type of game would you play?',
    type: 'text',
    choices: [
      { id: 'q7-blockblast', label: 'Block Blast', character: 'kallita' },
      { id: 'q7-papa', label: "Papa's Pizzeria", character: 'joanna' },
      { id: 'q7-genshin', label: 'Genshin Impact', character: 'nirmala' },
      { id: 'q7-sudoku', label: 'Sudoku', character: 'raya' },
      { id: 'q7-minecraft', label: 'Minecraft', character: 'finn' },
      { id: 'q7-aaa', label: 'AAA Video Games', character: 'thalita' },
    ],
  },
  {
    id: 'q8',
    title: 'What are you like in a conversation?',
    type: 'text',
    choices: [
      { id: 'q8-dissociate', label: 'Dissociate mid-convo', character: 'thalita' },
      { id: 'q8-louder', label: 'Voice got awkwardly louder', character: 'raya' },
      { id: 'q8-listener', label: 'More of a listener', character: 'kallita' },
      { id: 'q8-eyecontact', label: 'Uncomfortable eye contact', character: 'finn' },
      { id: 'q8-jump', label: 'Jump from one topic to another', character: 'joanna' },
      { id: 'q8-brainrot', label: 'Throw in weird and brainrot vocab', character: 'nirmala' },
    ],
  },
  {
    id: 'q9',
    title: 'What is your spirit animal?',
    type: 'image',
    imageFit: 'cover',
    choices: [
      { id: 'q9-frog', label: 'Froggie', image: frogImg, character: 'raya' },
      { id: 'q9-donkey', label: 'The Shrek Donkey', image: dumbdonkeyImg, character: 'finn' },
      { id: 'q9-chipmunk', label: 'Chipmunk', image: chipmunkImg, character: 'joanna' },
      { id: 'q9-wolf', label: 'The Alpha Wolf', image: alphaWolfImg, character: 'nirmala' },
      { id: 'q9-bear', label: 'Jungleskog Bear', image: jungleskogImg, character: 'thalita' },
      { id: 'q9-koala', label: 'Koala', image: koalaImg, character: 'kallita' },
    ],
  },
]

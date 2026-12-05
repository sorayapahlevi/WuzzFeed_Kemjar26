import finnPhoto from './assets/finn.jpeg'
import rayaPhoto from './assets/raya.jpeg'
import nirmalaPhoto from './assets/nirmala.jpeg'
import joannaPhoto from './assets/joanna.jpeg'
import thalitaPhoto from './assets/thalira.jpeg'
import kallitaPhoto from './assets/kallita.jpeg'
import { characterData } from '../../shared/characters.js'

const photosByFile = {
  'finn.jpeg': finnPhoto,
  'raya.jpeg': rayaPhoto,
  'nirmala.jpeg': nirmalaPhoto,
  'joanna.jpeg': joannaPhoto,
  'thalira.jpeg': thalitaPhoto,
  'kallita.jpeg': kallitaPhoto,
}

export const characters = characterData.map(({ photoFile, ...entry }) => ({
  ...entry,
  photo: photosByFile[photoFile],
}))

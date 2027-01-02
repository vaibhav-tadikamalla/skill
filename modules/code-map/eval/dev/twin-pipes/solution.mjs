import { plant } from '../../plant.mjs'
import { edits } from './plant.mjs'

export const solve = dir => { plant(dir, { edits }, true) }

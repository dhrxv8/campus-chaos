// How finely the big pictures are painted. Fixed when the campus is built: a slower setting chosen
// later by Automatic changes the drawing, not the pictures.
import { preference } from './grading.js'

export const fine = () => (preference() === 'high' ? 0.75 : 0.5)

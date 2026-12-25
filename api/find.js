import { audio } from './_lib/audio.js'
import { withLimit } from './_lib/limit.js'

export default withLimit((req, res, started) => audio(req, res, started))

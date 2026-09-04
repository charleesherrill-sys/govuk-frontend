import express from 'express'
import { matchedData, validationResult } from 'express-validator'

import { formatValidationErrors, sanitiseFormValues } from '../../../utils.mjs'

const router = express.Router()

router.post('/check-your-answers', (req, res) => {
  const { example } = res.locals

  const viewPath = `./full-page-examples/${example.path}`
  const errors = formatValidationErrors(validationResult(req))

  if (!errors) {
    return res.redirect(303, `./${example.path}/confirm`)
  }

  res.render(`${viewPath}/index`, {
    errors,
    errorSummary: Object.values(errors),
    values: sanitiseFormValues(matchedData(req, { onlyValidData: false }))
  })
})

export default router

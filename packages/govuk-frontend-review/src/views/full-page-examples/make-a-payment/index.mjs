import express from 'express'
import { body, matchedData, validationResult } from 'express-validator'

import { formatValidationErrors, sanitiseFormValues } from '../../../utils.mjs'

const router = express.Router()

router.post(
  '/make-a-payment',

  body('amount')
    .notEmpty()
    .withMessage('Enter an amount')
    .isNumeric()
    .withMessage('Enter a number')
    .isFloat({ gt: 0 })
    .withMessage('Enter an amount greater than 0'),

  (req, res) => {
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
  }
)

export default router

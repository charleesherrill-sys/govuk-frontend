/**
 * To make it easier to use in the view, format express-validator errors.
 *
 * @param {Errors} errors - Validation errors
 * @returns {Record<string, ErrorFormatted> | undefined} Formatted errors
 */
export function formatValidationErrors(errors) {
  const result = errors.formatWith((error) => {
    if (error.type !== 'field') {
      throw new Error(`Unknown error: ${error.type}`)
    }

    return {
      id: error.path,
      href: `#${error.path}`,
      value: error.value,
      text: error.msg
    }
  })

  if (!result.isEmpty()) {
    return result.mapped()
  }
}

/**
 * Sanitise submitted form values before they are echoed back into a page.
 *
 * Values that failed validation are given back to the user so they can correct
 * them, which makes them untrusted input. Nunjucks escapes them when rendered
 * through `text` options, but stripping markup here keeps the examples safe to
 * copy into a service that renders values through `html` options instead.
 *
 * @template {unknown} ValueT
 * @param {ValueT} values - Submitted form values
 * @returns {ValueT} Form values without HTML markup
 */
export function sanitiseFormValues(values) {
  if (typeof values === 'string') {
    return /** @type {ValueT} */ (values.replace(/<[^>]*>?/g, ''))
  }

  if (Array.isArray(values)) {
    return /** @type {ValueT} */ (values.map(sanitiseFormValues))
  }

  if (typeof values === 'object' && values !== null) {
    return /** @type {ValueT} */ (
      Object.fromEntries(
        Object.entries(values).map(([name, value]) => [
          name,
          sanitiseFormValues(value)
        ])
      )
    )
  }

  return values
}

/**
 * GOV.UK Frontend error format
 *
 * @typedef {object} ErrorFormatted
 * @property {string} id - Form field 'id' attribute
 * @property {string} href - Form field 'href' attribute
 * @property {string} value - Form field value (submitted)
 * @property {string} text - Form field error message
 */

/**
 * @typedef {import('express-validator').ValidationError} Error
 * @typedef {import('express-validator').Result<Error>} Errors
 */

const {
  getComponentsFixtures,
  render
} = require('@govuk-frontend/lib/components')

/**
 * Payload that breaks out of both attribute values and text nodes when it is
 * not escaped
 */
const HOSTILE_PAYLOAD = '"><img src=x onerror=alert(1)>'

/**
 * Option names that intentionally accept trusted HTML
 *
 * Components render these options with the Nunjucks `safe` filter so services
 * can pass markup such as links. They are the service's responsibility to
 * escape and are deliberately excluded from the escaping assertions below.
 */
const HTML_OPTION_PATTERN = /^(html|.*Html)$/

/**
 * Option names holding text that components must escape
 */
const TEXT_OPTION_PATTERN = /^(text|.*Text|serviceName|productName)$/

/**
 * Replace every text option with the hostile payload
 *
 * @param {unknown} options - Component options
 * @returns {{ options: unknown, count: number }} Options and injection count
 */
function injectPayload(options) {
  if (Array.isArray(options)) {
    let count = 0

    const items = options.map((item) => {
      const injected = injectPayload(item)
      count += injected.count
      return injected.options
    })

    return { options: items, count }
  }

  if (typeof options !== 'object' || options === null) {
    return { options, count: 0 }
  }

  let count = 0

  const entries = Object.entries(options).map(([name, value]) => {
    if (TEXT_OPTION_PATTERN.test(name) && typeof value === 'string') {
      count++
      return [name, HOSTILE_PAYLOAD]
    }

    const injected = injectPayload(value)
    count += injected.count

    return [name, injected.options]
  })

  return { options: Object.fromEntries(entries), count }
}

/**
 * Remove options that intentionally accept trusted HTML
 *
 * @param {unknown} options - Component options
 * @returns {unknown} Component options without HTML options
 */
function removeHtmlOptions(options) {
  if (Array.isArray(options)) {
    return options.map(removeHtmlOptions)
  }

  if (typeof options !== 'object' || options === null) {
    return options
  }

  return Object.fromEntries(
    Object.entries(options)
      .filter(([name]) => !HTML_OPTION_PATTERN.test(name))
      .map(([name, value]) => [name, removeHtmlOptions(value)])
  )
}

describe('Components', () => {
  /** @type {Awaited<ReturnType<typeof getComponentsFixtures>>} */
  let componentsFixtures

  beforeAll(async () => {
    componentsFixtures = await getComponentsFixtures()
  })

  describe('text options', () => {
    it('escapes hostile content for every component example', () => {
      const injectedExamples = []

      for (const { component: componentName, fixtures } of componentsFixtures) {
        for (const fixture of fixtures) {
          const { options, count } = injectPayload(
            removeHtmlOptions(fixture.options)
          )

          if (count) {
            injectedExamples.push(`${componentName}: ${fixture.name}`)

            const html = render(componentName, { context: options })

            expect({
              componentName,
              exampleName: fixture.name,
              html
            }).toEqual({
              componentName,
              exampleName: fixture.name,
              html: expect.not.stringContaining(HOSTILE_PAYLOAD)
            })

            expect(html).not.toContain('<img src=x')
            expect(html).toContain('&gt;&lt;img src=x onerror=alert(1)&gt;')
          }
        }
      }

      // Guard against the injection silently matching nothing
      expect(injectedExamples.length).toBeGreaterThan(100)
    }, 30000)

    it('covers every component', () => {
      const componentsWithoutTextOptions = componentsFixtures
        .filter(
          ({ fixtures }) =>
            !fixtures.some(
              ({ options }) => injectPayload(removeHtmlOptions(options)).count
            )
        )
        .map(({ component }) => component)

      expect(componentsWithoutTextOptions).toEqual([])
    })
  })

  describe('attributes', () => {
    it('escapes hostile attribute names and values', () => {
      const html = render('button', {
        context: {
          text: 'Save',
          attributes: {
            [HOSTILE_PAYLOAD]: HOSTILE_PAYLOAD
          }
        }
      })

      expect(html).not.toContain('<img src=x')
    })
  })

  describe('html options', () => {
    it('renders trusted HTML unescaped, by design', () => {
      const html = render('warning-text', {
        context: {
          html: '<b>Trusted markup</b>',
          iconFallbackText: 'Warning'
        }
      })

      expect(html).toContain('<b>Trusted markup</b>')
    })
  })
})

import { sanitiseFormValues } from './utils.mjs'

describe('sanitiseFormValues', () => {
  it('strips markup from strings', () => {
    expect(
      sanitiseFormValues({
        detail: '"><img src=x onerror=alert(1)>'
      })
    ).toEqual({ detail: '">' })
  })

  it('strips markup from nested values', () => {
    expect(
      sanitiseFormValues({
        name: ['<script>alert(1)</script>Ada', { last: '<b>Lovelace</b>' }]
      })
    ).toEqual({ name: ['alert(1)Ada', { last: 'Lovelace' }] })
  })

  it('leaves other values untouched', () => {
    expect(
      sanitiseFormValues({
        'do-you-want-a-reply': 'yes',
        count: 3,
        checked: true,
        missing: undefined
      })
    ).toEqual({
      'do-you-want-a-reply': 'yes',
      count: 3,
      checked: true,
      missing: undefined
    })
  })
})

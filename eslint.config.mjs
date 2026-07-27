import tsParser from '@typescript-eslint/parser'
import tseslint from 'typescript-eslint'

import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import esX from 'eslint-plugin-es-x'
import importPlugin from 'eslint-plugin-import'
import jest from 'eslint-plugin-jest'
import jestDom from 'eslint-plugin-jest-dom'
import jsdoc from 'eslint-plugin-jsdoc'
import markdown from 'eslint-plugin-markdown'
import n from 'eslint-plugin-n'
import promise from 'eslint-plugin-promise'
import globals from 'globals'
import neostandard, { resolveIgnoresFromGitignore } from 'neostandard'

/**
 * Merge the rules from one or more flat config objects into a single object.
 * Used to apply a preset's rules regardless of the `files` it scopes itself to,
 * matching the behaviour of the legacy `extends` key.
 *
 * @param {import('eslint').Linter.Config | import('eslint').Linter.Config[]} config - Flat config (object or array)
 * @returns {import('eslint').Linter.RulesRecord} Merged rules
 */
function rulesOf(config) {
  return (Array.isArray(config) ? config : [config]).reduce(
    (rules, entry) => ({ ...rules, ...entry.rules }),
    {}
  )
}

// Files linted as JavaScript, including code blocks extracted from markdown
const jsFiles = ['**/*.{cjs,js,mjs}', '**/*.md/*.{cjs,js,mjs}']

export default [
  {
    // Migrated from `ignorePatterns`, plus the `.gitignore` entries that were
    // previously passed via the (now removed) `--ignore-path` CLI option
    ignores: [
      ...resolveIgnoresFromGitignore(),

      '**/dist/**',
      '**/vendor/**',

      'node_modules',
      'node_modules/.*',

      // Prevent CHANGELOG history changes
      'CHANGELOG.md'
    ]
  },

  {
    // ESLint 9 reports unused disable directives by default, but the legacy
    // config (ESLint 8) did not – keep the previous behaviour
    linterOptions: {
      reportUnusedDisableDirectives: 'off'
    }
  },

  // Standard style (flat config successor to `eslint-config-standard`)
  ...neostandard(),

  {
    name: 'govuk-frontend/javascript',
    files: jsFiles,
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      },
      globals: {
        ...globals.node
      }
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      import: importPlugin,
      jsdoc,
      n,
      promise,
      jest,
      'jest-dom': jestDom
    },
    settings: {
      jsdoc: {
        // Allows us to use type declarations that exist in our dependencies
        mode: 'typescript',
        tagNamePreference: {
          // TypeDoc doesn't understand '@abstract' but '@virtual'
          abstract: 'virtual'
        }
      }
    },
    rules: {
      ...rulesOf(js.configs.recommended),
      ...rulesOf(importPlugin.flatConfigs.recommended),
      ...rulesOf(jest.configs['flat/style']),
      ...rulesOf(jestDom.configs['flat/recommended']),
      ...rulesOf(jsdoc.configs['flat/recommended-typescript-flavor']),
      ...rulesOf(n.configs['flat/recommended']),
      ...rulesOf(promise.configs['flat/recommended']),

      // Access import namespace (e.g. GOVUKFrontend) using string keys
      'import/namespace': [
        'error',
        {
          allowComputed: true
        }
      ],

      // Check import or require statements are A-Z ordered
      'import/order': [
        'error',
        {
          alphabetize: { order: 'asc' },
          'newlines-between': 'always'
        }
      ],

      // Check for valid formatting
      'jsdoc/check-line-alignment': [
        'warn',
        'never',
        {
          wrapIndent: '  '
        }
      ],

      // JSDoc blocks can use `@preserve` to prevent removal
      'jsdoc/check-tag-names': [
        'warn',
        {
          definedTags: ['preserve']
        }
      ],

      // JSDoc blocks are optional by default
      'jsdoc/require-jsdoc': 'off',

      // JSDoc @param required in (optional) blocks but
      // @param description is not necessary by default
      'jsdoc/require-param-description': 'off',
      'jsdoc/require-param': 'error',

      // Require hyphens before param description
      // Aligns with TSDoc style: https://tsdoc.org/pages/tags/param/
      'jsdoc/require-hyphen-before-param-description': 'warn',

      // Maintain new line after description
      'jsdoc/tag-lines': [
        'warn',
        'never',
        {
          startLines: 1
        }
      ],

      // Ignore `govuk-frontend` exports as they require auto-generated files
      'import/no-unresolved': ['error', { ignore: ['govuk-frontend'] }],
      'n/no-missing-import': ['error', { allowModules: ['govuk-frontend'] }],
      'n/no-missing-require': ['error', { allowModules: ['govuk-frontend'] }],

      // Automatically use template strings
      'no-useless-concat': 'error',
      'prefer-template': 'error',

      // Flow control – avoid continue and else blocks after return statements
      // in if statements
      'no-continue': 'error',
      'no-else-return': 'error',

      // Avoid hard to read multi assign statements
      'no-multi-assign': 'error'
    }
  },

  {
    // CommonJS files (the project is not `"type": "module"`)
    files: ['**/*.{cjs,js}', '**/*.md/*.{cjs,js}'],
    languageOptions: {
      sourceType: 'commonjs'
    }
  },

  {
    // The published package supports much older Node.js than the repository
    // itself (see its `engines`), so pin the version `eslint-plugin-n` checks
    // against – matching the `settings` from `packages/govuk-frontend/.eslintrc.js`
    files: [
      'packages/govuk-frontend/**/*.{cjs,js,mjs}',
      'packages/govuk-frontend/**/*.md/*.{cjs,js,mjs}'
    ],
    settings: {
      n: {
        version: '^18.12.0'
      }
    },
    rules: {
      // Browser globals and newer built-ins that `eslint-plugin-n` (v17's
      // updated Node.js API data) now flags against the pinned version above,
      // but that the code already relies on
      'n/no-unsupported-features/node-builtins': [
        'error',
        {
          ignores: ['CustomEvent', 'sessionStorage', 'fs.globSync']
        }
      ]
    }
  },

  {
    // Extensions required for ESM import
    files: ['**/*.mjs'],
    rules: {
      'import/extensions': [
        'error',
        'always',
        {
          ignorePackages: true,
          pattern: {
            cjs: 'always',
            js: 'always',
            mjs: 'always'
          }
        }
      ]
    }
  },

  {
    files: [
      '**/*.test.{cjs,js,mjs}',

      // Matches the `.eslintrc.js` that enabled the Jest environment
      // for our shared Jest helpers
      'shared/helpers/jest/**/*.{cjs,js,mjs}'
    ],
    languageOptions: {
      globals: {
        ...globals.jest
      }
    }
  },

  {
    // Matches Puppeteer environment in jest.config.mjs
    // to ignore unknown Jest Puppeteer globals
    files: ['**/*.puppeteer.test.{js,mjs}'],
    languageOptions: {
      globals: {
        page: 'readonly',
        browser: 'readonly',
        jestPuppeteer: 'readonly'
      }
    }
  },

  // Add plugin for markdown `*.md` code blocks (processor + code block rules)
  ...markdown.configs.recommended,

  {
    // Code blocks in markdown cannot be type checked
    ...tseslint.configs.disableTypeChecked,
    files: ['**/*.md/*.{cjs,js,mjs}']
  },

  {
    files: [
      '**/coding-standards/component-options.md/*.{cjs,js,mjs}',
      '**/coding-standards/js.md/*.{cjs,js,mjs}'
    ],
    languageOptions: {
      globals: {
        ...globals.browser
      }
    },
    rules: {
      // Ignore unused example code
      'no-new': 'off',
      'no-undef': 'off',
      'no-unused-expressions': 'off',
      'no-unused-vars': 'off',
      'no-useless-constructor': 'off',

      // Ignore paths to example modules
      'import/no-unresolved': 'off',
      'n/no-missing-import': 'off'
    }
  },

  {
    // Component source (migrated from `packages/govuk-frontend/.eslintrc.js`)
    name: 'govuk-frontend/src',
    files: ['packages/govuk-frontend/src/govuk/**/*.mjs'],
    ignores: ['**/*.test.mjs'],
    languageOptions: {
      parserOptions: {
        // Note: Allow ES2015 for import/export syntax
        ecmaVersion: 2015
      },
      globals: {
        ...globals.browser
      }
    },
    plugins: {
      'es-x': esX
    },
    rules: {
      ...rulesOf(tseslint.configs.strictTypeChecked),
      ...rulesOf(tseslint.configs.stylisticTypeChecked),
      ...rulesOf(esX.configs['flat/restrict-to-es2015']),

      // Allow void return shorthand in arrow functions
      '@typescript-eslint/no-confusing-void-expression': [
        'error',
        {
          ignoreArrowShorthand: true
        }
      ],

      // Check type support for template string implicit `.toString()`
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        {
          allowBoolean: true,
          allowNumber: true
        }
      ],

      // Babel transpiles ES2020 class fields
      'es-x/no-class-fields': 'off',

      // Babel transpiles ES2022 class instance fields
      'es-x/no-class-instance-fields': 'off',

      // Babel transpiles ES2022 class static fields
      'es-x/no-class-static-fields': 'off',

      // Babel transpiles optional catch binding
      'es-x/no-optional-catch-binding': 'off',

      // ES modules include ES2016 '[].includes()' coverage
      // https://browsersl.ist/#q=supports+es6-module+and+not+supports+array-includes
      'es-x/no-array-prototype-includes': 'off',

      // Babel transpiles ES2020 `??` nullish coalescing
      'es-x/no-nullish-coalescing-operators': 'off',

      // ES modules include ES2017 'Object.entries()' coverage
      // https://browsersl.ist/#q=supports+es6-module+and+not+supports+object-entries
      'es-x/no-object-entries': 'off',

      // Babel transpiles ES2020 optional chaining
      'es-x/no-optional-chaining': 'off',

      // JSDoc blocks are mandatory in source code
      'jsdoc/require-jsdoc': [
        'error',
        {
          enableFixer: false,
          require: {
            ClassDeclaration: true,
            ClassExpression: true,
            FunctionExpression: false,
            MethodDefinition: true
          }
        }
      ],

      // JSDoc @param required in (mandatory) blocks but
      // @param description is necessary in source code
      'jsdoc/require-param-description': 'warn',
      'jsdoc/require-param': 'error'
    }
  },

  {
    // Prototype kit (migrated from `packages/govuk-frontend/.eslintrc.js`)
    ...tseslint.configs.disableTypeChecked,
    name: 'govuk-frontend/prototype-kit',
    files: ['packages/govuk-frontend/src/govuk-prototype-kit/**/*.js'],
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      sourceType: 'module',
      globals: {
        ...globals.browser
      }
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,

      // Allow browser import `govuk-frontend.min.js`
      'n/no-missing-import': 'off'
    }
  },

  {
    // This flat config imports dev tooling published with an `exports` map and
    // no `main`, which `eslint-plugin-import`'s default resolver cannot follow.
    // It is excluded from the TypeScript project (see `tsconfig.dev.json`), so
    // parse it without the type-aware project service too
    files: ['eslint.config.mjs'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: false
      }
    },
    settings: {
      'import/core-modules': ['@typescript-eslint/parser', 'typescript-eslint']
    }
  },

  // Keep `eslint-config-prettier` last to disable formatting rules
  prettier
]

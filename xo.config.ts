import { type FlatXoConfig } from 'xo';

export default [{
  space: 2,
  semicolon: true,
  linterOptions: {
    reportUnusedDisableDirectives: 'error',
    reportUnusedInlineConfigs: 'error',
  },
}, {
  ignores: ['./package.json', './test/smoke/*'],
}, {
  rules: {
    'curly': ['error', 'multi-line'],
    'no-bitwise': 'off',
    'capitalized-comments': 'off',
    'no-implicit-coercion': ['error', {
      allow: ['+'],
    }],
    'complexity': ['error', {
      variant: 'modified',
      max: 25,
    }],
    'new-cap': ['error', {
      capIsNewExceptionPattern: '^(?:Accurate)?DW',
    }],
    '@stylistic/quotes': ['error', 'single', {
      avoidEscape: true,
      allowTemplateLiterals: 'avoidEscape',
    }],
    '@stylistic/quote-props': ['error', 'consistent-as-needed'],
    '@stylistic/brace-style': ['error', 'stroustrup', {
      allowSingleLine: true,
    }],
    '@stylistic/array-bracket-newline': 'off',
    '@stylistic/array-bracket-spacing': 'off',
    '@stylistic/array-element-newline': 'off',
    '@stylistic/function-call-argument-newline': 'off',
    '@stylistic/object-curly-spacing': 'off',
    '@stylistic/object-curly-newline': 'off',
    '@stylistic/list-style': ['error', {
      empty: 'never',
      singleLine: { spacing: 'never' },
      multiLine: { minItems: 1 },
      overrides: {
        '{}': {
          singleLine: { spacing: 'always' },
          multiLine: { minItems: 1 },
        },
        '()': 'off',
        '<>': 'off',
      },
    }],
    '@stylistic/no-multi-spaces': ['error', {
      ignoreEOLComments: true,
    }],
    '@stylistic/space-before-function-paren': ['error', {
      anonymous: 'always',
      named: 'never',
      asyncArrow: 'always',
      catch: 'always',
    }],
    '@stylistic/space-infix-ops': ['warn', {
      ignoreOperators: ['*', '/', '**', '+='],
    }],
    '@stylistic/no-mixed-operators': ['error', {
      groups: [
        ['&', '|', '^', '~', '<<', '>>', '>>>'],
        ['==', '!=', '===', '!==', '>', '>=', '<', '<='],
        ['&&', '||'],
        ['in', 'instanceof'],
      ],
      allowSamePrecedence: true,
    }],
    'no-redeclare': 'off',
    '@typescript-eslint/no-redeclare': 'off', // checked by tsc
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    '@typescript-eslint/naming-convention': 'off',
    '@typescript-eslint/triple-slash-reference': 'off',
    '@typescript-eslint/switch-exhaustiveness-check': ['error', {
      allowDefaultCaseForExhaustiveSwitch: false,
      considerDefaultExhaustiveForUnions: true,
      requireDefaultForNonUnion: false,
    }],
    '@typescript-eslint/strict-boolean-expressions': ['error', {
      allowAny: false,
      allowNullableBoolean: false,
      allowNullableEnum: false,
      allowNullableNumber: false,
      allowNullableObject: true,
      allowNullableString: true,
      allowNumber: true,
      allowString: true,
    }],
    'jsdoc/check-indentation': 'off',
    'jsdoc/require-asterisk-prefix': 'off',
    'unicorn/new-for-builtins': 'off',
    'unicorn/prefer-at': 'off',
    'unicorn/no-break-in-nested-loop': 'off',
    'unicorn/name-replacements': 'off',
    'unicorn/prefer-math-constants': 'off',
    'unicorn/consistent-boolean-name': 'off',
    'unicorn/no-negated-condition': 'off',
    'unicorn/no-constant-zero-expression': 'off',
    'unicorn/prefer-number-is-safe-integer': 'off',
    'unicorn/prefer-simple-condition-first': 'off',
    'unicorn/prefer-bigint-literals': 'off',
    'unicorn/prefer-math-trunc': 'off',
    'unicorn/switch-case-braces': ['error', 'avoid'],
    'unicorn/prefer-iterator-to-array': 'off',
    'unicorn/numeric-separators-style': ['error', {
      onlyIfContainsSeparator: true,
    }],
    'regexp/prefer-named-capture-group': 'off',
    'require-unicode-regexp': 'off',
    'n/prefer-global/process': 'off',
  },
}, {
  files: ['src/pre/*'],
  rules: {
    '@stylistic/max-len': 'off',
    'unicorn/no-zero-fractions': 'off',
  },
}, {
  files: ['test/**/*'],
  rules: {
    'import-x/order': ['error', {
      'newlines-between': 'always-and-inside-groups',
    }],
    '@typescript-eslint/dot-notation': 'off',
    'import-x/no-unassigned-import': ['error', {
      allow: ['**/prerun.ts', '**/pre/*'],
    }],
  },
}] satisfies FlatXoConfig;

export default {
  plugins: ['./tools/stylelint/bem-class-pattern.js'],
  extends: ['stylelint-config-standard-scss', 'stylelint-config-recommended-vue/scss'],
  rules: {
    // Группы токенов разделены пустыми строками ради читаемости.
    'custom-property-empty-line-before': null,
    // Проверку классов делает локальное правило с поддержкой вложенности SCSS.
    'selector-class-pattern': null,
    'protocolist/bem-class-pattern': true,
    // Стили по тегам допустимы только в глобальной базе (src/styles), в компонентах только классы.
    'selector-max-type': [0, { ignore: ['compounded'] }],
    'selector-max-id': 0,
    'max-nesting-depth': [2, { ignore: ['pseudo-classes'], ignoreAtRules: ['media', 'supports'] }],
  },
  overrides: [
    {
      files: ['src/styles/**/*.scss'],
      rules: {
        'selector-max-type': null,
      },
    },
  ],
};

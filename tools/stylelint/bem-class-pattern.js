// Локальное правило Stylelint: проверяет имена классов по BEM с учётом вложенности SCSS (`&__element`).
// Встроенное selector-class-pattern в Stylelint 18 не раскрывает `&`, поэтому `.block { &__Bad {} }` не ловилось.
import stylelint from 'stylelint';
import resolveNestedSelector from 'postcss-resolve-nested-selector';
import selectorParser from 'postcss-selector-parser';

const ruleName = 'protocolist/bem-class-pattern';
const BEM = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?$/;

const messages = stylelint.utils.ruleMessages(ruleName, {
  rejected: (name) => `Класс ".${name}" не по BEM (block__element--modifier, kebab-case)`,
});

const rule = (enabled) => (root, result) => {
  if (!enabled) return;
  root.walkRules((node) => {
    if (node.parent?.type === 'atrule' && /keyframes$/i.test(node.parent.name)) return;
    const seen = new Set();
    for (const selector of node.selectors) {
      for (const resolved of resolveNestedSelector(selector, node)) {
        selectorParser((sel) => {
          sel.walkClasses((cls) => {
            if (BEM.test(cls.value) || seen.has(cls.value)) return;
            seen.add(cls.value);
            stylelint.utils.report({
              ruleName,
              result,
              node,
              message: messages.rejected(cls.value),
              word: cls.value,
            });
          });
        }).processSync(resolved);
      }
    }
  });
};

rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);

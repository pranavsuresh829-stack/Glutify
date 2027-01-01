// Non-real form routing ID used only for unit tests.
process.env.NEXT_PUBLIC_FEEDBACK_FORM_ID = "00000000-0000-4000-8000-000000000000";
process.env.NEXT_PUBLIC_FEEDBACK_UI_ENABLED = "true";
// Test-only CommonJS loader; uses the project's TypeScript dev dependency.
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(result.outputText, filename);
};

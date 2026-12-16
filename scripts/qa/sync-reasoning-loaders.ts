import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(
  new URL("../../src/lib/examStudy/families/reasoning/", import.meta.url),
);
const target = resolve(root, "loaders.generated.ts");
const barrels = [
  "elementary34",
  "elementary56",
  "middle1",
  "middle12",
  "middleAdvanced",
  "middle3",
];
const command = "node --import tsx scripts/qa/sync-reasoning-loaders.ts";

type Import = { specifier: string; name: string };
type Element = { binding: Import; spread?: boolean };
type Binding = Import | Element[];

function namedImports(
  list: ts.NamedImports | ts.NamedExports,
  specifier: string,
) {
  return list.elements
    .filter((item) => !item.isTypeOnly)
    .map(
      (item) =>
        [
          item.name.text,
          { specifier, name: item.propertyName?.text ?? item.name.text },
        ] as const,
    );
}

/** Open barrels that only pass through imports or arrange them into arrays. */
function readBarrel(file: string): Map<string, Binding> | undefined {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const imports = new Map<string, Import>();
  const exports = new Map<string, Binding>();
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const clause = statement.importClause;
      if (!clause || !ts.isStringLiteral(statement.moduleSpecifier)) return;
      if (clause.isTypeOnly) continue;
      const specifier = statement.moduleSpecifier.text;
      if (clause.name)
        imports.set(clause.name.text, { specifier, name: "default" });
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) {
        imports.set(bindings.name.text, { specifier, name: "*" });
      } else if (bindings) {
        for (const [name, binding] of namedImports(bindings, specifier))
          imports.set(name, binding);
      }
    } else if (ts.isExportDeclaration(statement)) {
      if (statement.isTypeOnly) continue;
      const { exportClause, moduleSpecifier } = statement;
      if (!exportClause || !ts.isNamedExports(exportClause)) return;
      if (moduleSpecifier) {
        if (!ts.isStringLiteral(moduleSpecifier)) return;
        for (const [name, binding] of namedImports(
          exportClause,
          moduleSpecifier.text,
        ))
          exports.set(name, binding);
      } else {
        for (const item of exportClause.elements) {
          if (item.isTypeOnly) continue;
          const binding = imports.get(
            item.propertyName?.text ?? item.name.text,
          );
          if (!binding) return;
          exports.set(item.name.text, binding);
        }
      }
    } else if (ts.isVariableStatement(statement)) {
      if (
        !statement.modifiers?.some(
          (item) => item.kind === ts.SyntaxKind.ExportKeyword,
        )
      )
        return;
      if (!(statement.declarationList.flags & ts.NodeFlags.Const)) return;
      for (const { name, initializer } of statement.declarationList
        .declarations) {
        if (
          !ts.isIdentifier(name) ||
          !initializer ||
          !ts.isArrayLiteralExpression(initializer)
        )
          return;
        const elements: Element[] = [];
        for (const value of initializer.elements) {
          if (ts.isIdentifier(value)) {
            const binding = imports.get(value.text);
            if (!binding || binding.name === "*") return;
            elements.push({ binding });
          } else if (
            ts.isPropertyAccessExpression(value) &&
            ts.isIdentifier(value.expression)
          ) {
            const namespace = imports.get(value.expression.text);
            if (namespace?.name !== "*") return;
            elements.push({ binding: { ...namespace, name: value.name.text } });
          } else if (
            ts.isSpreadElement(value) &&
            ts.isCallExpression(value.expression) &&
            value.expression.expression.getText(source) === "Object.values" &&
            value.expression.arguments.length === 1 &&
            ts.isIdentifier(value.expression.arguments[0])
          ) {
            const binding = imports.get(value.expression.arguments[0].text);
            if (binding?.name !== "*") return;
            elements.push({ binding, spread: true });
          } else {
            return;
          }
        }
        exports.set(name.text, elements);
      }
    } else if (
      !ts.isTypeAliasDeclaration(statement) &&
      !ts.isInterfaceDeclaration(statement)
    ) {
      return;
    }
  }
  return exports;
}

function generate() {
  const leaves = new Set<string>();
  const parsed = new Map<string, ReturnType<typeof readBarrel>>();
  function exportsOf(file: string) {
    if (!parsed.has(file)) parsed.set(file, readBarrel(file));
    return parsed.get(file);
  }
  function expression(file: string, binding: Binding): string {
    if (Array.isArray(binding)) {
      const values = binding.map(
        ({ binding, spread }) =>
          `      ${spread ? "..." : ""}${expression(file, binding)},`,
      );
      return `[\n${values.join("\n")}\n    ]`;
    }
    const { specifier, name } = binding;
    const moduleFile = ts.resolveModuleName(
      specifier,
      file,
      { moduleResolution: ts.ModuleResolutionKind.Bundler },
      ts.sys,
    ).resolvedModule?.resolvedFileName;
    if (
      !moduleFile ||
      !moduleFile.startsWith(root) ||
      !moduleFile.endsWith(".ts")
    )
      throw new Error(
        `추론 저작 경로를 찾을 수 없습니다: ${file} → ${specifier}`,
      );
    const nested = exportsOf(moduleFile);
    if (nested?.size) {
      if (name === "*")
        return expression(
          file,
          [...nested.keys()]
            .sort()
            .map((name) => ({ binding: { specifier, name } })),
        );
      const next = nested.get(name);
      if (!next)
        throw new Error(
          `추론 export를 찾을 수 없습니다: ${moduleFile} → ${name}`,
        );
      return expression(moduleFile, next);
    }
    const key = `./${relative(root, moduleFile).slice(0, -3)}`;
    leaves.add(key);
    const namespace = `modules[${JSON.stringify(key)}]`;
    return name === "*"
      ? `Object.values(${namespace})`
      : `${namespace}.${name}`;
  }

  const sources = new Map<string, string>();
  for (const name of barrels) {
    const file = resolve(root, `${name}.ts`);
    const exports = exportsOf(file);
    if (!exports) throw new Error(`추론 묶음 형식을 확인하세요: ${file}`);
    for (const [name, binding] of exports) {
      if (sources.has(name))
        throw new Error(`추론 export가 중복됩니다: ${name}`);
      sources.set(name, expression(file, binding));
    }
  }

  return [
    `// Generated by ${command} --write.`,
    "",
    "// prettier-ignore",
    "const loaders = {",
    ...[...leaves].sort().map((path) => {
      const key = JSON.stringify(path);
      return `  ${key}: () => import(${key}),`;
    }),
    "};",
    "",
    "type Modules = {",
    "  [K in keyof typeof loaders]: Awaited<ReturnType<(typeof loaders)[K]>>;",
    "};",
    "",
    "export async function loadReasoningSources() {",
    "  const modules = Object.fromEntries(",
    "    await Promise.all(",
    "      Object.entries<() => Promise<object>>(loaders).map(",
    "        async ([key, load]) => [key, await load()],",
    "      ),",
    "    ),",
    "  ) as Modules;",
    "  // prettier-ignore",
    "  return {",
    ...[...sources.keys()]
      .sort()
      .map((name) => `    ${name}: ${sources.get(name)},`),
    "  };",
    "}",
    "",
  ].join("\n");
}

const generated = generate();
if (process.argv.includes("--write")) {
  writeFileSync(target, generated);
} else if (!existsSync(target) || readFileSync(target, "utf8") !== generated) {
  throw new Error(`추론 로더 표를 갱신하세요. ${command} --write`);
}

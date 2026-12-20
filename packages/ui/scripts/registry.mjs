import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const path = name => fileURLToPath(new URL(name, import.meta.url));
const configPath = path("../tsconfig.json");
const config = ts.readConfigFile(configPath, ts.sys.readFile).config;
const parsed = ts.parseJsonConfigFileContent(config, ts.sys, path("../"));
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();
const previewFile = path("../../../examples/ui-workbench/app/views/previews.tsx");
const previews = new Map();
const previewSource = ts.createSourceFile(previewFile, readFileSync(previewFile, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function collect(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText() === "previews") {
    let initializer = node.initializer;
    if (initializer && ts.isSatisfiesExpression(initializer)) initializer = initializer.expression;
    if (initializer && ts.isObjectLiteralExpression(initializer)) {
      for (const property of initializer.properties) {
        if (ts.isPropertyAssignment(property)) previews.set(property.name.getText(), property.initializer.getText());
      }
    }
  }
  ts.forEachChild(node, collect);
}
collect(previewSource);

const groups = {
  layout: ["Layout", "Compose with UI primitives inside Theme. Use spacing tokens for padding and gaps."],
  content: ["Content", "Place in a layout primitive or semantic content surface inside Theme."],
  controls: ["Controls and forms", "Use a visible label, FormField, or an accessible name. Pass values and change handlers for controlled controls."],
  navigation: ["Navigation", "Supply app-owned destinations and callbacks. Compose navigation surfaces inside shell regions."],
  data: ["Data", "Pass display-ready rows and stable keys. Keep data loading and business logic in the app."],
  workspace: ["Workspace", "Compose in ApplicationShell or Panel. Supply host data and operations as props."],
  feedback: ["Feedback", "Keep feedback close to its trigger. Manage overlay visibility through open and onOpenChange."],
  shell: ["Shell", "Wrap with Theme. Supply only the regions the app needs and use a unique layoutKey for persistence."],
};
const specific = {
  CollapsibleSection: "Group tool or sidebar content under a clickable heading. Header actions remain available when collapsed. Use open/onOpenChange for controlled expansion or defaultOpen for independent state.",
  Form: "Compose with FormField and a Button with type=submit. Submit returns FormData.",
  FormField: "Wrap one control. Input-family controls and Textarea use the label and validation context automatically.",
  ButtonGroup: "Use Button or IconButton children.",
  TreeView: "Use stable item IDs. Labels select nodes and chevron handles expand or collapse branches. onSelect fires for both; onLabelClick and onHandleClick distinguish the targets.",
  Tabs: "Supply a stable ID per tab and optionally a React panel as content.",
  DataGrid: "Set sortValue for sortable columns and provide selected/onSelect for single selection.",
  CodeEditor: "Supply controlled source and onChange for editing. Use Shift+Tab to leave the editor.",
  Terminal: "Provide a transcript and handle commands in the host. The component does not execute processes.",
  Chat: "Provide message data and compose PromptInput as the optional child.",
  SplitPane: "Use first and second for the pane content. For controlled sizing pass value and onResize.",
  Markdown: "Pass Markdown source. HTML in the source stays inert.",
};
const components = [];
for (const [file, [category, rule]] of Object.entries(groups)) {
  const source = program.getSourceFile(path(`../src/${file}.tsx`));
  for (const node of source.statements) {
    if (!ts.isFunctionDeclaration(node) || !node.name || !node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    const name = node.name.text;
    const parameter = node.parameters[0];
    const defaults = new Map();
    if (parameter && ts.isObjectBindingPattern(parameter.name)) {
      for (const binding of parameter.name.elements) {
        if (binding.initializer) defaults.set(binding.propertyName?.getText() ?? binding.name.getText(), binding.initializer.getText());
      }
    }
    const properties = parameter ? checker.getPropertiesOfType(checker.getTypeAtLocation(parameter)).map(property => {
      const type = checker.getTypeOfSymbolAtLocation(property, parameter);
      const alternatives = (type.isUnion() ? type.types : [type]).filter(item => !(item.flags & ts.TypeFlags.Undefined));
      const values = alternatives.every(item => item.isLiteral() || item.flags & ts.TypeFlags.BooleanLiteral)
        ? alternatives.map(item => item.isLiteral() ? item.value : checker.typeToString(item) === "true") : undefined;
      return {
        name: property.name,
        type: checker.typeToString(type, parameter, ts.TypeFormatFlags.NoTruncation),
        required: !(property.flags & ts.SymbolFlags.Optional),
        allowedValues: values,
        default: defaults.get(property.name) ?? null,
      };
    }) : [];
    if (!previews.has(name)) throw new Error(`Missing preview for ${name}`);
    const description = ts.displayPartsToString(checker.getSymbolAtLocation(node.name).getDocumentationComment(checker));
    if (!description) throw new Error(`Missing description for ${name}`);
    components.push({ name, category, description, properties, composition: specific[name] ?? rule, example: previews.get(name) });
    previews.delete(name);
  }
}
if (previews.size) throw new Error(`Unexpected previews: ${[...previews.keys()].join(", ")}`);
writeFileSync(path("../registry.json"), JSON.stringify({ version: 1, package: "@deskmvc/ui", components }, null, 2) + "\n");
console.log(`Generated registry for ${components.length} components.`);

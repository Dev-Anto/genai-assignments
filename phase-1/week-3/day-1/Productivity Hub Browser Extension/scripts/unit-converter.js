import { convertUnit, formatUnitValue, getConversionDetails } from "./conversion-engine.js";
import { UNIT_CATEGORIES } from "./units-data.js";

function createSelect(className, labelText) {
  const select = document.createElement("select");
  select.className = className;
  select.setAttribute("aria-label", labelText);
  return select;
}

function createLabeledControl(labelText, control) {
  const label = document.createElement("label");
  label.className = "converter-control";
  const caption = document.createElement("span");
  caption.textContent = labelText;
  label.append(caption, control);
  return label;
}

export function renderUnitConverter(container, { preferences, onPreferencesChange }) {
  container.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "section-heading";
  const copy = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Unit Converter";
  const description = document.createElement("p");
  description.textContent = "Convert a quantity and compare it with every unit in its category.";
  copy.append(title, description);
  heading.append(copy);

  const categorySelect = createSelect("converter-select", "Unit category");
  for (const [key, category] of Object.entries(UNIT_CATEGORIES)) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = category.label;
    categorySelect.append(option);
  }
  categorySelect.value = UNIT_CATEGORIES[preferences.unitCategory]
    ? preferences.unitCategory
    : Object.keys(UNIT_CATEGORIES)[0];

  const valueInput = document.createElement("input");
  valueInput.className = "converter-value";
  valueInput.type = "text";
  valueInput.inputMode = "decimal";
  valueInput.autocomplete = "off";
  valueInput.placeholder = "e.g. 1.25 or 1e3";
  valueInput.setAttribute("aria-label", "Value to convert");

  const fromSelect = createSelect("converter-select", "Convert from");
  const toSelect = createSelect("converter-select", "Convert to");
  const swapButton = document.createElement("button");
  swapButton.className = "secondary-button converter-swap";
  swapButton.type = "button";
  swapButton.textContent = "Swap";
  swapButton.setAttribute("aria-label", "Swap source and target units");

  const controls = document.createElement("div");
  controls.className = "converter-grid";
  const unitsRow = document.createElement("div");
  unitsRow.className = "converter-units";
  unitsRow.append(
    createLabeledControl("From", fromSelect),
    swapButton,
    createLabeledControl("To", toSelect)
  );
  controls.append(
    createLabeledControl("Category", categorySelect),
    createLabeledControl("Quantity", valueInput),
    unitsRow
  );

  const actions = document.createElement("div");
  actions.className = "converter-actions";
  const copyResultButton = document.createElement("button");
  copyResultButton.className = "secondary-button";
  copyResultButton.type = "button";
  copyResultButton.textContent = "Copy result";
  const clearButton = document.createElement("button");
  clearButton.className = "secondary-button";
  clearButton.type = "button";
  clearButton.textContent = "Clear";
  actions.append(copyResultButton, clearButton);

  const resultPanel = document.createElement("section");
  resultPanel.className = "converter-result";
  const resultLabel = document.createElement("p");
  resultLabel.className = "converter-result-label";
  resultLabel.textContent = "Converted result";
  const result = document.createElement("output");
  result.className = "converter-result-value";
  result.setAttribute("aria-live", "polite");
  result.textContent = "Enter a quantity to convert.";
  resultPanel.append(resultLabel, result);

  const formulaPanel = document.createElement("section");
  formulaPanel.className = "converter-explanation";
  const formulaTitle = document.createElement("h3");
  formulaTitle.textContent = "Formula";
  const formula = document.createElement("p");
  formula.className = "converter-formula";
  const explanation = document.createElement("p");
  explanation.className = "converter-explanation-text";
  formulaPanel.append(formulaTitle, formula, explanation);

  const tableSection = document.createElement("section");
  tableSection.className = "converter-table-section";
  const tableTitle = document.createElement("h3");
  tableTitle.textContent = "Equivalent in all units";
  const table = document.createElement("table");
  table.className = "converter-table";
  const tableHead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const label of ["Unit", "Converted Value"]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    headerRow.append(cell);
  }
  tableHead.append(headerRow);
  const tableBody = document.createElement("tbody");
  table.append(tableHead, tableBody);
  tableSection.append(tableTitle, table);

  const status = document.createElement("p");
  status.className = "converter-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  function rememberSettings() {
    const result = onPreferencesChange?.({
      unitCategory: categorySelect.value,
      unitFrom: fromSelect.value,
      unitTo: toSelect.value
    });
    result?.catch?.((error) => {
      status.textContent = `Could not save converter preferences: ${error.message}`;
      status.dataset.kind = "error";
    });
  }

  function populateUnits(sourceId = "", targetId = "") {
    const category = UNIT_CATEGORIES[categorySelect.value];
    fromSelect.replaceChildren();
    toSelect.replaceChildren();
    for (const unit of category.units) {
      const fromOption = document.createElement("option");
      fromOption.value = unit.id;
      fromOption.textContent = unit.label;
      fromSelect.append(fromOption);

      const toOption = document.createElement("option");
      toOption.value = unit.id;
      toOption.textContent = unit.label;
      toSelect.append(toOption);
    }

    fromSelect.value = category.units.some((unit) => unit.id === sourceId)
      ? sourceId
      : category.units[0].id;
    toSelect.value = category.units.some((unit) => unit.id === targetId)
      ? targetId
      : category.units[Math.min(1, category.units.length - 1)].id;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = "Copied to clipboard.";
      status.dataset.kind = "";
    } catch (error) {
      status.textContent = `Could not copy to clipboard: ${error.message}`;
      status.dataset.kind = "error";
    }
  }

  function clearResults() {
    result.textContent = "Enter a quantity to convert.";
    formula.textContent = "";
    explanation.textContent = "";
    tableBody.replaceChildren();
    copyResultButton.disabled = true;
  }

  function updateResult() {
    status.textContent = "";
    status.dataset.kind = "";
    tableBody.replaceChildren();
    if (valueInput.value.trim() === "") {
      clearResults();
      return;
    }

    const value = Number(valueInput.value);
    const category = UNIT_CATEGORIES[categorySelect.value];
    try {
      const precision = preferences.unitPrecision;
      const details = getConversionDetails(
        value,
        categorySelect.value,
        fromSelect.value,
        toSelect.value,
        precision
      );
      const formattedResult = formatUnitValue(details.converted, precision);
      const target = category.units.find((unit) => unit.id === toSelect.value);
      result.textContent = `${formattedResult} ${target.label}`;
      formula.textContent = details.formula;
      explanation.textContent = details.explanation;
      copyResultButton.disabled = false;

      for (const unit of category.units) {
        const row = document.createElement("tr");
        const unitCell = document.createElement("td");
        unitCell.textContent = unit.label;
        const valueCell = document.createElement("td");
        const convertedValue = convertUnit(value, categorySelect.value, fromSelect.value, unit.id);
        const valueWrap = document.createElement("div");
        valueWrap.className = "converter-table-value";
        const valueText = document.createElement("span");
        valueText.textContent = formatUnitValue(convertedValue, precision);
        const copyButton = document.createElement("button");
        copyButton.className = "converter-copy-unit";
        copyButton.type = "button";
        copyButton.textContent = "Copy";
        copyButton.setAttribute("aria-label", `Copy ${unit.label} value`);
        copyButton.addEventListener("click", () => copyText(valueText.textContent));
        valueWrap.append(valueText, copyButton);
        valueCell.append(valueWrap);
        row.append(unitCell, valueCell);
        tableBody.append(row);
      }
    } catch (error) {
      result.textContent = "";
      formula.textContent = "";
      explanation.textContent = "";
      tableBody.replaceChildren();
      copyResultButton.disabled = true;
      status.textContent = error.message;
      status.dataset.kind = "error";
    }
  }

  categorySelect.addEventListener("change", () => {
    populateUnits();
    rememberSettings();
    updateResult();
  });
  fromSelect.addEventListener("change", () => {
    rememberSettings();
    updateResult();
  });
  toSelect.addEventListener("change", () => {
    rememberSettings();
    updateResult();
  });
  valueInput.addEventListener("input", updateResult);
  swapButton.addEventListener("click", () => {
    const previousFrom = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = previousFrom;
    rememberSettings();
    updateResult();
  });
  copyResultButton.addEventListener("click", () => copyText(result.textContent));
  clearButton.addEventListener("click", () => {
    valueInput.value = "";
    status.textContent = "";
    status.dataset.kind = "";
    clearResults();
    valueInput.focus();
  });

  populateUnits(preferences.unitFrom, preferences.unitTo);
  copyResultButton.disabled = true;
  container.append(heading, controls, actions, resultPanel, formulaPanel, tableSection, status);
  return () => {};
}

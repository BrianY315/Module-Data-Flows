const fs = require("fs");
const path = require("path");
const vm = require("vm");

const script = fs.readFileSync(path.join(__dirname, "script.js"), "utf8");

function createElement(tagName) {
  let text = "";
  return {
    tagName,
    get textContent() {
      return text;
    },
    set textContent(value) {
      text = String(value);
    },
    cells: [],
    children: [],
    listeners: {},
    addEventListener(event, handler) {
      this.listeners[event] = handler;
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    click() {
      if (this.listeners.click) {
        this.listeners.click();
      }
    },
    insertCell(index) {
      const cell = createElement("td");
      this.cells.splice(index, 0, cell);
      return cell;
    },
  };
}

function createApp() {
  const header = createElement("tr");
  const placeholder = createElement("tr");
  const table = {
    rows: [header, placeholder],
    deleteRow(index) {
      this.rows.splice(index, 1);
    },
    insertRow(index) {
      const row = createElement("tr");
      this.rows.splice(index, 0, row);
      return row;
    },
  };
  const inputs = {
    title: { value: "" },
    author: { value: "" },
    pages: { value: "" },
    check: { checked: false },
  };
  const form = {
    listeners: {},
    checkValidity: () => true,
    addEventListener(event, handler) {
      this.listeners[event] = handler;
    },
    submit() {
      const event = {
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
      };
      this.listeners.submit(event);
      return event.defaultPrevented;
    },
  };
  const alerts = [];
  const alertRowCounts = [];
  const windowListeners = {};
  const document = {
    createElement,
    getElementById(id) {
      if (id === "display") return table;
      if (id === "book-form") return form;
      return inputs[id];
    },
  };
  const window = {
    addEventListener(event, handler) {
      windowListeners[event] = handler;
    },
  };
  const context = vm.createContext({
    alert(message) {
      alerts.push(message);
      alertRowCounts.push(table.rows.length);
    },
    document,
    window,
  });

  vm.runInContext(script, context);
  windowListeners.load();

  return { alerts, alertRowCounts, context, form, inputs, table };
}

function findRow(table, title) {
  return table.rows.find(
    (row) => row.cells[0] && row.cells[0].textContent === title
  );
}

test("renders the two sample books on page load", () => {
  const { table } = createApp();

  expect(table.rows).toHaveLength(3);
  expect(table.rows[1].cells[0].textContent).toBe("The Old Man and the Sea");
  expect(table.rows[2].cells[0].textContent).toBe("Robison Crusoe");
});

test.each([
  ["title", ""],
  ["author", ""],
  ["pages", ""],
])("rejects a book with a missing %s", (field, value) => {
  const { alerts, form, inputs, table } = createApp();
  inputs.title.value = "Dune";
  inputs.author.value = "Frank Herbert";
  inputs.pages.value = "412";
  inputs[field].value = value;

  form.submit();

  expect(alerts).toHaveLength(1);
  expect(table.rows).toHaveLength(3);
});

test("stores the entered author and read status", () => {
  const { form, inputs, table } = createApp();
  inputs.title.value = "Dune";
  inputs.author.value = "Frank Herbert";
  inputs.pages.value = "412";
  inputs.check.checked = true;

  expect(form.submit()).toBe(true);

  const row = findRow(table, "Dune");
  expect(row.cells[1].textContent).toBe("Frank Herbert");
  expect(row.cells[2].textContent).toBe("412");
  expect(row.cells[3].children[0].textContent).toBe("Yes");
});

test("trims book details and stores the page count as a number", () => {
  const { context, form, inputs, table } = createApp();
  inputs.title.value = "  Dune  ";
  inputs.author.value = "  Frank Herbert  ";
  inputs.pages.value = "412";

  form.submit();

  const row = findRow(table, "Dune");
  expect(row.cells[1].textContent).toBe("Frank Herbert");
  expect(vm.runInContext("myLibrary[myLibrary.length - 1].pages", context)).toBe(412);
  expect(vm.runInContext("myLibrary[0].pages", context)).toBe(252);
});

test.each(["0", "-1", "1.5", "1e999", "9007199254740992"])(
  "rejects an invalid page count: %s",
  (pages) => {
    const { alerts, form, inputs, table } = createApp();
    inputs.title.value = "Dune";
    inputs.author.value = "Frank Herbert";
    inputs.pages.value = pages;

    form.submit();

    expect(alerts).toHaveLength(1);
    expect(table.rows).toHaveLength(3);
  }
);

test.each(["title", "author"])("rejects whitespace-only %s", (field) => {
  const { alerts, form, inputs, table } = createApp();
  inputs.title.value = "Dune";
  inputs.author.value = "Frank Herbert";
  inputs.pages.value = "412";
  inputs[field].value = "   ";

  form.submit();

  expect(alerts).toHaveLength(1);
  expect(table.rows).toHaveLength(3);
});

test("does not add a book when an HTML form constraint fails", () => {
  const { alerts, form, inputs, table } = createApp();
  inputs.title.value = "Dune";
  inputs.author.value = "Frank Herbert";
  inputs.pages.value = "412";
  form.checkValidity = () => false;

  form.submit();

  expect(alerts).toHaveLength(1);
  expect(table.rows).toHaveLength(3);
});

test("toggles the displayed read status", () => {
  const { table } = createApp();
  const row = findRow(table, "Robison Crusoe");
  expect(row.cells[3].children[0].textContent).toBe("Yes");

  row.cells[3].children[0].click();

  expect(
    findRow(table, "Robison Crusoe").cells[3].children[0].textContent
  ).toBe("No");
});

test("renders user-provided book details as text", () => {
  const { form, inputs, table } = createApp();
  const title = "<img src=x onerror=alert(1)>";
  inputs.title.value = title;
  inputs.author.value = "<script>alert(1)</script>";
  inputs.pages.value = "12";

  form.submit();

  const row = findRow(table, title);
  expect(row.cells[0].textContent).toBe(title);
  expect(row.cells[1].textContent).toBe("<script>alert(1)</script>");
});

test("deletes only the selected book", () => {
  const { alerts, alertRowCounts, table } = createApp();
  const row = findRow(table, "The Old Man and the Sea");

  row.cells[4].children[0].click();

  expect(table.rows).toHaveLength(2);
  expect(table.rows[1].cells[0].textContent).toBe("Robison Crusoe");
  expect(alerts).toEqual(["You've deleted title: The Old Man and the Sea"]);
  expect(alertRowCounts).toEqual([2]);
});

test("book action buttons do not create duplicate IDs", () => {
  const { context, form, inputs, table } = createApp();
  inputs.author.value = "Author";
  inputs.pages.value = "1";
  for (let i = 0; i < 5; i++) {
    inputs.title.value = `Book ${i}`;
    form.submit();
  }

  const ids = table.rows.slice(1).flatMap((row) =>
    [row.cells[3].children[0], row.cells[4].children[0]]
      .map((button) => button.id)
      .filter((id) => id !== undefined && id !== "")
  );
  expect(new Set(ids).size).toBe(ids.length);
});

import { describe, expect, test } from "vitest"
import DEFAULT_FORM_INPUTS from "../src/defaults/defaultFormInputs"
import {
  checkForUnsupportedFeatures,
  generateCategoryHash,
  generateElementPropsFromSchemas,
} from "../src/utils"

// Widgets marker-template-spec Core V1 allows, apart from `hidden` (read-only by design).
const cases: [string, object, string][] = [
  ["updown", { type: "integer" }, "integer"],
  ["updown", { type: "number" }, "number"],
  ["range", { type: "integer" }, "integer"],
  ["range", { type: "number" }, "number"],
  ["text", { type: "string" }, "shortAnswer"],
  ["email", { type: "string" }, "shortAnswer"],
  ["email", { type: "string", format: "email" }, "shortAnswer"],
  ["uri", { type: "string", format: "uri" }, "shortAnswer"],
  ["textarea", { type: "string" }, "longAnswer"],
  ["password", { type: "string" }, "password"],
  ["date", { type: "string", format: "date" }, "date"],
  ["alt-date", { type: "string", format: "date" }, "date"],
  ["date-time", { type: "string", format: "date-time" }, "dateTime"],
  ["alt-datetime", { type: "string" }, "dateTime"],
  ["checkbox", { type: "boolean" }, "checkbox"],
  ["radio", { type: "boolean" }, "checkbox"],
  ["select", { type: "boolean" }, "checkbox"],
  ["select", { type: "string", enum: ["a"] }, "dropdown"],
  ["radio", { type: "string", enum: ["a"] }, "radio"],
  ["checkboxes", { type: "array", items: { type: "string", enum: ["a"] } }, "checkboxes"],
]

describe("Core V1 widgets", () => {
  test.each(cases)("%s on %o is editable and raises no diagnostics", (widget, field, category) => {
    const schema = { type: "object", properties: { item: field } }
    const uischema = { item: { "ui:widget": widget } }

    expect(checkForUnsupportedFeatures(schema, uischema, DEFAULT_FORM_INPUTS)).toEqual([])

    const [element] = generateElementPropsFromSchemas({
      schema,
      uischema,
      categoryHash: generateCategoryHash(DEFAULT_FORM_INPUTS),
    }) as any[]
    expect(element.compatibility).toEqual({ kind: "editable", category })
  })
})

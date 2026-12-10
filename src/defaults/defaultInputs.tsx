import React from "react"
import FBCheckbox from "../checkbox/FBCheckbox"
import CardEnumOptions from "../CardEnumOptions"
import { getRandomId } from "../utils"
import type { FormInput, CardComponentType, CardComponentPropsType } from "../types"

// specify the inputs required for a string type object
export const CardDefaultParameterInputs: CardComponentType = () => <div />

const getInputCardBodyComponent = ({ type }: { type: React.HTMLInputTypeAttribute }) =>
  function InputCardBodyComponent({
    parameters,
    onChange,
  }: {
    parameters: CardComponentPropsType
    onChange: (newParams: CardComponentPropsType) => void
  }) {
    return (
      <React.Fragment>
        <h5 className="text-xl">Default Value</h5>
        <input
          value={(parameters.default || "") as string | number}
          placeholder="Default"
          type={type}
          onChange={(ev) => onChange({ ...parameters, default: ev.target.value })}
          className="input text-base input-primary input-bordered w-full border-2 focus:!outline-secondary focus:!outline-[3px] focus:!outline-offset-0 focus:![--input-color:var(--color-secondary)]"
        />
      </React.Fragment>
    )
  }

const Checkbox: CardComponentType = ({ parameters, onChange }) => {
  return (
    <div className="card-boolean">
      <FBCheckbox
        onChangeValue={() => {
          onChange({
            ...parameters,
            default: parameters.default ? parameters.default !== true : true,
          })
        }}
        isChecked={parameters.default ? parameters.default === true : false}
        label="Default Unchecked or Checked"
      />
    </div>
  )
}

function MultipleChoice({
  parameters,
  onChange,
}: {
  parameters: CardComponentPropsType
  onChange: (newParams: CardComponentPropsType) => void
}) {
  // no longer needed
  const enumArray = Array.isArray(parameters.enum) ? parameters.enum : []

  const containsUnparsableString = enumArray.some((val) => {
    return isNaN(val as number)
  })
  const containsString =
    containsUnparsableString || enumArray.some((val) => typeof val === "string")
  const [isNumber, setIsNumber] = React.useState(!!enumArray.length && !containsString)
  const [elementId] = React.useState(getRandomId())
  return (
    <div className="card-enum">
      <h5 className="text-xl">Possible Values</h5>
      <FBCheckbox
        onChangeValue={() => {
          if (Array.isArray(parameters.enumNames)) {
            // remove the enumNames key entirely (Core V1 expects an array, never null)
            const { enumNames: _removed, ...rest } = parameters
            onChange(rest)
          } else {
            // create enumNames as a copy of enum values
            onChange({
              ...parameters,
              enumNames: enumArray.map((val) => `${val}`),
            })
          }
        }}
        isChecked={Array.isArray(parameters.enumNames)}
        label="Display different text label than the stored value"
        id={`${elementId}_different`}
      />
      <div className={containsUnparsableString || !enumArray.length ? "hidden" : ""}>
        <FBCheckbox
          onChangeValue={() => {
            if (containsString || !isNumber) {
              // attempt converting enum values into numbers
              try {
                const newEnum = enumArray.map((val) => {
                  let newNum = 0
                  if (val) newNum = parseFloat(val as string) || 0
                  if (Number.isNaN(newNum)) throw new Error(`Could not convert ${val}`)
                  return newNum
                })
                setIsNumber(true)
                onChange({
                  ...parameters,
                  enum: newEnum,
                })
              } catch (error) {
                console.error(error)
              }
            } else {
              // convert enum values back into strings
              const newEnum = enumArray.map((val) => `${val || 0}`)
              setIsNumber(false)
              onChange({
                ...parameters,
                enum: newEnum,
              })
            }
          }}
          isChecked={isNumber}
          disabled={containsUnparsableString}
          label="Force number"
          id={`${elementId}_forceNumber`}
        />
      </div>
      <CardEnumOptions
        initialValues={enumArray}
        names={
          Array.isArray(parameters.enumNames)
            ? parameters.enumNames.map((val) => `${val}`)
            : undefined
        }
        showNames={Array.isArray(parameters.enumNames)}
        onChange={(newEnum: Array<string>, newEnumNames?: Array<string>) =>
          onChange({
            ...parameters,
            enum: newEnum,
            enumNames: newEnumNames,
          })
        }
        type={isNumber ? "number" : "string"}
      />
    </div>
  )
}

function MultipleChoiceArray({
  parameters,
  onChange,
}: {
  parameters: CardComponentPropsType
  onChange: (newParams: CardComponentPropsType) => void
}) {
  const items = (parameters.items as any) || {}
  const enumArray = Array.isArray(items.enum) ? items.enum : []
  const [elementId] = React.useState(getRandomId())

  return (
    <div className="card-enum">
      <h5 className="text-xl">Options</h5>
      <FBCheckbox
        onChangeValue={() => {
          if (Array.isArray(items.enumNames)) {
            const { enumNames: _removed, ...restItems } = items
            onChange({ ...parameters, items: restItems })
          } else {
            onChange({
              ...parameters,
              items: { ...items, enumNames: enumArray.map((val: any) => `${val}`) },
            })
          }
        }}
        isChecked={Array.isArray(items.enumNames)}
        label="Display different text label than the stored value"
        id={`${elementId}_different`}
      />
      <CardEnumOptions
        initialValues={enumArray}
        names={
          Array.isArray(items.enumNames) ? items.enumNames.map((val: any) => `${val}`) : undefined
        }
        showNames={Array.isArray(items.enumNames)}
        onChange={(newEnum, newEnumNames) =>
          onChange({
            ...parameters,
            items: { ...items, enum: newEnum, enumNames: newEnumNames },
          })
        }
        type="string"
      />
    </div>
  )
}

const defaultInputs: { [key: string]: FormInput } = {
  dateTime: {
    displayName: "Date-Time",
    matchIf: [
      {
        types: ["string"],
        format: "date-time",
      },
      { types: ["string"], widget: "date-time" },
      { types: ["string"], widget: "date-time", format: "date-time" },
      { types: ["string"], widget: "alt-datetime" },
      { types: ["string"], widget: "alt-datetime", format: "date-time" },
    ],
    defaultDataSchema: {
      format: "date-time",
    },
    defaultUiSchema: {},
    type: "string",
    cardBody: getInputCardBodyComponent({ type: "datetime-local" }),
    modalBody: CardDefaultParameterInputs,
  },
  date: {
    displayName: "Date",
    matchIf: [
      {
        types: ["string"],
        format: "date",
      },
      { types: ["string"], widget: "date" },
      { types: ["string"], widget: "date", format: "date" },
      { types: ["string"], widget: "alt-date" },
      { types: ["string"], widget: "alt-date", format: "date" },
    ],
    defaultDataSchema: {
      format: "date",
    },
    defaultUiSchema: {},
    type: "string",
    cardBody: getInputCardBodyComponent({ type: "date" }),
    modalBody: CardDefaultParameterInputs,
  },
  time: {
    displayName: "Time",
    matchIf: [
      {
        types: ["string"],
        format: "time",
      },
    ],
    defaultDataSchema: {
      format: "time",
    },
    defaultUiSchema: {},
    type: "string",
    cardBody: getInputCardBodyComponent({ type: "time" }),
    modalBody: CardDefaultParameterInputs,
  },
  checkbox: {
    displayName: "Yes / No",
    matchIf: [
      {
        types: ["boolean"],
      },
      { types: ["boolean"], widget: "checkbox" },
      { types: ["boolean"], widget: "radio" },
      { types: ["boolean"], widget: "select" },
    ],
    defaultDataSchema: {},
    defaultUiSchema: {},
    type: "boolean",
    cardBody: Checkbox,
    modalBody: CardDefaultParameterInputs,
  },
  checkboxes: {
    displayName: "Checkboxes (Multi-select)",
    matchIf: [
      {
        types: ["array"],
        widget: "checkboxes",
      },
    ],
    defaultDataSchema: {
      items: { type: "string", enum: [] },
      uniqueItems: true,
    },
    defaultUiSchema: {
      "ui:widget": "checkboxes",
    },
    type: "array",
    cardBody: MultipleChoiceArray,
    modalBody: CardDefaultParameterInputs,
  },
  radio: {
    displayName: "Radio (Single-select)",
    matchIf: [
      {
        types: ["string", "number", "integer", "array", "boolean", "null"],
        widget: "radio",
        enum: true,
      },
    ],
    defaultDataSchema: { enum: [] },
    defaultUiSchema: {
      "ui:widget": "radio",
    },
    type: "string",
    cardBody: MultipleChoice,
    modalBody: CardDefaultParameterInputs,
  },
  dropdown: {
    displayName: "Dropdown",
    matchIf: [
      {
        types: ["string", "number", "integer", "array", "boolean", "null"],
        enum: true,
      },
      {
        types: ["string", "number", "integer", "array", "boolean", "null"],
        widget: "select",
        enum: true,
      },
    ],
    defaultDataSchema: { enum: [] },
    defaultUiSchema: {},
    type: "string",
    cardBody: MultipleChoice,
    modalBody: CardDefaultParameterInputs,
  },
}

export default defaultInputs

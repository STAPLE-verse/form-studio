"use client"

import React, { ReactElement, useEffect } from "react"
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd"
import Card from "./Card"
import Collapse from "./Collapse/Collapse"
import Section from "./Section"
import Add from "./Add"
import MarkdownDescriptionInput from "./MarkdownDescriptionInput"
import {
  parse,
  stringify,
  checkForUnsupportedFeatures,
  generateElementPropsFromSchemas,
  generateElementComponentsFromSchemas,
  addCardObj,
  addSectionObj,
  onDragEnd,
  generateCategoryHash,
  excludeKeys,
  DROPPABLE_TYPE,
} from "./utils"
import DEFAULT_FORM_INPUTS from "./defaults/defaultFormInputs"
import type { Mods, InitParameters, AddFormObjectParametersType } from "./types"
import { builderControlAppearanceClass } from "./controlAppearance"
import { FormExtensionOutlet } from "./extensions/outlets"
import { useOptionalFormStudio } from "./FormStudioContext"
import {
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  DocumentDuplicateIcon,
} from "@heroicons/react/24/outline"
import CopyFromFormModal from "./CopyFromFormModal"
import { addCopiedItems } from "./itemSource"
import {
  CollapseAllContext,
  useCollapseAllSync,
  type CollapseAllSignal,
} from "./Collapse/CollapseAllContext"


export default function FormBuilder({
  schema,
  uiSchema,
  onMount,
  onChange,
  mods,
  className,
}: {
  schema: string
  uiSchema: string
  onMount?: (parameters: InitParameters) => any
  onChange: (schema: string, uiSchema: string) => any
  mods?: Mods
  className?: string
}): ReactElement {
  const schemaData = parse(schema)
  schemaData.type = "object"
  const uiSchemaData = parse(uiSchema)
  const allFormInputs = excludeKeys(
    Object.assign({}, DEFAULT_FORM_INPUTS, (mods && mods.customFormInputs) || {}),
    mods && mods.deactivatedFormInputs
  )
  const categoryHash = generateCategoryHash(allFormInputs)

  const compatibilityDiagnostics = generateElementPropsFromSchemas({
    schema: schemaData,
    uischema: uiSchemaData,
    definitionData: schemaData.definitions,
    definitionUi: uiSchemaData.definitions,
    categoryHash,
  }).flatMap((element) => {
    if (!element.compatibility || element.compatibility.kind === "editable") return []
    const pointer = `/properties/${element.name.replace(/~/g, "~0").replace(/\//g, "~1")}`
    return [`${pointer}: ${element.compatibility.message}`]
  })

  const unsupportedFeatures = Array.from(
    new Set([
      ...checkForUnsupportedFeatures(schemaData, uiSchemaData, allFormInputs).filter(
        (msg) =>
          !msg.includes("Object Property: _stapleSchema") &&
          !msg.includes("Property Parameter: readOnly in _stapleSchema") &&
          !msg.includes("UI Widget: hidden for _stapleSchema") &&
          !msg.includes("UI schema property: _stapleSchema")
      ),
      ...compatibilityDiagnostics,
    ])
  )

  const [cardOpenState, setCardOpenState] = React.useState<Record<string, boolean>>({})
  const [collapseAll, setCollapseAll] = React.useState<CollapseAllSignal>({
    version: 0,
    open: false,
  })
  useCollapseAllSync(setCardOpenState, collapseAll)

  // starts open so a new form's name is in view; follows expand/collapse all
  const [detailsOpen, setDetailsOpen] = React.useState(true)
  useEffect(() => {
    if (collapseAll.version > 0) setDetailsOpen(collapseAll.open)
  }, [collapseAll])

  // undo/redo exist when the builder sits inside a FormStudioProvider
  const formStudio = useOptionalFormStudio()
  const undo = formStudio?.undo
  const redo = formStudio?.redo
  useEffect(() => {
    if (!undo || !redo) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key !== "z" && key !== "y") return
      // leave undo to text fields (and the JSON editor) while typing, and to open dialogs
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable='true'], .monaco-editor")) return
      if (document.querySelector("dialog.modal-open")) return
      event.preventDefault()
      if (key === "y" || event.shiftKey) redo()
      else undo()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [undo, redo])

  const isFirstRender = React.useRef(true)

  const [copyOpen, setCopyOpen] = React.useState(false)
  const itemSource = mods?.itemSource
  const hasItems = Object.keys(schemaData.properties ?? {}).length > 0
  const toolbarActions = mods?.toolbarActions
  const showToolbar = !!formStudio || hasItems || !!itemSource || !!toolbarActions

  const addProperties: AddFormObjectParametersType = {
    schema: schemaData,
    uischema: uiSchemaData,
    mods: mods,
    onChange: (newSchema: { [key: string]: any }, newUiSchema: { [key: string]: any }) =>
      onChange(stringify(newSchema), stringify(newUiSchema)),
    definitionData: schemaData.definitions,
    definitionUi: uiSchemaData.definitions,
    categoryHash,
  }

  const hideAddButton = schemaData.properties && Object.keys(schemaData.properties).length !== 0

  useEffect(() => {
    if (isFirstRender.current) {
      if (onMount)
        onMount({
          categoryHash,
        })
      isFirstRender.current = false
    }
  }, [onMount, categoryHash])

  return (
    <div
      className={`formBuilder ${builderControlAppearanceClass} ${className || ""}`}
    >
      {showToolbar && (
        <div
          className="sticky z-20 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-base-300 bg-base-100 py-3"
          // hosts with their own sticky header can push the toolbar below it
          style={{ top: "var(--form-studio-toolbar-top, 0px)" }}
          data-test="builder-toolbar"
        >
          {formStudio && (
            <div className="flex gap-2" data-test="undo-redo-controls">
              <button
                type="button"
                className="btn text-base btn-primary"
                disabled={!formStudio.canUndo}
                onClick={formStudio.undo}
                title="Undo the last change (Ctrl/Cmd+Z)"
              >
                <ArrowUturnLeftIcon className="h-5 w-5" aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                className="btn text-base btn-secondary"
                disabled={!formStudio.canRedo}
                onClick={formStudio.redo}
                title="Redo (Ctrl/Cmd+Shift+Z)"
              >
                <ArrowUturnRightIcon className="h-5 w-5" aria-hidden="true" />
                Redo
              </button>
            </div>
          )}
          {hasItems && (
            <div className="flex gap-2" data-test="collapse-all-controls">
              <button
                type="button"
                className="btn text-base btn-primary"
                onClick={() => setCollapseAll((prev) => ({ version: prev.version + 1, open: true }))}
              >
                Expand all
              </button>
              <button
                type="button"
                className="btn text-base btn-secondary"
                onClick={() => setCollapseAll((prev) => ({ version: prev.version + 1, open: false }))}
              >
                Collapse all
              </button>
            </div>
          )}
          {itemSource && (
            <button
              type="button"
              className="btn text-base btn-primary"
              onClick={() => setCopyOpen(true)}
              title="Copy items from another form to the end of this one"
            >
              <DocumentDuplicateIcon className="h-5 w-5" aria-hidden="true" />
              Copy from...
            </button>
          )}
          {toolbarActions && <div className="ml-auto flex gap-2">{toolbarActions}</div>}
          {hasItems && (
            <p className="basis-full text-base text-base-content/90" data-test="duplicate-help">
              To copy a question in this form, use the{" "}
              <DocumentDuplicateIcon className="inline w-5 h-5 align-text-bottom text-secondary" aria-label="duplicate" />{" "}
              button at the bottom of that question.
            </p>
          )}
        </div>
      )}
      {itemSource && (
        <CopyFromFormModal
          isOpen={copyOpen}
          onClose={() => setCopyOpen(false)}
          itemSource={itemSource}
          categoryHash={categoryHash}
          onCopy={(contents, names) => addCopiedItems(addProperties, contents, names)}
        />
      )}
      <div
        className="alert text-base alert-warning mb-4 flex-col items-start"
        style={{
          display: unsupportedFeatures.length === 0 ? "none" : "flex",
        }}
      >
        <h5 className="font-bold">Compatibility diagnostics:</h5>
        <ul className="list-disc pl-5">
          {unsupportedFeatures.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      </div>
      {!mods || mods.showFormHead !== false ? (
        <div className="formHead" data-test="form-head">
          <Collapse
            isOpen={detailsOpen}
            toggleCollapse={() => setDetailsOpen((open) => !open)}
            title={
              <button
                type="button"
                className="w-full cursor-pointer text-left text-xl font-bold"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((open) => !open)}
              >
                Form details
                {!detailsOpen && schemaData.title && (
                  <span className="font-normal">: {schemaData.title}</span>
                )}
              </button>
            }
          >
            <div>
              <h5 data-test="form-name-label" className="text-xl mb-2">
                {mods && mods.labels && typeof mods.labels.formNameLabel === "string"
                  ? mods.labels.formNameLabel
                  : "Form Name"}
              </h5>
              <input
                value={schemaData.title || ""}
                placeholder="Title"
                type="text"
                onChange={(ev) => {
                  onChange(
                    stringify({
                      ...schemaData,
                      title: ev.target.value,
                    }),
                    uiSchema
                  )
                }}
                className="input text-base input-primary input-bordered w-full form-title mb-4 border-2 focus:!outline-secondary focus:!outline-[3px] focus:!outline-offset-0 focus:![--input-color:var(--color-secondary)]"
              />
            </div>
            <div>
              <h5 data-test="form-description-label" className="text-xl mb-2">
                {mods && mods.labels && typeof mods.labels.formDescriptionLabel === "string"
                  ? mods.labels.formDescriptionLabel
                  : "Form Description"}
              </h5>
              <MarkdownDescriptionInput
                value={schemaData.description || ""}
                onChange={(val) =>
                  onChange(
                    stringify({
                      ...schemaData,
                      description: val,
                    }),
                    uiSchema
                  )
                }
              />
            </div>
            <FormExtensionOutlet schema={schemaData} uiSchema={uiSchemaData} />
          </Collapse>
        </div>
      ) : (
        <FormExtensionOutlet schema={schemaData} uiSchema={uiSchemaData} />
      )}
      <CollapseAllContext.Provider value={collapseAll}>
      <div className="form-body formBody mt-6">
        <DragDropContext
          onDragEnd={(result) =>
            onDragEnd(result, {
              schema: schemaData,
              uischema: uiSchemaData,
              onChange: (newSchema, newUiSchema) =>
                onChange(stringify(newSchema), stringify(newUiSchema)),
              definitionData: schemaData.definitions,
              definitionUi: uiSchemaData.definitions,
              categoryHash,
            })
          }
        >
          <Droppable droppableId="droppable" type={DROPPABLE_TYPE}>
            {(providedDroppable) => (
              <div 
                ref={providedDroppable.innerRef} 
                {...providedDroppable.droppableProps}
                className="mb-4"
              >
                {generateElementComponentsFromSchemas({
                  schemaData,
                  uiSchemaData,
                  onChange: (newSchema, newUiSchema) =>
                    onChange(stringify(newSchema), stringify(newUiSchema)),
                  definitionData: schemaData.definitions,
                  definitionUi: uiSchemaData.definitions,
                  path: "root",
                  fieldPointer: "",
                  cardOpenState,
                  setCardOpenState,
                  allFormInputs,
                  mods,
                  categoryHash,
                  Card,
                  Section,
                }).map((element: any, index) => (
                  // @ts-ignore: suppress key error, can't change key assignment
                  <Draggable
                    key={element.key}
                    draggableId={element.key}
                    index={index}
                    isDragDisabled={element.props.compatibility !== undefined}
                  >
                    {(providedDraggable, snapshot) => (
                      <div
                        ref={providedDraggable.innerRef}
                        {...providedDraggable.draggableProps}
                        style={providedDraggable.draggableProps.style}
                        className={`pb-4 ${snapshot.isDragging && !snapshot.isDropAnimating ? "opacity-60" : ""}`}
                      >
                        {React.cloneElement(element, {
                          dragHandleProps: providedDraggable.dragHandleProps,
                        })}
                      </div>
                    )}
                  </Draggable>
                ))}
                {providedDroppable.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
      </CollapseAllContext.Provider>
      <div className="form-footer formFooter">
        {!hideAddButton && mods?.components?.add && mods.components.add(addProperties)}
        {!mods?.components?.add && (
          <Add
            tooltipDescription={((mods || {}).tooltipDescriptions || {}).add}
            labels={mods?.labels ?? {}}
            itemSource={mods?.itemSource}
            addProperties={addProperties}
            addElem={(choice: string) => {
              if (choice === "card") {
                addCardObj(addProperties)
              } else if (choice === "section") {
                addSectionObj(addProperties)
              }
            }}
            hidden={hideAddButton}
          />
        )}
      </div>
    </div>
  )
}

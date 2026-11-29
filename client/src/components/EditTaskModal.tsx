import React, { useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { SERVER_URL } from "@/config";
import type { Task } from "./TasksSection";
import TaskForm from "./TaskForm";
import { validateTaskValues, buildTaskBody } from "./taskHelpers";
import type { TaskFormValues } from "./taskHelpers";

interface EditTaskModalProps {
  show: boolean;
  onHide: () => void;
  task: Task | null;
  onSave: (updatedTask: Task) => void;
}

const EditTaskModal: React.FC<EditTaskModalProps> = ({
  show,
  onHide: onClose,
  task,
  onSave,
}) => {
  const [label, setLabel] = useState(task?.label ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [priority, setPriority] = useState(task?.priority ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [estimatedCost, setEstimatedCost] = useState(
    task?.estimatedCost == null ? "" : String(task.estimatedCost),
  );
  const [isRecurring, setIsRecurring] = useState(Boolean(task?.isRecurring));
  const [recurrenceInterval, setRecurrenceInterval] = useState(
    task?.recurrenceInterval || 1,
  );
  const [recurrenceUnit, setRecurrenceUnit] = useState(
    task?.recurrenceUnit || "months",
  );
  const [recurrenceMode, setRecurrenceMode] = useState(
    task?.recurrenceMode || "completion_date",
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const resetFields = (source: Task | null) => {
    setLabel(source?.label ?? "");
    setNotes(source?.notes ?? "");
    setPriority(source?.priority ?? "");
    setDueDate(source?.dueDate ?? "");
    setEstimatedCost(
      source?.estimatedCost == null ? "" : String(source.estimatedCost),
    );
    setIsRecurring(Boolean(source?.isRecurring));
    setRecurrenceInterval(source?.recurrenceInterval || 1);
    setRecurrenceUnit(source?.recurrenceUnit || "months");
    setRecurrenceMode(source?.recurrenceMode || "completion_date");
    setErrors([]);
  };

  const handleClose = () => {
    resetFields(task);
    onClose();
  };

  const handleSubmit = async () => {
    if (!task) return;

    const vals: TaskFormValues = {
      label,
      notes,
      priority,
      dueDate,
      estimatedCost,
      isRecurring,
      recurrenceInterval,
      recurrenceUnit,
      recurrenceMode,
    };

    const errs = validateTaskValues(vals);
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const extras: Record<string, unknown> = {
        applianceId: task.applianceId ?? null,
        spaceType: task.spaceType ?? null,
      };
      const body = buildTaskBody(vals, extras);

      const res = await fetch(`${SERVER_URL}/task/update/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const updated: Task = await res.json();
      onSave(updated);
      resetFields(updated);
      onClose();
    } catch (e) {
      setErrors([String(e)]);
    } finally {
      setSubmitting(false);
    }
  };

  if (!task) return null;

  return (
    <Modal show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Edit Task</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <TaskForm
          label={label}
          setLabel={setLabel}
          notes={notes}
          setNotes={setNotes}
          priority={priority}
          setPriority={setPriority}
          dueDate={dueDate}
          setDueDate={setDueDate}
          estimatedCost={estimatedCost}
          setEstimatedCost={setEstimatedCost}
          isRecurring={isRecurring}
          setIsRecurring={setIsRecurring}
          recurrenceInterval={recurrenceInterval}
          setRecurrenceInterval={setRecurrenceInterval}
          recurrenceUnit={recurrenceUnit}
          setRecurrenceUnit={setRecurrenceUnit}
          recurrenceMode={recurrenceMode}
          setRecurrenceMode={setRecurrenceMode}
          errors={errors}
          autoFocus={false}
          showQuickToggle={false}
        />
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Saving…" : "Save Changes"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default EditTaskModal;

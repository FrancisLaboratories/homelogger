import React, { useRef, useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { SERVER_URL } from "@/config";
import { useCurrency } from "@/context/useCurrency";
import CurrencyInput from "@/components/CurrencyInput";
import { attachUploadedFile, uploadAttachment } from "@/utils/fileAttachments";
import type {
  RepairRecord,
  RepairReferenceType,
  RepairSpaceType,
} from "./RepairSection";

interface AddRepairModalProps {
  show: boolean;
  handleClose: () => void;
  handleSave: (repair: RepairRecord) => void;
  applianceId?: number;
  referenceType: RepairReferenceType;
  spaceType: RepairSpaceType;
  recordKind?: "repair" | "improvement";
}

interface PendingAttachment {
  file: File;
  uploadedId?: number;
}

const AddRepairModal: React.FC<AddRepairModalProps> = ({
  show,
  handleClose: onClose,
  handleSave,
  applianceId,
  referenceType,
  spaceType,
  recordKind = "repair",
}) => {
  const { currency } = useCurrency();
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [cost, setCost] = useState("0");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saveError, setSaveError] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [attachmentMessage, setAttachmentMessage] = useState("");
  const [savedRecordId, setSavedRecordId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleClose = () => {
    setDescription("");
    setDate("");
    setCost("0");
    setNotes("");
    setAttachments([]);
    setErrors([]);
    setSaveError("");
    setAttachmentError("");
    setAttachmentMessage("");
    setSavedRecordId(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onClose();
  };

  const handleSubmit = async () => {
    if (isSubmitting || savedRecordId !== null) return;
    setErrors([]);
    setSaveError("");
    setAttachmentError("");
    setAttachmentMessage("");
    const errs: string[] = [];
    if (!description || description.trim() === "")
      errs.push("Description is required");
    if (!date) errs.push("Date is required");
    const numericCost = Number(cost);
    if (cost.trim() === "" || !Number.isFinite(numericCost) || numericCost < 0)
      errs.push("Cost must be a positive number");
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    const standardizedDate = new Date(date).toISOString().split("T")[0];
    setIsSubmitting(true);

    try {
      const recordName =
        recordKind === "improvement" ? "improvement" : "repair";
      const newRepair = {
        description,
        date: standardizedDate,
        cost: numericCost,
        notes,
        spaceType,
        referenceType,
        applianceId: applianceId || null,
        attachmentIds: [],
      };
      const response = await fetch(`${SERVER_URL}/${recordName}/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newRepair),
      });

      if (!response.ok) {
        throw new Error();
      }

      const addedRepair: RepairRecord = await response.json();
      handleSave(addedRepair);
      setSavedRecordId(addedRepair.id);

      const failedAttachments: PendingAttachment[] = [];
      for (const attachment of attachments) {
        let uploadedId = attachment.uploadedId;
        try {
          if (!uploadedId) {
            uploadedId = (await uploadAttachment(attachment.file)).id;
          }
          await attachUploadedFile(uploadedId, {
            [recordName === "improvement" ? "improvementId" : "repairId"]:
              addedRepair.id,
          });
        } catch {
          failedAttachments.push({ ...attachment, uploadedId });
        }
      }

      setAttachments(failedAttachments);
      if (failedAttachments.length > 0) {
        setAttachmentError(
          `The ${recordKind} record is saved, but ${failedAttachments.length} ${failedAttachments.length === 1 ? "attachment couldn't" : "attachments couldn't"} be added. Retry them now or finish without them.`,
        );
      } else {
        handleClose();
      }
    } catch {
      setSaveError(
        `We couldn't confirm that the ${recordKind} record was saved. Your details are still here; check the records list before retrying to avoid a duplicate.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryAttachments = async () => {
    if (isSubmitting || savedRecordId === null || attachments.length === 0)
      return;
    setIsSubmitting(true);
    setAttachmentError("");
    setAttachmentMessage("");
    const recordName = recordKind === "improvement" ? "improvement" : "repair";
    const remaining: PendingAttachment[] = [];
    for (const attachment of attachments) {
      let uploadedId = attachment.uploadedId;
      try {
        if (!uploadedId) {
          uploadedId = (await uploadAttachment(attachment.file)).id;
        }
        await attachUploadedFile(uploadedId, {
          [recordName === "improvement" ? "improvementId" : "repairId"]:
            savedRecordId,
        });
      } catch {
        remaining.push({ ...attachment, uploadedId });
      }
    }
    setAttachments(remaining);
    if (remaining.length > 0) {
      setAttachmentError(
        `Couldn't add ${remaining.length} ${remaining.length === 1 ? "attachment" : "attachments"}. Your saved record is safe; you can retry again.`,
      );
    } else {
      setAttachmentMessage(
        "All attachments are now added to the saved record.",
      );
    }
    setIsSubmitting(false);
  };
  return (
    <Modal
      show={show}
      onHide={handleClose}
      backdrop={isSubmitting ? "static" : true}
      keyboard={!isSubmitting}
    >
      <Modal.Header closeButton={!isSubmitting}>
        <Modal.Title>
          Add {recordKind === "improvement" ? "Improvement" : "Repair"} Record
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {savedRecordId === null ? (
          <Form>
            <Form.Group controlId="formDescription">
              <Form.Label>Description</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="formDate">
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="formCost">
              <Form.Label>Cost</Form.Label>
              <CurrencyInput
                currency={currency}
                placeholder="Enter cost"
                value={cost}
                onChange={setCost}
              />
            </Form.Group>
            <Form.Group controlId="formNotes">
              <Form.Label>Notes</Form.Label>
              <Form.Control
                as="textarea"
                placeholder="Enter notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="formFile">
              <Form.Label>Attachment</Form.Label>
              <Form.Control
                ref={fileInputRef}
                type="file"
                multiple
                disabled={isSubmitting}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setAttachments(
                    e.target.files
                      ? Array.from(e.target.files).map((file) => ({ file }))
                      : [],
                  )
                }
              />
            </Form.Group>
            {errors.length > 0 && (
              <div style={{ color: "red", marginTop: "8px" }}>
                {errors.map((e) => (
                  <div key={e}>{e}</div>
                ))}
              </div>
            )}
          </Form>
        ) : (
          <Alert variant="info" className="mb-0">
            The {recordKind} record is saved. You can retry its attachments or
            finish without them.
          </Alert>
        )}
        {saveError && (
          <Alert variant="danger" role="alert" className="mt-3 mb-0">
            {saveError}
          </Alert>
        )}
        {attachmentError && (
          <Alert variant="danger" role="alert" className="mt-3 mb-0">
            {attachmentError}
            {attachments.length > 0 && (
              <ul className="mb-0 mt-2">
                {attachments.map(({ file }) => (
                  <li key={`${file.name}-${file.lastModified}`}>{file.name}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}
        {attachmentMessage && (
          <Alert variant="success" role="status" className="mt-3 mb-0">
            {attachmentMessage}
          </Alert>
        )}
      </Modal.Body>
      <Modal.Footer>
        {savedRecordId === null ? (
          <>
            <Button
              variant="secondary"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving…" : "Save Changes"}
            </Button>
          </>
        ) : (
          <>
            {attachments.length > 0 ? (
              <>
                <Button
                  variant="secondary"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Finish without attachments
                </Button>
                <Button
                  variant="primary"
                  onClick={() => void handleRetryAttachments()}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Retrying…" : "Retry failed attachments"}
                </Button>
              </>
            ) : (
              <Button variant="primary" onClick={handleClose}>
                Done
              </Button>
            )}
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};

export default AddRepairModal;

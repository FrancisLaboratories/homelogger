import React, { useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { SERVER_URL } from "@/config";
import { useCurrency } from "@/context/useCurrency";
import CurrencyInput from "@/components/CurrencyInput";
import type {
  MaintenanceRecord,
  MaintenanceReferenceType,
  MaintenanceSpaceType,
} from "./MaintenanceSection";

interface AddMaintenanceModalProps {
  show: boolean;
  handleClose: () => void;
  handleSave: (maintenance: MaintenanceRecord) => void;
  applianceId?: number;
  referenceType: MaintenanceReferenceType;
  spaceType: MaintenanceSpaceType;
}

const AddMaintenanceModal: React.FC<AddMaintenanceModalProps> = ({
  show,
  handleClose: onClose,
  handleSave,
  applianceId,
  referenceType,
  spaceType,
}) => {
  const { currency } = useCurrency();
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [cost, setCost] = useState("0");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setDescription("");
    setDate("");
    setCost("0");
    setNotes("");
    setFiles([]);
    setErrors([]);
    onClose();
  };

  const handleSubmit = async () => {
    setErrors([]);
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

    // safe date conversion (date is non-empty string from input[type=date])
    const standardizedDate = new Date(date).toISOString().split("T")[0];
    setIsSubmitting(true);

    const attachmentIds: number[] = [];

    // Keep uploads sequential to limit concurrent requests.
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("userID", "1");

        const uploadRequest = fetch(`${SERVER_URL}/files/upload`, {
          method: "POST",
          body: formData,
        });
        const uploadResp = await uploadRequest; // NOSONAR

        if (!uploadResp.ok) {
          console.error("Failed to upload attachment", file.name);
          continue;
        }

        const uploadData: { id: number; originalName?: string } =
          await uploadResp.json(); // NOSONAR
        if (uploadData?.id) {
          attachmentIds.push(uploadData.id);
        }
      } catch (err) {
        console.error("Error uploading file:", err);
      }
    }

    const newMaintenance: {
      description: string;
      date: string;
      cost: number;
      notes: string;
      spaceType: MaintenanceSpaceType;
      referenceType: MaintenanceReferenceType;
      applianceId: number | null;
      attachmentIds: number[];
    } = {
      description,
      date: standardizedDate,
      cost: numericCost,
      notes,
      spaceType,
      referenceType,
      applianceId: applianceId || null,
      attachmentIds,
    };

    try {
      const response = await fetch(`${SERVER_URL}/maintenance/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newMaintenance),
      });

      if (!response.ok) {
        throw new Error("Failed to add maintenance record");
      }

      const addedMaintenance = await response.json();
      handleSave(addedMaintenance);
      handleClose();
    } catch (error) {
      console.error("Error adding maintenance record:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Add Maintenance Record</Modal.Title>
      </Modal.Header>
      <Modal.Body>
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
              type="file"
              multiple
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFiles(e.target.files ? Array.from(e.target.files) : [])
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
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose}>
          Close
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default AddMaintenanceModal;

import React, { useEffect, useRef, useState } from "react";
import { Alert, Card, Button, Form } from "react-bootstrap";
import { SERVER_URL } from "@/config";
import { attachUploadedFile, uploadAttachment } from "@/utils/fileAttachments";

interface Props {
  applianceId?: number;
  spaceType?: string;
}

interface FileInfo {
  id: number;
  originalName: string;
}

interface PendingUpload {
  file: File;
  uploadedId?: number;
}

const DocumentationSection: React.FC<Props> = ({ applianceId, spaceType }) => {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [uploadMessage, setUploadMessage] = useState<string>("");
  const [uploadError, setUploadError] = useState("");
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const url = spaceType
          ? `${SERVER_URL}/files/space/${spaceType}`
          : `${SERVER_URL}/files/appliance/${applianceId}`;
        const resp = await fetch(url);
        if (!resp.ok) return;
        const data: Array<{ id: number; originalName: string }> =
          await resp.json();
        setFiles(
          data.map((d) => ({
            id: d.id,
            originalName: d.originalName,
          })),
        );
      } catch (err) {
        console.error("Error loading docs", err);
      }
    };
    void load();
  }, [applianceId, spaceType]);

  const processUploads = async (items: PendingUpload[]) => {
    if (items.length === 0 || isUploading) return;
    setIsUploading(true);
    setUploadMessage("");
    setUploadError("");
    setPendingUploads(items);

    const failed: PendingUpload[] = [];
    const added: FileInfo[] = [];
    for (const item of items) {
      let uploadedId = item.uploadedId;
      try {
        const uploaded = uploadedId
          ? { id: uploadedId, originalName: item.file.name }
          : await uploadAttachment(item.file);
        uploadedId = uploaded.id;
        await attachUploadedFile(uploaded.id, { applianceId, spaceType });
        added.push({
          id: uploaded.id,
          originalName: uploaded.originalName || item.file.name,
        });
      } catch {
        failed.push({ ...item, uploadedId });
      }
    }

    if (added.length > 0) {
      setFiles((previous) => [
        ...previous,
        ...added.filter(
          (file) => !previous.some((existing) => existing.id === file.id),
        ),
      ]);
    }
    setPendingUploads(failed);
    if (failed.length > 0) {
      setUploadError(
        `Couldn't attach ${failed.length} ${failed.length === 1 ? "file" : "files"}: ${failed
          .map(({ file }) => file.name)
          .join(", ")}. Retry to finish attaching them.`,
      );
    } else {
      setUploadMessage(
        `${added.length} ${added.length === 1 ? "document" : "documents"} attached successfully.`,
      );
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsUploading(false);
  };

  const handleDelete = async (fileId: number) => {
    if (!window.confirm("Delete this document?")) return;
    try {
      const resp = await fetch(`${SERVER_URL}/files/${fileId}`, {
        method: "DELETE",
      });
      if (!resp.ok) throw new Error("Delete failed");
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      console.error("Error deleting file", err);
    }
  };

  return (
    <Card>
      <Card.Body>
        <h5>Documents</h5>
        {files.length === 0 ? (
          <div>No documents uploaded.</div>
        ) : (
          <ul>
            {files.map((f) => (
              <li key={f.id}>
                <a
                  href={`${SERVER_URL}/files/download/${f.id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {f.originalName}
                </a>{" "}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(f.id)}
                  style={{ marginLeft: "8px" }}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        )}

        <Form.Group controlId="applianceFiles">
          <Form.Label>Add document</Form.Label>
          <Form.Control
            ref={fileInputRef}
            type="file"
            multiple
            disabled={isUploading || pendingUploads.length > 0}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              const selected = e.target.files
                ? Array.from(e.target.files).map((file) => ({ file }))
                : [];
              void processUploads(selected);
            }}
          />
          {isUploading && (
            <div className="text-muted mt-2" role="status">
              Uploading and attaching documents…
            </div>
          )}
          {uploadError && (
            <Alert variant="danger" role="alert" className="mt-2 mb-0">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span>{uploadError}</span>
                <Button
                  variant="outline-danger"
                  size="sm"
                  disabled={isUploading}
                  onClick={() => void processUploads(pendingUploads)}
                >
                  {isUploading ? "Retrying…" : "Retry failed attachments"}
                </Button>
              </div>
            </Alert>
          )}
          {uploadMessage && (
            <Alert variant="success" role="status" className="mt-2 mb-0">
              {uploadMessage}
            </Alert>
          )}
        </Form.Group>
      </Card.Body>
    </Card>
  );
};

export default DocumentationSection;

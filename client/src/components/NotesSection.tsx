import React, { useEffect, useState } from "react";
import { Alert, Card, Button, Form, ListGroup, Modal } from "react-bootstrap";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SERVER_URL } from "@/config";

interface NoteItem {
  id: number;
  title: string;
  body: string;
  createdAt?: string;
}

interface NotesSectionProps {
  applianceId?: number;
  spaceType?: string;
}

const NotesSection: React.FC<NotesSectionProps> = ({
  applianceId,
  spaceType,
}) => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [mode, setMode] = useState<"view" | "edit" | "add">("view");
  const [viewing, setViewing] = useState<NoteItem | null>(null);
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const params: string[] = [];
        if (applianceId) params.push(`applianceId=${applianceId}`);
        if (spaceType)
          params.push(`spaceType=${encodeURIComponent(String(spaceType))}`);
        const q = params.length > 0 ? `?${params.join("&")}` : "";
        const resp = await fetch(`${SERVER_URL}/notes${q}`);
        if (!resp.ok) {
          console.error("Failed to load notes", resp.statusText);
          return;
        }
        const data: NoteItem[] = await resp.json();
        setNotes(data || []);
      } catch (e) {
        console.error("Failed to load notes", e);
      }
    };
    void load();
  }, [applianceId, spaceType]);

  const persist = (next: NoteItem[]) => setNotes(next);

  const handleAdd = () => {
    setSaveError("");
    setEditing(null);
    setViewing(null);
    setTitle("");
    setBody("");
    setPreview(false);
    setMode("add");
    setShowModal(true);
  };

  const handleEdit = (n: NoteItem) => {
    setSaveError("");
    setEditing(n);
    setViewing(n);
    setTitle(n.title);
    setBody(n.body);
    setPreview(false);
    setMode("edit");
    setShowModal(true);
  };

  const handleView = (n: NoteItem) => {
    void (async () => {
      try {
        const resp = await fetch(`${SERVER_URL}/notes/${n.id}`);
        if (resp.ok) {
          const full: NoteItem = await resp.json();
          setViewing(full);
        } else {
          setViewing(n);
        }
      } catch (e) {
        console.error("Error fetching note", e);
        setViewing(n);
      }
      setEditing(null);
      setMode("view");
      setShowModal(true);
    })();
  };

  const handleDelete = async (id: number | string) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      const resp = await fetch(`${SERVER_URL}/notes/delete/${String(id)}`, {
        method: "DELETE",
      });
      if (!resp.ok) throw new Error("Delete failed");
      persist(notes.filter((n) => String(n.id) !== String(id)));
    } catch (e) {
      console.error("Error deleting note", e);
    }
  };

  const handleSave = async () => {
    if (!title || title.trim() === "") {
      setSaveError("Title is required.");
      return;
    }

    if (isSaving) return;
    setSaveError("");
    setIsSaving(true);
    try {
      if (mode === "edit" && editing) {
        const resp = await fetch(`${SERVER_URL}/notes/update/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, body }),
        });
        if (!resp.ok) throw new Error();
        const updated: NoteItem = await resp.json();
        persist(notes.map((n) => (n.id === updated.id ? updated : n)));
      } else {
        const payload: Record<string, unknown> = { title, body };
        if (applianceId) payload.applianceId = applianceId;
        if (spaceType) payload.spaceType = spaceType;
        const resp = await fetch(`${SERVER_URL}/notes/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) throw new Error();
        const added: NoteItem = await resp.json();
        persist([...(notes || []), added]);
      }
      closeModal();
    } catch {
      setSaveError(
        "We couldn't save this note. Your text is still here; please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setMode("view");
    setViewing(null);
    setEditing(null);
    setTitle("");
    setBody("");
    setPreview(false);
  };

  let modalTitle = "Note";
  if (mode === "add") {
    modalTitle = "Add Note";
  } else if (mode === "edit") {
    modalTitle = "Edit Note";
  } else if (viewing) {
    modalTitle = viewing.title;
  }

  return (
    <Card>
      <Card.Body>
        <h5>Notes</h5>
        {notes.length === 0 ? (
          <div>No notes yet.</div>
        ) : (
          <ListGroup>
            {notes
              .slice()
              .sort((a, b) => {
                const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return tb - ta;
              })
              .map((n) => {
                const createdLabel = n.createdAt
                  ? new Date(n.createdAt).toLocaleString()
                  : "";
                return (
                  <ListGroup.Item
                    key={n.id}
                    action
                    onClick={() => handleView(n)}
                    style={{ cursor: "pointer" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{n.title}</div>
                      <div style={{ fontSize: "0.9em", color: "#666" }}>
                        {createdLabel}
                      </div>
                    </div>
                  </ListGroup.Item>
                );
              })}
          </ListGroup>
        )}

        <div style={{ marginTop: "8px" }}>
          <Button variant="primary" onClick={handleAdd}>
            Add Note
          </Button>
        </div>

        <Modal
          show={showModal}
          onHide={closeModal}
          size="lg"
          backdrop={isSaving ? "static" : true}
          keyboard={!isSaving}
        >
          <Modal.Header closeButton={!isSaving}>
            <Modal.Title>{modalTitle}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {mode === "view" && viewing && (
              <div>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {viewing.body || ""}
                </ReactMarkdown>
              </div>
            )}

            {(mode === "edit" || mode === "add") && (
              <Form>
                <Form.Group controlId="noteTitle">
                  <Form.Label>Title</Form.Label>
                  <Form.Control
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </Form.Group>
                <Form.Group controlId="noteBody" style={{ marginTop: "8px" }}>
                  <Form.Label>Body (Markdown supported)</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={8}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </Form.Group>
                <Form.Check
                  type="checkbox"
                  label="Preview"
                  checked={preview}
                  onChange={(e) => setPreview(e.target.checked)}
                  style={{ marginTop: "8px" }}
                />
                {preview && (
                  <div
                    style={{
                      border: "1px solid #ddd",
                      padding: "8px",
                      marginTop: "8px",
                    }}
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {body || ""}
                    </ReactMarkdown>
                  </div>
                )}
                {saveError && (
                  <Alert variant="danger" role="alert" className="mt-3 mb-0">
                    {saveError}
                  </Alert>
                )}
              </Form>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={isSaving}
            >
              Close
            </Button>
            {mode === "view" && viewing && (
              <>
                <Button variant="secondary" onClick={() => handleEdit(viewing)}>
                  Edit
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    void handleDelete(viewing.id);
                    setShowModal(false);
                    setViewing(null);
                  }}
                >
                  Delete
                </Button>
              </>
            )}
            {(mode === "edit" || mode === "add") && (
              <Button
                variant="primary"
                onClick={() => void handleSave()}
                disabled={isSaving}
              >
                {isSaving ? "Saving…" : mode === "edit" ? "Save" : "Add"}
              </Button>
            )}
          </Modal.Footer>
        </Modal>
      </Card.Body>
    </Card>
  );
};

export default NotesSection;

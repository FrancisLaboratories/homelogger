import { SERVER_URL } from "@/config";

export interface UploadedAttachment {
  id: number;
  originalName: string;
}

export interface AttachmentTarget {
  maintenanceId?: number;
  repairId?: number;
  improvementId?: number;
  applianceId?: number;
  spaceType?: string;
}

export async function uploadAttachment(
  file: File,
): Promise<UploadedAttachment> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("userID", "1");

  const response = await fetch(`${SERVER_URL}/files/upload`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error("Upload failed.");

  const data: { id?: number; originalName?: string } = await response.json();
  if (!Number.isSafeInteger(data.id) || !data.id || data.id < 1) {
    throw new Error("The server returned an invalid file reference.");
  }

  return {
    id: data.id,
    originalName: data.originalName || file.name,
  };
}

export async function attachUploadedFile(
  fileId: number,
  target: AttachmentTarget,
): Promise<void> {
  const response = await fetch(`${SERVER_URL}/files/attach`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileId, ...target }),
  });
  if (!response.ok) throw new Error("Attachment could not be linked.");
}

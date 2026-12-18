import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { useGetUploadSignatureMutation, type UploadFolder } from "../../../redux/fetchers/admin/adminApi";
import { apiErrorMessage } from "../../../redux/api/baseApi";
import { uploadToCloudinary } from "../../../utils/cloudinaryUpload";

/** A labelled image picker that uploads straight to Cloudinary with a signature from the API. */
export default function ImageUploadField({ label, value, onChange, folder = "content", required = false }: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: UploadFolder;
  required?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [getSignature] = useGetUploadSignatureMutation();

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const signature = await getSignature(folder).unwrap();
      onChange((await uploadToCloudinary(file, signature)).url);
    } catch (err) {
      setError(err instanceof Error ? err.message : apiErrorMessage(err, "The image could not be uploaded."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-field">
      <span>{label}{required ? " *" : ""}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        {value && <img src={value} alt="" style={{ width: 120, height: 72, objectFit: "cover", borderRadius: 5, border: "1px solid var(--dashboard-border)" }} />}
        <label className="admin-button admin-button--secondary" style={{ cursor: uploading ? "progress" : "pointer" }}>
          <ImagePlus aria-hidden="true" />{uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
          <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading}
            onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void upload(file); }} />
        </label>
      </div>
      {error && <small className="admin-form-error" role="alert">{error}</small>}
    </div>
  );
}

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

interface QuizSummaryModalProps {
  isOpen: boolean;
  busy: boolean;
  title: string;
  description: string;
  coverImage: string | null;
  onTitleChange: (title: string) => void;
  onDescriptionChange: (description: string) => void;
  onCoverImageChange: (coverImage: string | null) => void;
  onCancel: () => void;
  onDone: () => void;
}

const MAX_TITLE_LENGTH = 95;
const MAX_DESCRIPTION_LENGTH = 280;

export default function QuizSummaryModal({
  isOpen,
  busy,
  title,
  description,
  coverImage,
  onTitleChange,
  onDescriptionChange,
  onCoverImageChange,
  onCancel,
  onDone,
}: QuizSummaryModalProps) {
  const [titleError, setTitleError] = useState("");
  const coverInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          onCoverImageChange(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  }

  function handleTitleInput(value: string) {
    if (titleError) {
      setTitleError("");
    }
    onTitleChange(value);
  }

  function handleCancelClick() {
    setTitleError("");
    onCancel();
  }

  function handleDoneClick() {
    if (title.trim().length === 0) {
      setTitleError("Please enter a quiz title.");
      return;
    }
    setTitleError("");
    onDone();
  }

  let titleBorderClass = "border-gray-300 focus:ring-[#1368ce]";
  if (titleError) {
    titleBorderClass = "border-red-500 focus:ring-red-400";
  }

  let titleErrorNode = null;
  if (titleError) {
    titleErrorNode = <p className="text-xs text-red-600 mt-1">{titleError}</p>;
  }

  let coverPreviewNode = <i className="fa-regular fa-image text-4xl text-gray-400" />;
  let removeCoverNode = null;
  if (coverImage) {
    coverPreviewNode = <img src={coverImage} alt="Quiz cover preview" className="max-h-32 rounded object-contain" />;
    removeCoverNode = <button type="button" onClick={() => onCoverImageChange(null)} disabled={busy} className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 text-xs font-semibold text-red-600 shadow-xs">Remove</button>;
  }

  const remainingTitle = MAX_TITLE_LENGTH - title.length;
  const remainingDescription = MAX_DESCRIPTION_LENGTH - description.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-md shadow-xl p-6 space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Quiz summary</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="quiz-title-input" className="text-sm font-semibold text-gray-700">Title</label>
                <span className="text-xs text-gray-400">{remainingTitle}</span>
              </div>
              <input id="quiz-title-input" type="text" maxLength={MAX_TITLE_LENGTH} value={title} onChange={(e) => handleTitleInput(e.target.value)} placeholder="Enter quiz title..." className={`w-full px-3 py-2 border rounded text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 ${titleBorderClass}`} />
              {titleErrorNode}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="quiz-description-input" className="text-sm font-semibold text-gray-700">Description (Optional)</label>
                <span className="text-xs text-gray-400">{remainingDescription}</span>
              </div>
              <textarea id="quiz-description-input" maxLength={MAX_DESCRIPTION_LENGTH} value={description} onChange={(e) => onDescriptionChange(e.target.value)} placeholder="Enter quiz description..." className="w-full h-28 px-3 py-2 border border-gray-300 rounded resize-none text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1368ce]" />
              <p className="text-[11px] text-gray-400 mt-1">Pro tip: a good description will help other users find your quiz.</p>
            </div>
          </div>

          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-700 mb-1">Cover image</span>
            <div className="flex-1 min-h-48 rounded border border-gray-200 bg-gray-100 flex flex-col items-center justify-between p-4">
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              <div className="flex-1 flex items-center justify-center w-full">{coverPreviewNode}</div>
              <div className="flex items-center gap-2 pt-2">
                <button type="button" onClick={() => coverInputRef.current?.click()} disabled={busy} className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 text-xs font-semibold text-gray-800 shadow-xs">Upload image</button>
                {removeCoverNode}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button type="button" onClick={handleCancelClick} disabled={busy} className="px-6 py-2 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50 border border-gray-300 text-sm font-semibold text-gray-800">Cancel</button>
          <button type="button" onClick={handleDoneClick} disabled={busy} className="px-6 py-2 rounded bg-[#26890c] hover:bg-[#1f700a] disabled:opacity-50 text-sm font-semibold text-white">Done</button>
        </div>
      </div>
    </div>
  );
}

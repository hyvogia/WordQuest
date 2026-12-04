interface HostStartQuiz {
  quiz_id: number;
  title: string;
  description: string | null;
  cover_image: string | null;
}

interface HostStartModalProps {
  quiz: HostStartQuiz | null;
  onClose: () => void;
  onHostLive: (quiz: HostStartQuiz) => void;
}

export default function HostStartModal({ quiz, onClose, onHostLive }: HostStartModalProps) {
  if (!quiz) return null;

  let coverNode = <i className="fa-regular fa-image text-3xl text-gray-400" />;
  if (quiz.cover_image) {
    coverNode = <img src={quiz.cover_image} alt={quiz.title} className="w-full h-full object-cover" />;
  }

  let descriptionText = "No description provided.";
  if (quiz.description) {
    descriptionText = quiz.description;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white rounded-xl shadow-xl p-6 relative">
        <button type="button" onClick={onClose} aria-label="Close popup" className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"><i className="fa-solid fa-xmark text-lg" /></button>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pt-4">
          <div className="flex flex-col sm:flex-row items-start gap-5 flex-1 min-w-0">
            <div className="w-44 h-32 rounded-lg bg-gray-200 overflow-hidden shrink-0 flex items-center justify-center">{coverNode}</div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold text-gray-900">{quiz.title}</h2>
              <p className="text-sm text-gray-600 mt-2">{descriptionText}</p>
            </div>
          </div>

          <div className="w-full md:w-56 shrink-0">
            <button type="button" onClick={() => onHostLive(quiz)} className="w-full px-4 py-3 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-semibold flex items-center justify-between shadow-xs">
              <span className="flex items-center gap-2.5"><i className="fa-solid fa-display" /><span>Host live</span></span>
              <i className="fa-solid fa-chevron-right text-xs" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ToastProps { message: string; visible: boolean; }

export default function Toast({ message, visible }: ToastProps) {
  return (
    <div
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl
        bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700
        shadow-lg shadow-black/10 dark:shadow-black/30
        transition-all duration-300 pointer-events-none
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
    >
      {/* Green check icon */}
      <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center flex-shrink-0">
        <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 6l2.5 2.5 5.5-5"/>
        </svg>
      </div>
      <span className="text-xs font-medium text-gray-800 dark:text-gray-200">{message}</span>
    </div>
  );
}
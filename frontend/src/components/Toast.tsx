interface ToastProps { message: string; visible: boolean; }

export default function Toast({ message, visible }: ToastProps) {
  return (
    <div
      style={{ fontFamily: 'Inter, sans-serif' }}
      className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium
        bg-gray-800 text-white border border-gray-600 shadow-xl
        transition-all duration-200 pointer-events-none
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'}`}
    >
      {message}
    </div>
  );
}

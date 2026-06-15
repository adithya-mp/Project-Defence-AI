import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      
      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => {
          const isError = toast.type === 'error';
          const isSuccess = toast.type === 'success';
          
          return (
            <div 
              key={toast.id}
              className={`pointer-events-auto flex items-center justify-between p-4 rounded-xl border shadow-lg transition-all duration-300 ${
                isError 
                  ? 'bg-rose-950/90 border-rose-500/20 text-rose-200' 
                  : isSuccess
                  ? 'bg-emerald-950/90 border-emerald-500/20 text-emerald-200'
                  : 'bg-slate-900/90 border-white/10 text-slate-200'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                {isError && <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0" />}
                {isSuccess && <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />}
                {!isError && !isSuccess && <Info className="h-4 w-4 text-indigo-400 flex-shrink-0" />}
                <span className="text-xs font-medium leading-normal">{toast.message}</span>
              </div>
              <button 
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-white ml-3 flex-shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

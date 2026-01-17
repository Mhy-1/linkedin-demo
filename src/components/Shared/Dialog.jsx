import React, { useEffect } from 'react';

const Dialog = ({
  isOpen,
  onClose,
  title,
  message,
  type = 'info', // 'success', 'error', 'warning', 'info', 'confirm'
  onConfirm,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  showCancel = true
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const typeConfig = {
    success: {
      icon: '✅',
      gradient: 'from-green-400 to-emerald-500',
      bgGradient: 'from-green-50 to-emerald-50'
    },
    error: {
      icon: '❌',
      gradient: 'from-red-400 to-pink-500',
      bgGradient: 'from-red-50 to-pink-50'
    },
    warning: {
      icon: '⚠️',
      gradient: 'from-yellow-400 to-orange-500',
      bgGradient: 'from-yellow-50 to-orange-50'
    },
    info: {
      icon: 'ℹ️',
      gradient: 'from-blue-400 to-cyan-500',
      bgGradient: 'from-blue-50 to-cyan-50'
    },
    confirm: {
      icon: '❓',
      gradient: 'from-purple-400 to-indigo-500',
      bgGradient: 'from-purple-50 to-indigo-50'
    }
  };

  const config = typeConfig[type] || typeConfig.info;

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()}>
        {/* Icon */}
        <div className={`mx-auto mb-4 w-20 h-20 rounded-full bg-gradient-to-br ${config.bgGradient} flex items-center justify-center animate-scaleIn`}>
          <span className="text-4xl animate-float">{config.icon}</span>
        </div>

        {/* Title */}
        {title && (
          <h3 className="text-2xl font-bold text-center mb-3 gradient-text">
            {title}
          </h3>
        )}

        {/* Message */}
        <p className="text-gray-600 text-center mb-6 leading-relaxed">
          {message}
        </p>

        {/* Action Buttons */}
        <div className={`flex gap-3 ${showCancel ? 'justify-between' : 'justify-center'}`}>
          {showCancel && (
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-all duration-300 hover:shadow-md hover:-translate-y-0.5"
            >
              {cancelText}
            </button>
          )}

          <button
            onClick={() => {
              if (onConfirm) onConfirm();
              onClose();
            }}
            className={`flex-1 px-6 py-3 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 bg-gradient-to-r ${config.gradient}`}
          >
            {confirmText}
          </button>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-all duration-200 hover:rotate-90"
        >
          <span className="text-gray-600 text-xl">×</span>
        </button>
      </div>
    </div>
  );
};

export default Dialog;

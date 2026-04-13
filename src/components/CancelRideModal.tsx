import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, AlertTriangle } from 'lucide-react';

interface CancelRideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const PREDEFINED_REASONS = [
  'Wait time too long',
  'Driver is too far away',
  'Changed my mind',
  'Found another ride',
  'Incorrect pickup location',
  'Other'
];

export default function CancelRideModal({ isOpen, onClose, onConfirm }: CancelRideModalProps) {
  const [selectedReason, setSelectedReason] = React.useState('');
  const [customReason, setCustomReason] = React.useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = selectedReason === 'Other' ? customReason : selectedReason;
    if (finalReason) {
      onConfirm(finalReason);
      setSelectedReason('');
      setCustomReason('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Cancel Ride?</h3>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <p className="text-slate-500 mb-6">
                Please let us know why you're cancelling. This helps us improve our service.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-2">
                  {PREDEFINED_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setSelectedReason(reason)}
                      className={`text-left px-4 py-3 rounded-xl border-2 transition-all font-medium ${
                        selectedReason === reason
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-600'
                          : 'border-slate-100 text-slate-600 hover:border-slate-200'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                {selectedReason === 'Other' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-2"
                  >
                    <textarea
                      placeholder="Please specify your reason..."
                      className="input-field min-h-[100px] py-3"
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      required
                    />
                  </motion.div>
                )}

                <div className="pt-4 flex space-x-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all"
                  >
                    Go Back
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedReason || (selectedReason === 'Other' && !customReason)}
                    className="flex-1 btn-primary py-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:hover:bg-red-600"
                  >
                    Confirm Cancel
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

import React from 'react';
import { db } from '../firebase';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { Star, X, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  rideId: string;
  fromId: string;
  toId: string;
  type: 'passenger_to_driver' | 'driver_to_passenger';
}

export default function ReviewModal({ isOpen, onClose, rideId, fromId, toId, type }: ReviewModalProps) {
  const [rating, setRating] = React.useState(0);
  const [hover, setHover] = React.useState(0);
  const [comment, setComment] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    setLoading(true);

    try {
      // Add review
      await addDoc(collection(db, 'reviews'), {
        rideId,
        fromId,
        toId,
        rating,
        comment,
        type,
        createdAt: new Date().toISOString(),
      });

      // Update ride status to reflect it's been rated
      const rideRef = doc(db, 'rides', rideId);
      if (type === 'passenger_to_driver') {
        await updateDoc(rideRef, { passengerRated: true });
      } else {
        await updateDoc(rideRef, { driverRated: true });
      }

      toast.success('Thank you for your review!');
      onClose();
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error('Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md glass p-8 rounded-[2.5rem] shadow-2xl"
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 transition-all text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto">
                <Star className="text-emerald-600 w-8 h-8" />
              </div>
              
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Rate your green ride</h2>
                <p className="text-slate-500 mt-1">
                  {type === 'passenger_to_driver' ? 'How was your EV ride experience?' : 'How was the passenger?'}
                </p>
              </div>

              <div className="flex justify-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="focus:outline-none transition-transform active:scale-90"
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      className={`w-10 h-10 transition-colors ${
                        star <= (hover || rating) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                  <textarea
                    placeholder="Leave a comment (optional)"
                    className="input-field pl-12 min-h-[100px] resize-none py-4"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading || rating === 0}
                  className="btn-primary w-full py-4"
                >
                  {loading ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

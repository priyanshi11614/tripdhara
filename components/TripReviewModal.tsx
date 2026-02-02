import React, { useState } from 'react';
import { Trip } from '../types';
import { X, Star, Save, PenLine } from 'lucide-react';

interface TripReviewModalProps {
  trip: Trip;
  onClose: () => void;
  onSave: (tripId: string, reviewText: string, rating: number) => void;
}

const TripReviewModal: React.FC<TripReviewModalProps> = ({ trip, onClose, onSave }) => {
  const [reviewText, setReviewText] = useState(trip.review?.text || '');
  const [rating, setRating] = useState(trip.rating);
  const [hoverRating, setHoverRating] = useState(0);

  const handleSave = () => {
    onSave(trip.id, reviewText, rating);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div>
             <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
               <PenLine size={18} className="text-brand-500" />
               Trip Memory
             </h3>
             <p className="text-xs text-slate-500 font-medium">{trip.destination}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Rating */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Rate Experience</span>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star 
                    size={32} 
                    fill={(hoverRating || rating) >= star ? "#f59e0b" : "none"} 
                    className={(hoverRating || rating) >= star ? "text-amber-500" : "text-slate-300"} 
                  />
                </button>
              ))}
            </div>
            <span className="text-xs text-amber-600 font-medium">
                {rating === 5 ? "Absolutely Amazing!" : rating === 4 ? "Very Good" : rating === 3 ? "Average" : "Could be better"}
            </span>
          </div>

          {/* Text Area */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">My Memory Journal</label>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="What was the best part? Any hidden gems? Write your memory here to save it forever..."
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:outline-none text-slate-700 resize-none h-40 text-sm leading-relaxed"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition-colors text-sm"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={!reviewText.trim()}
            className="px-5 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm shadow-sm"
          >
            <Save size={16} />
            Save Memory
          </button>
        </div>
      </div>
    </div>
  );
};

export default TripReviewModal;
import React from 'react';
import { Trip } from '../types';
import { MapPin, Calendar, Star, PenLine, Quote } from 'lucide-react';

interface TripCardProps {
  trip: Trip;
  onReviewClick?: (trip: Trip) => void;
}

const TripCard: React.FC<TripCardProps> = ({ trip, onReviewClick }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow duration-300 flex flex-col h-full">
      <div className="h-40 w-full relative bg-gray-200 group">
        <img 
          src={trip.imageUrl || `https://picsum.photos/seed/${trip.id}/400/200`} 
          alt={trip.destination}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md flex items-center gap-1 text-xs font-semibold text-amber-500 shadow-sm">
          <Star size={12} fill="currentColor" />
          <span>{trip.rating}</span>
        </div>
        {/* Overlay for actions */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            {onReviewClick && (
                <button 
                    onClick={() => onReviewClick(trip)}
                    className="bg-white text-slate-800 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg hover:bg-brand-50 flex items-center gap-1 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300"
                >
                    <PenLine size={12} />
                    {trip.review ? 'Edit Memory' : 'Write Memory'}
                </button>
            )}
        </div>
      </div>
      
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-1">
          <MapPin size={16} className="text-brand-500" />
          {trip.destination}
        </h3>
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
          <Calendar size={14} />
          <span>{trip.date}</span>
          <span className="text-slate-300">•</span>
          <span>{trip.duration}</span>
        </div>
        
        <p className="text-sm text-slate-600 line-clamp-2 italic mb-3 flex-1">
          "{trip.notes}"
        </p>

        {/* Saved Memory/Feedback Preview */}
        {trip.review && (
            <div className="mt-2 bg-brand-50/50 p-2 rounded-lg border border-brand-100">
                <div className="flex gap-1 mb-1">
                   {[...Array(5)].map((_, i) => (
                      <Star key={i} size={8} className={i < trip.rating ? "text-amber-500 fill-amber-500" : "text-slate-300"} />
                   ))}
                </div>
                <p className="text-xs text-brand-800 line-clamp-2 flex gap-1">
                    <Quote size={10} className="flex-shrink-0 mt-0.5 opacity-50" />
                    {trip.review.text}
                </p>
            </div>
        )}

        {!trip.review && onReviewClick && (
            <button 
                onClick={() => onReviewClick(trip)}
                className="mt-3 w-full py-1.5 border border-dashed border-slate-300 rounded-lg text-xs text-slate-400 font-medium hover:border-brand-300 hover:text-brand-500 hover:bg-brand-50 transition-colors flex items-center justify-center gap-1"
            >
                <PenLine size={12} /> Add to memories
            </button>
        )}
      </div>
    </div>
  );
};

export default TripCard;
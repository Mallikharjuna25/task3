import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiStar } from 'react-icons/fi';
import axios from '../../api/axios';
import { toast } from 'react-hot-toast';

const FeedbackModal = ({ isOpen, onClose, eventId, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        overallRating: 5,
        aspectRatings: {
            organization: 5,
            contentQuality: 5,
            speaker: 5
        },
        writtenFeedback: ''
    });

    const handleRatingChange = (field, value, isAspect = false) => {
        if (isAspect) {
            setFormData(prev => ({
                ...prev,
                aspectRatings: { ...prev.aspectRatings, [field]: value }
            }));
        } else {
            setFormData(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post('/feedback', { eventId, ...formData });
            toast.success('Feedback submitted successfully!');
            if (onSuccess) onSuccess();
            onClose();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to submit feedback');
        } finally {
            setLoading(false);
        }
    };

    const StarRating = ({ value, onChange }) => {
        return (
            <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                    <button
                        key={star}
                        type="button"
                        onClick={() => onChange(star)}
                        className={`text-2xl transition-colors ${value >= star ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-400/50'}`}
                    >
                        <FiStar className={value >= star ? "fill-current" : ""} />
                    </button>
                ))}
            </div>
        );
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-6 bg-black/70 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-surface-card border border-surface-border rounded-xl w-full max-w-lg shadow-2xl relative"
                        style={{ maxHeight: '95vh', display: 'flex', flexDirection: 'column' }}
                    >
                        {/* Header - Sticky */}
                        <div className="flex justify-between items-center p-4 border-b border-white/10 shrink-0 bg-surface-card rounded-t-xl z-20">
                            <div>
                                <h2 className="text-xl font-bold text-white">Event Feedback</h2>
                                <p className="text-xs text-gray-400 mt-0.5">We value your opinion.</p>
                            </div>
                            <button onClick={onClose} className="p-2 bg-white/5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
                                <FiX size={18} />
                            </button>
                        </div>

                        {/* Scrollable Body Container */}
                        <div className="overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent stretch" style={{ flex: '1 1 auto' }}>
                            <form id="feedback-form" onSubmit={handleSubmit} className="space-y-6">

                                {/* Overall Rating */}
                                <div className="text-center bg-white/5 p-4 rounded-xl border border-white/5">
                                    <label className="block text-xs font-bold text-gray-300 mb-3 uppercase tracking-widest">Overall Experience</label>
                                    <div className="flex justify-center">
                                        <StarRating
                                            value={formData.overallRating}
                                            onChange={(val) => handleRatingChange('overallRating', val)}
                                        />
                                    </div>
                                </div>

                                {/* Specific Aspects */}
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-white/10 pb-2">Rate Specific Aspects</h4>

                                    <div className="bg-white/5 p-4 rounded-xl space-y-4 border border-white/5">
                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-3">
                                            <div className="text-left">
                                                <span className="text-gray-200 text-sm font-medium block">Organization & Venue</span>
                                                <span className="text-[10px] sm:text-xs text-gray-500">How smooth was the process?</span>
                                            </div>
                                            <StarRating
                                                value={formData.aspectRatings.organization}
                                                onChange={(val) => handleRatingChange('organization', val, true)}
                                            />
                                        </div>

                                        <div className="h-px w-full bg-white/5" />

                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-3">
                                            <div className="text-left">
                                                <span className="text-gray-200 text-sm font-medium block">Content Quality</span>
                                                <span className="text-[10px] sm:text-xs text-gray-500">Was it relevant and useful?</span>
                                            </div>
                                            <StarRating
                                                value={formData.aspectRatings.contentQuality}
                                                onChange={(val) => handleRatingChange('contentQuality', val, true)}
                                            />
                                        </div>

                                        <div className="h-px w-full bg-white/5" />

                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-3">
                                            <div className="text-left">
                                                <span className="text-gray-200 text-sm font-medium block">Speaker / Host</span>
                                                <span className="text-[10px] sm:text-xs text-gray-500">Rate the delivery.</span>
                                            </div>
                                            <StarRating
                                                value={formData.aspectRatings.speaker}
                                                onChange={(val) => handleRatingChange('speaker', val, true)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Written Feedback */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Additional Comments</label>
                                    <textarea
                                        value={formData.writtenFeedback}
                                        onChange={(e) => setFormData(prev => ({ ...prev, writtenFeedback: e.target.value }))}
                                        className="w-full bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary-light transition-colors resize-none h-24"
                                        placeholder="What did you like the most? Any areas for improvement?"
                                    />
                                </div>
                            </form>
                        </div>

                        {/* Footer - Sticky */}
                        <div className="p-4 border-t border-white/10 shrink-0 bg-surface-card rounded-b-xl z-20 flex justify-end gap-3 sticky bottom-0">
                            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="feedback-form"
                                disabled={loading}
                                className="btn-primary flex items-center gap-2 px-6 text-sm py-2"
                            >
                                {loading ? 'Submitting...' : 'Submit Review'}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default FeedbackModal;

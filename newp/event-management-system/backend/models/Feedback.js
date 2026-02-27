import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    aspectRatings: {
        organization: { type: Number, min: 1, max: 5 },
        contentQuality: { type: Number, min: 1, max: 5 },
        speaker: { type: Number, min: 1, max: 5 }
    },
    writtenFeedback: { type: String, trim: true },
    submittedAt: { type: Date, default: Date.now }
});

// Prevent duplicate Feedback submissions by the same student for the same event
feedbackSchema.index({ event: 1, student: 1 }, { unique: true });

const Feedback = mongoose.model('Feedback', feedbackSchema);
export default Feedback;

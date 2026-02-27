import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import Feedback from '../models/Feedback.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// @desc    Submit feedback for an event
// @route   POST /api/feedback
// @access  Private (Student)
export const submitFeedback = asyncHandler(async (req, res) => {
    const { eventId, overallRating, aspectRatings, writtenFeedback } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
        res.status(404);
        throw new Error('Event not found');
    }

    if (event.status !== 'Completed') {
        res.status(400);
        throw new Error('Feedback can only be submitted for completed events');
    }

    const registration = await Registration.findOne({ event: eventId, student: req.user._id });
    if (!registration) {
        res.status(403);
        throw new Error('You must be registered for this event to submit feedback');
    }

    try {
        const feedback = await Feedback.create({
            event: eventId,
            student: req.user._id,
            overallRating,
            aspectRatings,
            writtenFeedback
        });

        // O(1) Atomic Update for Event's averageRating and totalRatings
        // New Average = ((Old Average * Old Total) + New Rating) / (Old Total + 1)
        await Event.findByIdAndUpdate(
            eventId,
            [
                {
                    $set: {
                        averageRating: {
                            $divide: [
                                {
                                    $add: [
                                        { $multiply: [{ $ifNull: ["$averageRating", 0] }, { $ifNull: ["$totalRatings", 0] }] },
                                        overallRating
                                    ]
                                },
                                { $add: [{ $ifNull: ["$totalRatings", 0] }, 1] }
                            ]
                        },
                        totalRatings: { $add: [{ $ifNull: ["$totalRatings", 0] }, 1] }
                    }
                }
            ],
            { new: true }
        );

        res.status(201).json({ message: 'Feedback submitted successfully', feedback });
    } catch (error) {
        // Handle MongoDB unique index violation
        if (error.code === 11000) {
            res.status(400);
            throw new Error('You have already submitted feedback for this event');
        }
        res.status(500);
        throw new Error(error.message);
    }
});

// @desc    Get analytics for an event
// @route   GET /api/feedback/analytics/:eventId
// @access  Private (Organizer)
export const getEventAnalytics = asyncHandler(async (req, res) => {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
        res.status(404);
        throw new Error('Event not found');
    }

    // Verify organizer owns event
    if (event.organizer.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to view analytics for this event');
    }

    // Registration Stats
    const totalRegistrations = await Registration.countDocuments({ event: eventId });
    const totalAttendance = await Registration.countDocuments({ event: eventId, attended: true });

    // Feedback Aggregation
    const objectIdEventId = new mongoose.Types.ObjectId(eventId);

    const stats = await Feedback.aggregate([
        { $match: { event: objectIdEventId } },
        {
            $group: {
                _id: null,
                averageOverall: { $avg: '$overallRating' },
                avgOrganization: { $avg: '$aspectRatings.organization' },
                avgContentQuality: { $avg: '$aspectRatings.contentQuality' },
                avgSpeaker: { $avg: '$aspectRatings.speaker' },
                totalFeedback: { $sum: 1 }
            }
        }
    ]);

    const distribution = await Feedback.aggregate([
        { $match: { event: objectIdEventId } },
        { $group: { _id: '$overallRating', count: { $sum: 1 } } },
        { $sort: { _id: -1 } }
    ]);

    // Format distribution into a 1-5 array
    const distributionMap = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distribution.forEach(item => {
        distributionMap[item._id] = item.count;
    });

    const recentFeedback = await Feedback.find({ event: eventId })
        .sort({ submittedAt: -1 })
        .limit(10)
        .populate('student', 'name registerNumber');

    res.json({
        attendance: {
            total: totalRegistrations,
            attended: totalAttendance,
            percentage: totalRegistrations > 0 ? (totalAttendance / totalRegistrations) * 100 : 0
        },
        feedback: {
            stats: stats.length > 0 ? stats[0] : null,
            distribution: Object.keys(distributionMap).map(key => ({
                rating: parseInt(key),
                count: distributionMap[key]
            })).reverse(),
            recent: recentFeedback
        }
    });
});

// @desc    Update feedback for an event
// @route   PUT /api/feedback/:id
// @access  Private (Student)
export const editFeedback = asyncHandler(async (req, res) => {
    const { overallRating, aspectRatings, writtenFeedback } = req.body;
    const feedbackId = req.params.id;

    const feedback = await Feedback.findById(feedbackId);
    if (!feedback) {
        res.status(404);
        throw new Error('Feedback not found');
    }

    if (feedback.student.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to edit this feedback');
    }

    const oldRating = feedback.overallRating;
    const eventId = feedback.event;

    // Update feedback doc
    feedback.overallRating = overallRating || feedback.overallRating;
    feedback.aspectRatings = aspectRatings || feedback.aspectRatings;
    feedback.writtenFeedback = writtenFeedback !== undefined ? writtenFeedback : feedback.writtenFeedback;
    const updatedFeedback = await feedback.save();

    // O(1) Atomic Update for Event's averageRating
    // If rating changed, New Average = ((Old Average * Total) - Old Rating + New Rating) / Total
    if (overallRating && oldRating !== overallRating) {
        await Event.findByIdAndUpdate(
            eventId,
            [
                {
                    $set: {
                        averageRating: {
                            $cond: {
                                if: { $gt: [{ $ifNull: ["$totalRatings", 0] }, 0] },
                                then: {
                                    $divide: [
                                        {
                                            $add: [
                                                { $subtract: [{ $multiply: [{ $ifNull: ["$averageRating", 0] }, { $ifNull: ["$totalRatings", 0] }] }, oldRating] },
                                                overallRating
                                            ]
                                        },
                                        { $ifNull: ["$totalRatings", 0] }
                                    ]
                                },
                                else: 0
                            }
                        }
                    }
                }
            ],
            { new: true }
        );
    }

    res.json({ message: 'Feedback updated successfully', feedback: updatedFeedback });
});

// @desc    Delete feedback for an event
// @route   DELETE /api/feedback/:id
// @access  Private (Student)
export const deleteFeedback = asyncHandler(async (req, res) => {
    const feedbackId = req.params.id;

    const feedback = await Feedback.findById(feedbackId);
    if (!feedback) {
        res.status(404);
        throw new Error('Feedback not found');
    }

    if (feedback.student.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this feedback');
    }

    const oldRating = feedback.overallRating;
    const eventId = feedback.event;

    await Feedback.findByIdAndDelete(feedbackId);

    // O(1) Atomic Update for Event's averageRating and totalRatings
    // New Average = ((Old Average * Old Total) - Old Rating) / (Old Total - 1)
    await Event.findByIdAndUpdate(
        eventId,
        [
            {
                $set: {
                    averageRating: {
                        $cond: {
                            // If totalRatings will be 0 after decrement, set average to 0
                            if: { $lte: [{ $ifNull: ["$totalRatings", 0] }, 1] },
                            then: 0,
                            else: {
                                $divide: [
                                    {
                                        $subtract: [
                                            { $multiply: [{ $ifNull: ["$averageRating", 0] }, { $ifNull: ["$totalRatings", 0] }] },
                                            oldRating
                                        ]
                                    },
                                    { $subtract: [{ $ifNull: ["$totalRatings", 0] }, 1] }
                                ]
                            }
                        }
                    },
                    totalRatings: {
                        $cond: {
                            if: { $gt: [{ $ifNull: ["$totalRatings", 0] }, 0] },
                            then: { $subtract: [{ $ifNull: ["$totalRatings", 0] }, 1] },
                            else: 0
                        }
                    }
                }
            }
        ],
        { new: true }
    );

    res.json({ message: 'Feedback deleted successfully' });
});

import asyncHandler from 'express-async-handler';
import Organizer from '../models/Organizer.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// @desc    Get Organizer profile
// @route   GET /api/organizer/profile
// @access  Private / Organizer
export const getProfile = asyncHandler(async (req, res) => {
    const organizer = await Organizer.findById(req.user._id).select('-password');
    if (organizer) {
        res.json(organizer);
    } else {
        res.status(404);
        throw new Error('Organizer not found');
    }
});

// @desc    Create an Event
// @route   POST /api/organizer/events
// @access  Private / Organizer / Approved
export const createEvent = asyncHandler(async (req, res) => {
    let { title, description, date, time, endDate, endTime, venue, category, maxParticipants, customFields, bannerImage } = req.body;

    if (typeof customFields === 'string') {
        customFields = JSON.parse(customFields);
    }

    const event = new Event({
        title,
        description,
        date,
        time,
        endDate,
        endTime,
        venue,
        category,
        bannerImage,
        maxParticipants,
        organizer: req.user._id,
        organizerCollegeName: req.user.collegeName,
        customFields: customFields || []
    });

    const createdEvent = await event.save();
    res.status(201).json(createdEvent);
});

// @desc    Update an Event
// @route   PUT /api/organizer/events/:eventId
// @access  Private / Organizer / Approved
export const updateEvent = asyncHandler(async (req, res) => {
    let { title, description, date, time, endDate, endTime, venue, category, capacity, maxParticipants, status, customFields, bannerImage } = req.body;

    const event = await Event.findById(req.params.eventId);

    if (!event || event.organizer.toString() !== req.user._id.toString()) {
        res.status(404);
        throw new Error('Event not found or unauthorized');
    }

    if (typeof customFields === 'string') {
        customFields = JSON.parse(customFields);
    }

    // Capacity is sometimes sent as maxParticipants or capacity from frontend
    const participantsLimit = maxParticipants || capacity || event.maxParticipants;

    event.title = title || event.title;
    event.description = description || event.description;
    event.date = date || event.date;
    event.time = time || event.time;

    // Explicitly set optional fields, allow clearing them
    event.endDate = endDate !== undefined ? endDate : event.endDate;
    event.endTime = endTime !== undefined ? endTime : event.endTime;

    event.venue = venue || event.venue;
    event.category = category || event.category;
    event.maxParticipants = participantsLimit;
    event.status = status || event.status;

    if (bannerImage !== undefined) {
        event.bannerImage = bannerImage;
    }
    if (customFields) {
        event.customFields = customFields;
    }

    const updatedEvent = await event.save();
    res.json(updatedEvent);
});

// @desc    Get Organizer's events
// @route   GET /api/organizer/events
// @access  Private / Organizer / Approved
export const getMyEvents = asyncHandler(async (req, res) => {
    const events = await Event.find({ organizer: req.user._id }).sort({ createdAt: -1 });
    res.json(events);
});

// @desc    Get Event Participants
// @route   GET /api/organizer/events/:eventId/participants
// @access  Private / Organizer / Approved
export const getEventParticipants = asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.eventId);

    if (!event || event.organizer.toString() !== req.user._id.toString()) {
        res.status(404);
        throw new Error('Event not found or unauthorized');
    }

    const registrations = await Registration.find({ event: req.params.eventId })
        .populate('student', '-password')
        .sort({ registeredAt: -1 });

    res.json(registrations);
});

// @desc    Scan QR and Mark Attendance
// @route   POST /api/organizer/events/:eventId/scan
// @access  Private / Organizer / Approved
export const scanQR = asyncHandler(async (req, res) => {
    const { qrData } = req.body;
    const eventId = req.params.eventId;

    let parsedData;
    try {
        parsedData = JSON.parse(qrData);
    } catch (err) {
        res.status(400);
        throw new Error('Invalid QR Data format');
    }

    const { registrationId, eventId: qrEventId } = parsedData;

    if (qrEventId !== eventId) {
        res.status(400);
        throw new Error('QR code does not belong to this event');
    }

    const registration = await Registration.findById(registrationId).populate('student', 'collegeName');

    if (!registration) {
        res.status(404);
        throw new Error('Registration not found');
    }

    if (registration.attended) {
        res.status(400);
        throw new Error('Already marked as attended');
    }

    registration.attended = true;
    registration.attendedAt = Date.now();
    await registration.save();

    res.json({ message: 'Attendance marked successfully', student: registration });
});

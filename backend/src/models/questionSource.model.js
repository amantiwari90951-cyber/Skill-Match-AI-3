const mongoose = require("mongoose")

const questionSourceSchema = new mongoose.Schema({
    sourceTitle: {
        type: String,
        required: true,
        trim: true
    },
    sourceUrl: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    domain: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    publisher: {
        type: String,
        required: true,
        trim: true
    },
    author: {
        type: String,
        trim: true
    },
    publicationDate: {
        type: String,
        trim: true
    },
    interviewDate: {
        type: String,
        trim: true
    },
    accessedAt: {
        type: Date,
        default: Date.now
    },
    lastVerifiedAt: {
        type: Date,
        default: Date.now
    },
    sourceType: {
        type: String,
        enum: ["official_resource", "candidate_reported", "editorial_collection", "representative_practice"],
        required: true
    },
    sourceCredibility: {
        type: String,
        default: "Public web source reviewed for attribution"
    },
    companySlugs: {
        type: [String],
        default: [],
        index: true
    },
    extractionStatus: {
        type: String,
        enum: ["seeded", "extracted", "blocked", "manual", "failed"],
        default: "seeded"
    },
    availabilityStatus: {
        type: String,
        enum: ["verified", "flagged_unavailable", "archived"],
        default: "verified",
        index: true
    },
    submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    },
    notes: {
        type: String
    }
}, {
    timestamps: true
})

const questionSourceModel = mongoose.model("QuestionSource", questionSourceSchema)

module.exports = questionSourceModel

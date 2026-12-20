const mongoose = require("mongoose")

const userQuestionProgressSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true,
        index: true
    },
    questionId: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    questionRef: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InterviewQuestion"
    },
    companySlugs: {
        type: [String],
        default: []
    },
    isBookmarked: {
        type: Boolean,
        default: false
    },
    preparationStatus: {
        type: String,
        enum: ["Not Started", "Learning", "Practiced", "Mastered"],
        default: "Not Started",
        index: true
    },
    confidenceRating: {
        type: Number,
        min: 1,
        max: 5
    },
    lastPracticedAt: {
        type: Date
    },
    practiceCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
})

userQuestionProgressSchema.index({ userId: 1, questionId: 1 }, { unique: true })

const userQuestionProgressModel = mongoose.model("UserQuestionProgress", userQuestionProgressSchema)

module.exports = userQuestionProgressModel

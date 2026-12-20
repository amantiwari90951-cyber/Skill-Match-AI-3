const mongoose = require("mongoose")

const interviewQuestionSchema = new mongoose.Schema({
    questionId: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    companyIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company"
    }],
    companySlugs: {
        type: [String],
        required: true,
        index: true
    },
    questionTitle: {
        type: String,
        required: true,
        trim: true
    },
    normalizedTitle: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        index: true
    },
    questionText: {
        type: String,
        required: true
    },
    shortAnswer: {
        type: String,
        required: true
    },
    detailedExplanation: {
        type: String,
        required: true
    },
    solutionApproach: {
        type: [String],
        default: []
    },
    example: {
        type: String,
        default: ""
    },
    programmingSolutions: {
        cpp: { type: String },
        java: { type: String },
        python: { type: String },
        javascript: { type: String }
    },
    sqlSnippet: {
        type: String
    },
    timeComplexity: {
        type: String,
        default: ""
    },
    spaceComplexity: {
        type: String,
        default: ""
    },
    edgeCases: {
        type: [String],
        default: []
    },
    answerFramework: {
        situation: { type: String },
        task: { type: String },
        action: { type: String },
        result: { type: String },
        customizableSample: { type: String }
    },
    followUpQuestions: {
        type: [String],
        default: []
    },
    role: {
        type: String,
        required: true,
        index: true
    },
    hiringTrack: {
        type: String,
        default: ""
    },
    experienceLevel: {
        type: String,
        enum: ["Internship", "Fresher / New Graduate", "0-2 years", "Experienced"],
        default: "Fresher / New Graduate",
        index: true
    },
    interviewRound: {
        type: String,
        enum: [
            "Online Assessment",
            "Coding Round",
            "Technical Interview",
            "Managerial Interview",
            "HR Interview",
            "Behavioral Interview",
            "System Design"
        ],
        required: true,
        index: true
    },
    topics: {
        type: [String],
        required: true,
        index: true
    },
    difficulty: {
        type: String,
        enum: ["Easy", "Medium", "Hard"],
        required: true,
        index: true
    },
    questionType: {
        type: String,
        enum: ["coding", "theoretical", "sql", "aptitude", "system_design", "hr_behavioral"],
        required: true
    },
    provenanceType: {
        type: String,
        enum: ["official_resource", "candidate_reported", "editorial_collection", "representative_practice"],
        required: true,
        index: true
    },
    provenanceLabel: {
        type: String,
        required: true
    },
    answerOrigin: {
        type: String,
        default: "Skill Match AI educational explanation"
    },
    sourceIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "QuestionSource"
    }],
    verificationStatus: {
        type: String,
        enum: ["approved", "pending_review", "rejected", "archived"],
        default: "approved",
        index: true
    },
    verifiedAt: {
        type: Date,
        default: Date.now
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    }
}, {
    timestamps: true
})

interviewQuestionSchema.index({
    questionTitle: "text",
    questionText: "text",
    topics: "text",
    role: "text",
    hiringTrack: "text",
    interviewRound: "text"
})

const interviewQuestionModel = mongoose.model("InterviewQuestion", interviewQuestionSchema)

module.exports = interviewQuestionModel

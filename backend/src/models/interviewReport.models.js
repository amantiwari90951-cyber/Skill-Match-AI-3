const mongoose = require('mongoose');


const technicalQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const behavioralQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const skillGapSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [ true, "Skill is required" ]
    },
    severity: {
        type: String,
        enum: [ "low", "medium", "high" ],
        required: [ true, "Severity is required" ]
    }
}, {
    _id: false
})

const preparationPlanSchema = new mongoose.Schema({
    day: {
        type: Number,
        required: [ true, "Day is required" ]
    },
    focus: {
        type: String,
        required: [ true, "Focus is required" ]
    },
    tasks: [ {
        type: String,
        required: [ true, "Task is required" ]
    } ]
})

const interviewReportSchema = new mongoose.Schema({
    jobDescription: {
        type: String,
        required: [ true, "Job description is required" ]
    },
    resume: {
        type: String,
    },
    selfDescription: {
        type: String,
    },
    matchScore: {
        type: Number,
        min: 0,
        max: 100,
    },
    technicalQuestions: [ technicalQuestionSchema ],
    behavioralQuestions: [ behavioralQuestionSchema ],
    skillGaps: [ skillGapSchema ],
    preparationPlan: [ preparationPlanSchema ],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    },
    title: {
        type: String,
        required: [ true, "Job title is required" ]
    },
    aiModelId: {
        type: String
    },
    aiModelName: {
        type: String
    },
    aiProvider: {
        type: String
    },
    keywordMatchScore: {
        type: Number
    },
    keywordAnalysisReport: {
        type: mongoose.Schema.Types.Mixed
    },
    keywordAnalysisHash: {
        type: String
    },
    keywordAnalysisModelId: {
        type: String
    },
    tailoredResume: {
        type: mongoose.Schema.Types.Mixed
    },
    tailoredResumeModelId: {
        type: String
    },
    tailoredResumeProvider: {
        type: String
    },
    tailoredResumeGeneratedAt: {
        type: Date
    },
    tailoredResumeSourceHash: {
        type: String
    },
    tailoredResumeValidationVersion: {
        type: Number
    },
    tailoredResumeAtsValidation: {
        type: mongoose.Schema.Types.Mixed
    },
    tailoredResumeStyle: {
        type: mongoose.Schema.Types.Mixed
    },
    tailoredResumeRevision: {
        type: Number,
        default: 1
    },
    tailoredResumeVersions: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
    },
    tailoredJobContext: {
        type: mongoose.Schema.Types.Mixed
    }
}, {
    timestamps: true
})


const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema);

module.exports = interviewReportModel;  
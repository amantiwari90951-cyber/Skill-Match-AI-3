const mongoose = require("mongoose")

const officialPrepLinkSchema = new mongoose.Schema({
    title: { type: String, required: true },
    url: { type: String, required: true }
}, { _id: false })

const companySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    aliases: {
        type: [String],
        default: []
    },
    category: {
        type: String,
        enum: ["global_tech", "india_campus"],
        required: true,
        index: true
    },
    shortCode: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    hiringTracks: {
        type: [String],
        default: []
    },
    officialPrepLinks: {
        type: [officialPrepLinkSchema],
        default: []
    },
    displayOrder: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true
})

const companyModel = mongoose.model("Company", companySchema)

module.exports = companyModel

const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const userModel = require("../models/user.model")

async function authUser(req, res, next) {

    const token = req.cookies.token

    if (!token) {
        return res.status(401).json({
            message: "Token not provided."
        })
    }

    const isTokenBlacklisted = await tokenBlacklistModel.findOne({
        token
    })

    if (isTokenBlacklisted) {
        return res.status(401).json({
            message: "token is invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = decoded

        next()

    } catch {

        return res.status(401).json({
            message: "Invalid token."
        })
    }

}

async function optionalAuthUser(req, res, next) {
    const token = req.cookies?.token
    if (!token) {
        req.user = null
        return next()
    }

    try {
        const isTokenBlacklisted = await tokenBlacklistModel.findOne({ token })
        if (isTokenBlacklisted) {
            req.user = null
            return next()
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
    } catch {
        req.user = null
    }
    return next()
}

async function authAdmin(req, res, next) {
    if (!req.user?.id) {
        return res.status(401).json({ message: "Authentication required." })
    }

    const user = await userModel.findById(req.user.id).select("role username email")
    if (!user || user.role !== "admin") {
        return res.status(403).json({
            message: "Admin privileges required for source curation."
        })
    }

    req.adminUser = user
    return next()
}

module.exports = { authUser, optionalAuthUser, authAdmin }
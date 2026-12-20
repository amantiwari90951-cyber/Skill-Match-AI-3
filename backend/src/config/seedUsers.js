const bcrypt = require("bcryptjs")
const userModel = require("../models/user.model")

function isDefaultSeedingEnabled() {
    return process.env.NODE_ENV !== "production" && process.env.SEED_DEFAULT_USERS === "true"
}

/**
 * Seeds optional development/demo accounts ONLY when explicitly enabled outside production
 * using environment-provided passwords (never hardcoded credentials or role overrides).
 */
async function seedUsers() {
    if (!isDefaultSeedingEnabled()) {
        return { seededCount: 0, skipped: true }
    }

    const configuredUsers = [
        {
            username: "admin",
            email: "admin@interview.com",
            password: process.env.SEED_ADMIN_PASSWORD,
            role: "admin"
        },
        {
            username: "demo",
            email: "demo@interview.com",
            password: process.env.SEED_DEMO_PASSWORD,
            role: "user"
        }
    ]

    let seededCount = 0

    for (const user of configuredUsers) {
        if (!user.password || String(user.password).trim().length < 8) {
            continue
        }

        const existingUser = await userModel.findOne({
            $or: [{ username: user.username }, { email: user.email }]
        })

        if (existingUser) {
            continue
        }

        const hashedPassword = await bcrypt.hash(String(user.password), 10)

        await userModel.create({
            username: user.username,
            email: user.email,
            password: hashedPassword,
            role: user.role
        })

        seededCount += 1
        console.log(`Created dev seed user: ${user.username} (${user.email})`)
    }

    return { seededCount, skipped: false }
}

module.exports = seedUsers

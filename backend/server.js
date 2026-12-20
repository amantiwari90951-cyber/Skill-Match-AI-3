require("dotenv").config()
const app = require("./src/app")
const connectToDB = require("./src/config/database")
const seedUsers = require("./src/config/seedUsers")
const { seedCompanyQuestions } = require("./src/config/seedCompanyQuestions")

async function startServer() {
    await connectToDB()
    if (process.env.NODE_ENV !== "production" && process.env.SEED_DEFAULT_USERS === "true") {
        await seedUsers()
    }
    await seedCompanyQuestions()

    app.listen(3000, () => {
        console.log("Server is running on port 3000")
    })
}

startServer().catch((error) => {
    console.error("Failed to start server:", error)
    process.exit(1)
})
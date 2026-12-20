const DEFAULT_MODEL_ID = "gemini-4-hydrogen"

const AI_MODEL_REGISTRY = Object.freeze({
    "gemini-4-hydrogen": Object.freeze({
        id: "gemini-4-hydrogen",
        provider: "google",
        modelName: "gemini-4-hydrogen",
        displayName: "Gemini 4 Hydrogen",
        fallbackModels: Object.freeze([
            "gemini-3.5-flash-lite",
            "gemini-flash-lite-latest"
        ])
    }),
    "nemotron-3.5-lightning-30b-a3b": Object.freeze({
        id: "nemotron-3.5-lightning-30b-a3b",
        provider: "nvidia",
        modelName: "nvidia/nemotron-3.5-lightning-30b-a3b",
        displayName: "Nemotron 3.5 Lightning 30B A3B",
        disableThinking: true
    }),
    "minimax-m3.1-flash": Object.freeze({
        id: "minimax-m3.1-flash",
        provider: "nvidia",
        modelName: "minimaxai/minimax-m3.1-flash",
        displayName: "MiniMax M3.1 Flash",
        disableThinking: true,
        temperature: 1.0,
        topP: 0.95,
        timeoutMs: 45000
    }),
    "inkling-2-mini": Object.freeze({
        id: "inkling-2-mini",
        provider: "nvidia",
        modelName: "thinkingmachines/inkling-2-mini",
        displayName: "Inkling 2 Mini",
        disableThinking: true
    })
})

class InvalidModelError extends Error {
    constructor(message) {
        super(message)
        this.name = "InvalidModelError"
        this.statusCode = 400
    }
}

/**
 * Resolves a frontend model ID against the server-side allowlist.
 * Defaults to Gemini 4 Hydrogen when omitted for backward compatibility.
 */
function resolveAiModel(requestedModelId) {
    if (requestedModelId === undefined || requestedModelId === null || String(requestedModelId).trim() === "") {
        return AI_MODEL_REGISTRY[DEFAULT_MODEL_ID]
    }

    const normalizedId = String(requestedModelId).trim()

    if (!Object.prototype.hasOwnProperty.call(AI_MODEL_REGISTRY, normalizedId)) {
        throw new InvalidModelError(`Unsupported AI model "${normalizedId}". Please select an available model.`)
    }

    return AI_MODEL_REGISTRY[normalizedId]
}

module.exports = {
    DEFAULT_MODEL_ID,
    AI_MODEL_REGISTRY,
    InvalidModelError,
    resolveAiModel
}

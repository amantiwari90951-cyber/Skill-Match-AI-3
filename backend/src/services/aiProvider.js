const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const { resolveAiModel } = require("../config/aiModels")
const { buildStrictJsonSchema } = require("./resumeSchema")

const googleApiKey = (process.env.GOOGLE_GENAI_API_KEY || "").trim()
const ai = googleApiKey
    ? new GoogleGenAI({ apiKey: googleApiKey })
    : null

const DEFAULT_NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"
const NVIDIA_REQUEST_TIMEOUT_MS = 45000
const GOOGLE_REQUEST_TIMEOUT_MS = 45000
const NVIDIA_POLL_INTERVAL_MS = 1500
const NVIDIA_MAX_POLL_ATTEMPTS = 20

class AiServiceError extends Error {
    constructor(message, statusCode = 500) {
        super(message)
        this.name = "AiServiceError"
        this.statusCode = statusCode
    }
}

function extractAndParseJson(rawText) {
    if (typeof rawText !== "string" || !rawText.trim()) {
        throw new Error("Empty model response.")
    }

    let cleaned = rawText
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .trim()

    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i)
    if (fenceMatch && fenceMatch[1]) {
        cleaned = fenceMatch[1].trim()
    }

    try {
        return JSON.parse(cleaned)
    } catch {
        const firstBrace = cleaned.indexOf("{")
        const lastBrace = cleaned.lastIndexOf("}")
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1))
        }
        throw new Error("Invalid JSON returned by model.")
    }
}

function resolveNvidiaEndpoint() {
    const rawBase = (process.env.NVIDIA_BASE_URL || DEFAULT_NVIDIA_BASE_URL).trim().replace(/\/+$/, "")
    try {
        const parsed = new URL(`${rawBase}/chat/completions`)
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            throw new Error("Invalid protocol")
        }
        return parsed.toString()
    } catch {
        throw new AiServiceError("NVIDIA_BASE_URL is invalid. Expected a valid http(s) base URL.", 500)
    }
}

function mapNvidiaHttpError(status, messageText) {
    const detail = (messageText || "").slice(0, 220)
    if (status === 400) {
        return new AiServiceError(`NVIDIA API rejected the request: ${detail || "Bad request."}`, 400)
    }
    if (status === 401) {
        return new AiServiceError("NVIDIA API authentication failed. Please verify NVIDIA_API_KEY.", 401)
    }
    if (status === 403) {
        return new AiServiceError("Access denied for the selected NVIDIA model.", 403)
    }
    if (status === 404) {
        return new AiServiceError("NVIDIA API endpoint or model was not found.", 502)
    }
    if (status === 429) {
        return new AiServiceError("NVIDIA API rate limit exceeded. Please wait a moment and try again.", 429)
    }
    if (status >= 500) {
        return new AiServiceError("NVIDIA AI service is temporarily unavailable. Please try again shortly.", 502)
    }
    return new AiServiceError(`NVIDIA API request failed (HTTP ${status}).`, 502)
}

async function pollPendingNvidiaResponse({ locationUrl, reqId, apiKey }) {
    const targetUrl = locationUrl || `https://api.nvcf.nvidia.com/v2/nvcf/pexec/status/${reqId}`
    for (let attempt = 0; attempt < NVIDIA_MAX_POLL_ATTEMPTS; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, NVIDIA_POLL_INTERVAL_MS))
        const pollResponse = await fetch(targetUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                Accept: "application/json"
            },
            signal: AbortSignal.timeout(30000)
        })

        if (pollResponse.status === 202) {
            continue
        }

        const text = await pollResponse.text()
        if (!pollResponse.ok) {
            throw mapNvidiaHttpError(pollResponse.status, text)
        }
        return JSON.parse(text)
    }

    throw new AiServiceError("NVIDIA AI request timed out while waiting for completion.", 504)
}

async function callNvidiaChatCompletion({
    modelName,
    messages,
    maxTokens,
    responseFormat,
    disableThinking,
    temperature = 0.25,
    topP = null,
    timeoutMs = NVIDIA_REQUEST_TIMEOUT_MS
}) {
    const apiKey = (process.env.NVIDIA_API_KEY || "").trim()
    if (!apiKey) {
        throw new AiServiceError("NVIDIA API key is not configured on the server.", 500)
    }

    const endpoint = resolveNvidiaEndpoint()
    const body = {
        model: modelName,
        messages,
        stream: false,
        max_tokens: maxTokens,
        temperature
    }

    if (typeof topP === "number") {
        body.top_p = topP
    }

    if (responseFormat) {
        body.response_format = responseFormat
    }

    if (disableThinking) {
        body.chat_template_kwargs = { enable_thinking: false }
    }

    let response
    try {
        response = await fetch(endpoint, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs)
        })
    } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
            throw new AiServiceError("NVIDIA AI request timed out. Please try again.", 504)
        }
        throw new AiServiceError("Unable to reach the NVIDIA NIM API endpoint.", 502)
    }

    if (response.status === 202) {
        const locationUrl = response.headers.get("location")
        const reqId = response.headers.get("nvcf-reqid")
        if (!locationUrl && !reqId) {
            throw new AiServiceError("NVIDIA API returned a pending response without a status handle.", 502)
        }
        return pollPendingNvidiaResponse({ locationUrl, reqId, apiKey })
    }

    const rawBody = await response.text()
    if (!response.ok) {
        let parsedMessage = rawBody
        try {
            const errJson = JSON.parse(rawBody)
            parsedMessage = errJson?.error?.message || errJson?.detail || errJson?.message || rawBody
        } catch {
            // Keep raw text snippet
        }
        throw mapNvidiaHttpError(response.status, parsedMessage)
    }

    try {
        return JSON.parse(rawBody)
    } catch {
        throw new AiServiceError("NVIDIA API returned an unreadable response payload.", 502)
    }
}

async function generateWithNvidiaStructured({ prompt, systemPrompt, schema, schemaName, validatePayload, modelConfig }) {
    const strictSchema = buildStrictJsonSchema(schema)
    const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
    ]

    const formatCandidates = [
        {
            type: "json_schema",
            json_schema: {
                name: schemaName,
                schema: strictSchema
            }
        },
        { type: "json_object" },
        null
    ]

    let activeFormatIdx = 0
    let maxTokens = 8192
    let retriedLength = false
    let disableThinking = Boolean(modelConfig.disableThinking)

    while (activeFormatIdx < formatCandidates.length) {
        const responseFormat = formatCandidates[activeFormatIdx]
        let completion

        try {
            completion = await callNvidiaChatCompletion({
                modelName: modelConfig.modelName,
                messages,
                maxTokens,
                responseFormat,
                disableThinking,
                temperature: typeof modelConfig.temperature === "number" ? modelConfig.temperature : 0.25,
                topP: typeof modelConfig.topP === "number" ? modelConfig.topP : null,
                timeoutMs: typeof modelConfig.timeoutMs === "number" ? modelConfig.timeoutMs : NVIDIA_REQUEST_TIMEOUT_MS
            })
        } catch (error) {
            if (error instanceof AiServiceError && error.statusCode === 504) {
                throw new AiServiceError(
                    `${modelConfig.displayName} timed out waiting for NVIDIA NIM (${modelConfig.modelName}). The hosted model endpoint is currently unresponsive—please retry or select another model.`,
                    504
                )
            }
            if (error instanceof AiServiceError && error.statusCode === 400) {
                if (disableThinking && /chat_template_kwargs|enable_thinking/i.test(error.message)) {
                    disableThinking = false
                    continue
                }
                if (activeFormatIdx < formatCandidates.length - 1) {
                    activeFormatIdx += 1
                    continue
                }
            }
            throw error
        }

        const choice = completion?.choices?.[0]
        const finishReason = choice?.finish_reason
        const content = choice?.message?.content

        if (!content || typeof content !== "string" || !content.trim()) {
            if (!retriedLength && finishReason === "length") {
                retriedLength = true
                maxTokens = 16384
                continue
            }
            throw new AiServiceError(`${modelConfig.displayName} returned an empty response. Please try again.`, 502)
        }

        try {
            const parsed = extractAndParseJson(content)
            return validatePayload(parsed)
        } catch (parseOrValidationError) {
            if (!retriedLength && (finishReason === "length" || parseOrValidationError instanceof SyntaxError)) {
                retriedLength = true
                maxTokens = 16384
                continue
            }

            if (parseOrValidationError instanceof z.ZodError) {
                if (activeFormatIdx < formatCandidates.length - 1) {
                    activeFormatIdx += 1
                    continue
                }
                throw new AiServiceError(
                    `${modelConfig.displayName} returned an incomplete structured response. Please try again.`,
                    502
                )
            }

            throw new AiServiceError(
                `${modelConfig.displayName} returned invalid JSON output. Please try again.`,
                502
            )
        }
    }

    throw new AiServiceError(`${modelConfig.displayName} failed to produce a valid structured response.`, 502)
}

function buildGoogleResponseSchema(schema) {
    const raw = zodToJsonSchema(schema)
    if (raw && typeof raw === "object") {
        const copy = { ...raw }
        delete copy.$schema
        return copy
    }
    return raw
}

async function generateWithGoogleStructured({ prompt, systemPrompt, schema, validatePayload, modelConfig }) {
    if (!ai) {
        throw new AiServiceError("Google Gemini API key is not configured on the server.", 500)
    }

    const combinedPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt
    const candidateModels = Array.from(
        new Set([modelConfig.modelName, ...(modelConfig.fallbackModels || [])].filter(Boolean))
    )
    const responseSchema = buildGoogleResponseSchema(schema)

    let lastError = null

    for (const candidateModelName of candidateModels) {
        let includeSchema = true

        for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
                const config = {
                    abortSignal: AbortSignal.timeout(GOOGLE_REQUEST_TIMEOUT_MS),
                    responseMimeType: "application/json"
                }
                if (includeSchema) {
                    config.responseSchema = responseSchema
                }

                const response = await ai.models.generateContent({
                    model: candidateModelName,
                    contents: combinedPrompt,
                    config
                })

                const parsed = extractAndParseJson(response.text)
                return validatePayload(parsed)
            } catch (error) {
                lastError = error
                const status = error?.status || error?.statusCode
                const message = String(error?.message || "")

                if (status === 400 && includeSchema && attempt === 0) {
                    includeSchema = false
                    continue
                }
                if (status === 503 && attempt === 0) {
                    await new Promise((resolve) => setTimeout(resolve, 1200))
                    continue
                }

                const isRetryableAcrossModels =
                    status === 429 ||
                    status === 503 ||
                    status === 404 ||
                    error?.name === "TimeoutError" ||
                    error?.name === "AbortError"

                if (isRetryableAcrossModels && candidateModelName !== candidateModels[candidateModels.length - 1]) {
                    console.warn(
                        `Google model "${candidateModelName}" unavailable (status=${status || error?.name}): ${message.slice(0, 160)}. Trying fallback Google model...`
                    )
                    break
                }

                if (error?.name === "TimeoutError" || error?.name === "AbortError") {
                    throw new AiServiceError(
                        `${modelConfig.displayName} timed out waiting for Google AI. Please retry or select another AI model.`,
                        504
                    )
                }
                if (error instanceof AiServiceError) {
                    throw error
                }
                if (error instanceof z.ZodError) {
                    if (attempt === 0) {
                        continue
                    }
                    throw new AiServiceError(
                        `${modelConfig.displayName} returned an incomplete structured response. Please try again.`,
                        502
                    )
                }
                if (status === 429) {
                    const isDailyQuota = /per\s*day|GenerateRequestsPerDay|free_tier/i.test(message)
                    throw new AiServiceError(
                        isDailyQuota
                            ? `${modelConfig.displayName} daily Google API quota is exhausted. Please select another AI model (e.g. Nemotron 3.5 Lightning) or update GOOGLE_GENAI_API_KEY.`
                            : "Gemini API rate limit exceeded. Please wait a moment and try again or select another AI model.",
                        429
                    )
                }
                if (status === 503) {
                    throw new AiServiceError(
                        `${modelConfig.displayName} is temporarily experiencing high demand. Please retry or select another AI model.`,
                        503
                    )
                }
                console.warn(`Google model "${candidateModelName}" failed:`, status || error?.name, message.slice(0, 220))
                throw new AiServiceError(
                    `${modelConfig.displayName} failed to generate structured content. Please retry or select another AI model.`,
                    502
                )
            }
        }
    }

    const lastStatus = lastError?.status || lastError?.statusCode
    const lastMessage = String(lastError?.message || "")
    if (lastStatus === 429) {
        const isDailyQuota = /per\s*day|GenerateRequestsPerDay|free_tier/i.test(lastMessage)
        throw new AiServiceError(
            isDailyQuota
                ? `${modelConfig.displayName} daily Google API quota is exhausted. Please select another AI model (e.g. Nemotron 3.5 Lightning) or update GOOGLE_GENAI_API_KEY.`
                : "Gemini API rate limit exceeded. Please wait a moment or select another AI model.",
            429
        )
    }
    if (lastStatus === 503) {
        throw new AiServiceError(
            `${modelConfig.displayName} is temporarily experiencing high demand. Please retry or select another AI model.`,
            503
        )
    }
    throw new AiServiceError(
        `${modelConfig.displayName} failed to generate structured content. Please retry or select another AI model.`,
        502
    )
}

/**
 * Shared provider router for structured JSON generation across all registered Google & NVIDIA models.
 */
async function generateStructuredJsonWithModel({
    prompt,
    systemPrompt,
    schema,
    schemaName,
    validatePayload,
    modelId
}) {
    const selectedModel = resolveAiModel(modelId)
    const validator = validatePayload || ((payload) => schema.parse(payload))

    let data
    if (selectedModel.provider === "google") {
        data = await generateWithGoogleStructured({
            prompt,
            systemPrompt,
            schema,
            validatePayload: validator,
            modelConfig: selectedModel
        })
    } else if (selectedModel.provider === "nvidia") {
        data = await generateWithNvidiaStructured({
            prompt,
            systemPrompt,
            schema,
            schemaName,
            validatePayload: validator,
            modelConfig: selectedModel
        })
    } else {
        throw new AiServiceError(`Unsupported AI provider "${selectedModel.provider}".`, 400)
    }

    return {
        data,
        selectedModel
    }
}

module.exports = {
    AiServiceError,
    hasGoogleAiClient: () => Boolean(ai),
    extractAndParseJson,
    generateWithGoogleStructured,
    generateWithNvidiaStructured,
    generateStructuredJsonWithModel
}

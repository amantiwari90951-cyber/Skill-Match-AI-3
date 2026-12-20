const dns = require("dns").promises
const net = require("net")

const MAX_REDIRECTS = 3
const REQUEST_TIMEOUT_MS = 12000
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024 // 2 MB

class JobUrlExtractionError extends Error {
    constructor(message, statusCode = 422, code = "JOB_URL_EXTRACTION_FAILED") {
        super(message)
        this.name = "JobUrlExtractionError"
        this.statusCode = statusCode
        this.code = code
    }
}

const BLOCKED_HOSTNAMES = new Set([
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
    "169.254.169.254",
    "0.0.0.0",
    "::1"
])

function ipv4ToInt(ip) {
    const parts = ip.split(".").map((p) => Number(p))
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
        return null
    }
    return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
}

function inCidr4(ipInt, baseStr, prefixLen) {
    const baseInt = ipv4ToInt(baseStr)
    if (baseInt === null || ipInt === null) return false
    const mask = prefixLen === 0 ? 0 : (0xffffffff << (32 - prefixLen)) >>> 0
    return (ipInt & mask) === (baseInt & mask)
}

function isPrivateOrReservedIpv4(ip) {
    const ipInt = ipv4ToInt(ip)
    if (ipInt === null) return true
    const blockedRanges = [
        ["0.0.0.0", 8],
        ["10.0.0.0", 8],
        ["100.64.0.0", 10],
        ["127.0.0.0", 8],
        ["169.254.0.0", 16],
        ["172.16.0.0", 12],
        ["192.0.0.0", 24],
        ["192.0.2.0", 24],
        ["192.168.0.0", 16],
        ["198.18.0.0", 15],
        ["198.51.100.0", 24],
        ["203.0.113.0", 24],
        ["224.0.0.0", 4],
        ["240.0.0.0", 4]
    ]
    return blockedRanges.some(([base, prefix]) => inCidr4(ipInt, base, prefix))
}

function isPrivateOrReservedIp(rawIp) {
    const ip = String(rawIp || "").trim().toLowerCase().replace(/^\[|\]$/g, "")
    const zoneStripped = ip.split("%")[0]
    const family = net.isIP(zoneStripped)
    if (!family) return true

    if (family === 4) {
        return isPrivateOrReservedIpv4(zoneStripped)
    }

    // IPv6 checks + IPv4-mapped IPv6 (::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (zoneStripped === "::" || zoneStripped === "::1") return true
    if (zoneStripped.startsWith("fe80:") || zoneStripped.startsWith("fe9") || zoneStripped.startsWith("fea") || zoneStripped.startsWith("feb")) {
        return true
    }
    if (zoneStripped.startsWith("fc") || zoneStripped.startsWith("fd") || zoneStripped.startsWith("ff")) {
        return true
    }

    if (zoneStripped.startsWith("::ffff:")) {
        const mapped = zoneStripped.slice(7)
        if (net.isIPv4(mapped)) {
            return isPrivateOrReservedIpv4(mapped)
        }
        const hexParts = mapped.split(":")
        if (hexParts.length === 2) {
            const hi = parseInt(hexParts[0], 16)
            const lo = parseInt(hexParts[1], 16)
            if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
                const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`
                return isPrivateOrReservedIpv4(v4)
            }
        }
    }

    return false
}

async function validateSafePublicUrl(rawUrl) {
    let parsed
    try {
        parsed = new URL(String(rawUrl || "").trim())
    } catch {
        throw new JobUrlExtractionError("Please enter a valid http(s) job posting URL.", 400, "INVALID_URL")
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new JobUrlExtractionError("Only public http:// and https:// URLs are supported.", 400, "UNSUPPORTED_PROTOCOL")
    }

    if (parsed.username || parsed.password) {
        throw new JobUrlExtractionError("URLs containing embedded credentials are not allowed.", 400, "CREDENTIALS_BLOCKED")
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "")
    if (
        !hostname ||
        BLOCKED_HOSTNAMES.has(hostname) ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal") ||
        hostname.endsWith(".localdomain")
    ) {
        throw new JobUrlExtractionError("Internal, local, or metadata hostnames are not permitted.", 400, "SSRF_BLOCKED")
    }

    if (net.isIP(hostname)) {
        if (isPrivateOrReservedIp(hostname)) {
            throw new JobUrlExtractionError("Private or internal IP addresses are not permitted.", 400, "SSRF_BLOCKED")
        }
        return parsed.toString()
    }

    let resolved
    try {
        resolved = await dns.lookup(hostname, { all: true })
    } catch {
        throw new JobUrlExtractionError("Could not resolve that job URL domain. Please verify the link or paste the job description manually.", 422, "DNS_FAILED")
    }

    if (!resolved || resolved.length === 0 || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
        throw new JobUrlExtractionError("The resolved destination address is private or restricted.", 400, "SSRF_BLOCKED")
    }

    return parsed.toString()
}

async function readResponseWithSizeLimit(response, maxBytes) {
    if (!response.body) {
        const text = await response.text()
        if (Buffer.byteLength(text, "utf8") > maxBytes) {
            throw new JobUrlExtractionError("Job webpage exceeded the maximum allowed page size.", 422, "RESPONSE_TOO_LARGE")
        }
        return text
    }

    const reader = response.body.getReader()
    const chunks = []
    let totalBytes = 0

    try {
        while (true) {
            const { done, value } = await reader.read()
            if (done) break
            totalBytes += value.byteLength
            if (totalBytes > maxBytes) {
                await reader.cancel().catch(() => {})
                throw new JobUrlExtractionError("Job webpage exceeded the 2 MB size limit. Please paste the job description manually.", 422, "RESPONSE_TOO_LARGE")
            }
            chunks.push(Buffer.from(value))
        }
    } finally {
        reader.releaseLock()
    }

    return Buffer.concat(chunks).toString("utf8")
}

function decodeHtmlEntities(str) {
    return String(str || "")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&#(\d+);/g, (_, code) => {
            const num = Number(code)
            return Number.isFinite(num) ? String.fromCharCode(num) : " "
        })
}

function stripHtmlTags(html) {
    return decodeHtmlEntities(
        String(html || "")
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
            .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
            .replace(/<(nav|header|footer|aside|form)[\s\S]*?<\/\1>/gi, " ")
            .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, "\n")
            .replace(/<li\b[^>]*>/gi, "\n- ")
            .replace(/<[^>]+>/g, " ")
    )
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
}

function findJobPostingJsonLd(node) {
    if (!node || typeof node !== "object") return null
    if (Array.isArray(node)) {
        for (const item of node) {
            const hit = findJobPostingJsonLd(item)
            if (hit) return hit
        }
        return null
    }

    const typeVal = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]]
    if (typeVal.some((t) => String(t || "").toLowerCase() === "jobposting")) {
        return node
    }

    if (node["@graph"]) {
        return findJobPostingJsonLd(node["@graph"])
    }
    return null
}

function parseJobContentFromHtml(html, finalUrl) {
    let jsonLdJob = null
    const ldScripts = String(html || "").matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
    for (const match of ldScripts) {
        try {
            const parsed = JSON.parse(match[1].trim())
            const found = findJobPostingJsonLd(parsed)
            if (found) {
                jsonLdJob = found
                break
            }
        } catch {
            // Ignore invalid JSON-LD blocks
        }
    }

    const titleMatch = String(html || "").match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const h1Match = String(html || "").match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
    const mainMatch =
        String(html || "").match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) ||
        String(html || "").match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)

    const fallbackTitle = stripHtmlTags(h1Match?.[1] || titleMatch?.[1] || "").slice(0, 140)
    const bodySource = mainMatch && stripHtmlTags(mainMatch[1]).length > 200 ? mainMatch[1] : html
    const cleanBodyText = stripHtmlTags(bodySource)

    if (jsonLdJob) {
        const title = String(jsonLdJob.title || fallbackTitle || "").trim()
        const companyName = String(jsonLdJob?.hiringOrganization?.name || "").trim() || undefined
        const addr = jsonLdJob?.jobLocation?.address || (Array.isArray(jsonLdJob?.jobLocation) ? jsonLdJob.jobLocation[0]?.address : null)
        const locationParts = addr
            ? [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean)
            : []
        const location = locationParts.join(", ") || undefined
        const ldDescription = stripHtmlTags(jsonLdJob.description || "")
        const combinedText = [
            title ? `Job Title: ${title}` : "",
            companyName ? `Company: ${companyName}` : "",
            location ? `Location: ${location}` : "",
            ldDescription,
            ldDescription.length < 200 && cleanBodyText ? cleanBodyText : ""
        ]
            .filter(Boolean)
            .join("\n\n")
            .slice(0, 12000)

        return {
            url: finalUrl,
            jobTitle: title || undefined,
            companyName,
            location,
            extractedText: combinedText
        }
    }

    return {
        url: finalUrl,
        jobTitle: fallbackTitle || undefined,
        companyName: undefined,
        location: undefined,
        extractedText: cleanBodyText.slice(0, 12000)
    }
}

/**
 * Securely fetches a public HTML/text URL with SSRF protection and manual redirect validation.
 */
async function fetchValidatedPublicText(rawUrl, {
    userAgent = "SkillMatchAI-JobAnalyzer/1.0 (+https://skillmatchai.local)",
    subjectLabel = "job posting"
} = {}) {
    let currentUrl = await validateSafePublicUrl(rawUrl)
    let response = null

    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
        try {
            response = await fetch(currentUrl, {
                method: "GET",
                redirect: "manual",
                headers: {
                    "User-Agent": userAgent,
                    "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9"
                },
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
            })
        } catch (error) {
            if (error?.name === "TimeoutError" || error?.name === "AbortError") {
                throw new JobUrlExtractionError(
                    `Timed out fetching the ${subjectLabel} URL. Please paste the text manually.`,
                    504,
                    "TIMEOUT"
                )
            }
            throw new JobUrlExtractionError(
                `Could not connect to that ${subjectLabel} URL. Please copy and paste the text manually.`,
                422,
                "NETWORK_ERROR"
            )
        }

        if (response.status >= 300 && response.status < 400) {
            const locationHeader = response.headers.get("location")
            if (!locationHeader) {
                throw new JobUrlExtractionError(`The ${subjectLabel} URL returned an incomplete redirect.`, 422, "REDIRECT_FAILED")
            }
            if (redirectCount === MAX_REDIRECTS) {
                throw new JobUrlExtractionError(`Too many redirects while loading the ${subjectLabel} URL. Please paste the text manually.`, 422, "TOO_MANY_REDIRECTS")
            }
            const nextAbsolute = new URL(locationHeader, currentUrl).toString()
            currentUrl = await validateSafePublicUrl(nextAbsolute)
            continue
        }
        break
    }

    if (!response) {
        throw new JobUrlExtractionError(`No response received from ${subjectLabel} URL.`, 422, "EMPTY_RESPONSE")
    }

    if (response.status === 401 || response.status === 403 || response.status === 429) {
        throw new JobUrlExtractionError(
            `This site declined automated access (HTTP ${response.status}). Please copy and paste the text manually.`,
            422,
            "SITE_ACCESS_BLOCKED"
        )
    }

    if (response.status === 404 || response.status === 410) {
        throw new JobUrlExtractionError(
            `This ${subjectLabel} appears unavailable or expired (HTTP ${response.status}).`,
            422,
            "NOT_FOUND"
        )
    }

    if (!response.ok) {
        throw new JobUrlExtractionError(
            `Unable to load that ${subjectLabel} (HTTP ${response.status}). Please paste the text manually.`,
            422,
            "HTTP_ERROR"
        )
    }

    const contentType = (response.headers.get("content-type") || "").toLowerCase()
    if (contentType && !contentType.includes("text/html") && !contentType.includes("text/plain") && !contentType.includes("application/xhtml")) {
        throw new JobUrlExtractionError(
            `Unsupported link format for ${subjectLabel} (expected an HTML or text page).`,
            422,
            "UNSUPPORTED_CONTENT_TYPE"
        )
    }

    const rawText = await readResponseWithSizeLimit(response, MAX_RESPONSE_BYTES)
    return {
        finalUrl: currentUrl,
        contentType,
        rawText
    }
}

function isGatedOrEmptyExtraction(text) {
    const clean = String(text || "")
    const lower = clean.toLowerCase()
    return (
        clean.length < 220 ||
        (/\b(captcha|verify you are human|cloudflare|access denied|sign in to view|join now to apply|enable javascript)\b/i.test(lower) &&
            clean.length < 700)
    )
}

/**
 * Securely fetches a public job-posting URL (with DNS/IP SSRF protection and manual redirect validation)
 * and extracts readable job description content without bypassing auth or CAPTCHAs.
 */
async function extractJobDescriptionFromUrl(rawUrl) {
    const { finalUrl, contentType, rawText } = await fetchValidatedPublicText(rawUrl, {
        subjectLabel: "job posting"
    })

    const parsed = contentType.includes("text/plain")
        ? { url: finalUrl, extractedText: rawText.trim().slice(0, 12000) }
        : parseJobContentFromHtml(rawText, finalUrl)

    if (isGatedOrEmptyExtraction(parsed.extractedText)) {
        throw new JobUrlExtractionError(
            "This job portal requires JavaScript rendering, sign-in, or bot verification that blocked text extraction. Please paste the job description manually below.",
            422,
            "EXTRACTION_INCOMPLETE"
        )
    }

    return parsed
}

/**
 * Securely fetches a public article/source URL for Admin question curation (respecting SSRF & bot gates).
 */
async function extractArticleTextFromUrl(rawUrl) {
    const { finalUrl, contentType, rawText } = await fetchValidatedPublicText(rawUrl, {
        userAgent: "SkillMatchAI-SourceCurator/1.0 (+https://skillmatchai.local)",
        subjectLabel: "source article"
    })

    const parsedUrl = new URL(finalUrl)
    if (contentType.includes("text/plain")) {
        const cleanText = rawText.trim().slice(0, 16000)
        if (isGatedOrEmptyExtraction(cleanText)) {
            throw new JobUrlExtractionError(
                "Source content was too short or gated. Paste relevant public notes manually for review.",
                422,
                "EXTRACTION_INCOMPLETE"
            )
        }
        return {
            url: finalUrl,
            domain: parsedUrl.hostname.replace(/^www\./i, ""),
            title: parsedUrl.pathname.split("/").filter(Boolean).pop() || parsedUrl.hostname,
            extractedText: cleanText
        }
    }

    const titleMatch = String(rawText || "").match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const h1Match = String(rawText || "").match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
    const articleMatch =
        String(rawText || "").match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
        String(rawText || "").match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)

    const title = stripHtmlTags(h1Match?.[1] || titleMatch?.[1] || parsedUrl.hostname).slice(0, 180)
    const articleText = articleMatch ? stripHtmlTags(articleMatch[1]) : ""
    const fallbackBody = stripHtmlTags(rawText)
    const extractedText = (articleText.length > 260 ? articleText : fallbackBody).slice(0, 16000)

    if (isGatedOrEmptyExtraction(extractedText)) {
        throw new JobUrlExtractionError(
            "This source site requires JavaScript rendering, login, or bot protection that blocked automated extraction. You can store the source link and curate paraphrased notes manually.",
            422,
            "EXTRACTION_INCOMPLETE"
        )
    }

    return {
        url: finalUrl,
        domain: parsedUrl.hostname.replace(/^www\./i, ""),
        title,
        extractedText
    }
}

/**
 * Checks whether an already-registered source URL is currently reachable without bypassing blocks.
 */
async function checkPublicUrlAvailability(rawUrl) {
    try {
        const safeUrl = await validateSafePublicUrl(rawUrl)
        let response = await fetch(safeUrl, {
            method: "HEAD",
            redirect: "manual",
            headers: { "User-Agent": "SkillMatchAI-LinkChecker/1.0 (+https://skillmatchai.local)" },
            signal: AbortSignal.timeout(8000)
        })
        if (response.status === 405 || response.status === 501) {
            response = await fetch(safeUrl, {
                method: "GET",
                redirect: "manual",
                headers: { "User-Agent": "SkillMatchAI-LinkChecker/1.0 (+https://skillmatchai.local)" },
                signal: AbortSignal.timeout(8000)
            })
        }
        if (response.status >= 200 && response.status < 400) {
            return { availabilityStatus: "available", httpStatus: response.status }
        }
        if (response.status === 401 || response.status === 403 || response.status === 429) {
            return { availabilityStatus: "blocked", httpStatus: response.status }
        }
        if (response.status === 404 || response.status === 410) {
            return { availabilityStatus: "unavailable", httpStatus: response.status }
        }
        return { availabilityStatus: "unknown", httpStatus: response.status }
    } catch {
        return { availabilityStatus: "unknown", httpStatus: null }
    }
}

module.exports = {
    JobUrlExtractionError,
    isPrivateOrReservedIp,
    validateSafePublicUrl,
    parseJobContentFromHtml,
    extractJobDescriptionFromUrl,
    extractArticleTextFromUrl,
    checkPublicUrlAvailability
}

let cachedPdfParseModule = null

function ensurePdfGlobals() {
    if (typeof globalThis.DOMMatrix === "undefined") {
        globalThis.DOMMatrix = class DOMMatrix {
            constructor() {
                this.a = 1
                this.b = 0
                this.c = 0
                this.d = 1
                this.e = 0
                this.f = 0
            }
        }
    }
    if (typeof globalThis.ImageData === "undefined") {
        globalThis.ImageData = class ImageData {}
    }
    if (typeof globalThis.Path2D === "undefined") {
        globalThis.Path2D = class Path2D {}
    }
}

const fs = require("fs")
const path = require("path")
const { pathToFileURL } = require("url")

function getPdfParseModule() {
    if (!cachedPdfParseModule) {
        ensurePdfGlobals()
        const loadedModule = require("pdf-parse")

        if (typeof loadedModule?.PDFParse?.setWorker === "function") {
            try {
                const packageCjsDir = path.dirname(require.resolve("pdf-parse"))
                const workerCandidates = [
                    path.join(packageCjsDir, "pdf.worker.mjs"),
                    path.resolve(packageCjsDir, "../../worker/pdf.worker.mjs")
                ]
                const existingWorker = workerCandidates.find((candidate) => fs.existsSync(candidate))
                if (existingWorker) {
                    loadedModule.PDFParse.setWorker(pathToFileURL(existingWorker).href)
                }
            } catch (workerErr) {
                console.warn("Unable to resolve pdf-parse worker path:", workerErr.message)
            }
        }

        cachedPdfParseModule = loadedModule
    }
    return cachedPdfParseModule
}

/**
 * Extracts text and page count from a PDF buffer using lazy-loaded pdf-parse
 * with lightweight DOM global shims for serverless environments without native canvas.
 */
async function extractPdfDetails(buffer) {
    const pdfParseModule = getPdfParseModule()

    if (typeof pdfParseModule === "function") {
        const parsed = await pdfParseModule(buffer)
        return {
            pageCount: Number(parsed?.numpages || 1),
            extractedText: parsed?.text || ""
        }
    }

    const PDFParseClass = pdfParseModule?.PDFParse
    if (typeof PDFParseClass === "function") {
        const parser = new PDFParseClass({ data: new Uint8Array(buffer) })
        try {
            const result = await parser.getText()
            return {
                pageCount: Number(result?.total || result?.pages?.length || 0),
                extractedText: result?.text || ""
            }
        } finally {
            await parser.destroy().catch(() => {})
        }
    }

    throw new Error("PDF parser is unavailable.")
}

module.exports = {
    extractPdfDetails
}

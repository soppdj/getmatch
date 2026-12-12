import { ref } from 'vue'

export function useAnswerProcessor() {
  const isProcessing = ref(false)
  const progress = ref(0)

  const QUESTION_COUNT = 25
  const OPTIONS = ['A', 'B', 'C', 'D']

  function preprocessImage(canvas) {
    const ctx = canvas.getContext('2d')
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      const binary = gray < 140 ? 0 : 255
      data[i] = data[i + 1] = data[i + 2] = binary
    }

    ctx.putImageData(imageData, 0, 0)
    return canvas
  }

  function detectGridLines(canvas) {
    const ctx = canvas.getContext('2d')
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const width = canvas.width
    const height = canvas.height

    const horizontalProjections = new Array(height).fill(0)
    const verticalProjections = new Array(width).fill(0)

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4
        if (data[idx] === 0) {
          horizontalProjections[y]++
          verticalProjections[x]++
        }
      }
    }

    return { horizontalProjections, verticalProjections }
  }

  function findQuestionRegions(canvas) {
    const { horizontalProjections } = detectGridLines(canvas)
    const height = canvas.height
    const threshold = canvas.width * 0.3

    const regions = []
    let inRegion = false
    let regionStart = 0

    for (let y = 0; y < height; y++) {
      if (horizontalProjections[y] > threshold && !inRegion) {
        inRegion = true
        regionStart = y
      } else if (horizontalProjections[y] <= threshold && inRegion) {
        inRegion = false
        const regionHeight = y - regionStart
        if (regionHeight > height * 0.02 && regionHeight < height * 0.15) {
          regions.push({ top: regionStart, bottom: y, height: regionHeight })
        }
      }
    }

    return regions
  }

  function detectMarksInRegion(canvas, region) {
    const ctx = canvas.getContext('2d')
    const imageData = ctx.getImageData(0, region.top, canvas.width, region.height)
    const data = imageData.data
    const width = canvas.width
    const regionHeight = region.height

    const optionWidth = width / 5
    const marks = {}

    OPTIONS.forEach((opt, i) => {
      const xStart = Math.floor((i + 1) * optionWidth) + optionWidth * 0.1
      const xEnd = Math.floor((i + 1) * optionWidth) + optionWidth * 0.9
      let darkPixels = 0
      let totalPixels = 0

      for (let y = 0; y < regionHeight; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = (y * width + x) * 4
          if (data[idx] === 0) darkPixels++
          totalPixels++
        }
      }

      const ratio = darkPixels / totalPixels
      marks[opt] = ratio > 0.15
    })

    return marks
  }

  function processAnswerSheet(canvas, answerKey) {
    isProcessing.value = true
    progress.value = 0

    try {
      const processed = preprocessImage(canvas)
      progress.value = 30

      const regions = findQuestionRegions(processed)
      progress.value = 50

      const results = {}
      const sortedRegions = regions
        .sort((a, b) => a.top - b.top)
        .slice(0, QUESTION_COUNT)

      sortedRegions.forEach((region, index) => {
        const marks = detectMarksInRegion(processed, region)
        const questionNum = index + 1

        let detectedAnswer = null
        let markCount = 0
        OPTIONS.forEach(opt => {
          if (marks[opt]) {
            detectedAnswer = opt
            markCount++
          }
        })

        const correctAnswer = answerKey[questionNum]
        const isCorrect = detectedAnswer === correctAnswer
        const isEmpty = markCount === 0
        const isMultiple = markCount > 1

        results[questionNum] = {
          detected: detectedAnswer,
          correct: correctAnswer,
          isCorrect,
          isEmpty,
          isMultiple,
          marks
        }
      })

      progress.value = 80

      const stats = calculateStats(results)
      progress.value = 100

      return { results, stats }
    } finally {
      isProcessing.value = false
      progress.value = 0
    }
  }

  function calculateStats(results) {
    let correct = 0
    let wrong = 0
    let empty = 0
    let multiple = 0

    Object.values(results).forEach(r => {
      if (r.isEmpty) empty++
      else if (r.isMultiple) multiple++
      else if (r.isCorrect) correct++
      else wrong++
    })

    const total = Object.keys(results).length
    const score = total > 0 ? Math.round((correct / total) * 100) : 0

    return { correct, wrong, empty, multiple, total, score }
  }

  function drawOverlay(canvas, results) {
    const overlay = document.createElement('canvas')
    overlay.width = canvas.width
    overlay.height = canvas.height
    const ctx = overlay.getContext('2d')
    ctx.drawImage(canvas, 0, 0)

    return overlay
  }

  return {
    isProcessing,
    progress,
    processAnswerSheet,
    calculateStats,
    drawOverlay,
    QUESTION_COUNT,
    OPTIONS
  }
}

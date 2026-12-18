import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const aiDetection = await prisma.detectionRecord.upsert({
    where: { id: 'seed-detection-ai-01' },
    update: {},
    create: {
      id: 'seed-detection-ai-01',
      inputType: 'TEXT',
      fileName: null,
      wordCount: 185,
      score: 82,
      label: 'LIKELY_AI',
      confidence: 'MEDIUM',
      summary:
        'High uniformity in sentence length and frequent formulaic transitional phrases suggest AI-assisted drafting.',
      signalsJson: JSON.stringify([
        {
          signal: 'Formulaic transitions',
          detail:
            'Repeated use of stock connectors such as "In conclusion" and "It is important to note".',
          severity: 'high',
        },
        {
          signal: 'Low sentence length variance',
          detail:
            'Most sentences fall within a narrow 16–22 word range with predictable cadence.',
          severity: 'medium',
        },
      ]),
      flaggedParagraphsJson: JSON.stringify([
        {
          excerpt:
            'In conclusion, it is important to note that artificial intelligence continues to transform modern workflows across numerous industries.',
          reason: 'Generic summary opening with formulaic phrasing.',
        },
      ]),
      statsJson: JSON.stringify({
        wordCount: 185,
        sentenceCount: 10,
        avgWordsPerSentence: 18.5,
        sentenceLengthVariation: 2.4,
      }),
      excerptPreview:
        'Artificial intelligence continues to transform modern workflows across numerous industries. Furthermore, organizations must carefully evaluate both efficiency gains and ethical responsibilities...',
      analysisMethod: 'gemini-structured-heuristic',
      modelUsed: 'gemini-3.5-flash-lite',
    },
  });

  await prisma.detectionRecord.upsert({
    where: { id: 'seed-detection-human-02' },
    update: {},
    create: {
      id: 'seed-detection-human-02',
      inputType: 'DOCX',
      fileName: 'catatan-lapangan.docx',
      wordCount: 430,
      score: 19,
      label: 'LIKELY_HUMAN',
      confidence: 'HIGH',
      summary:
        'Natural rhythm shifts, specific concrete details, and varied clause structures align closely with human writing.',
      signalsJson: JSON.stringify([
        {
          signal: 'High burstiness',
          detail:
            'Strong contrast between short 5-word observations and detailed 28-word explanations.',
          severity: 'low',
        },
      ]),
      flaggedParagraphsJson: JSON.stringify([]),
      statsJson: JSON.stringify({
        wordCount: 430,
        sentenceCount: 24,
        avgWordsPerSentence: 17.9,
        sentenceLengthVariation: 7.8,
      }),
      excerptPreview:
        'Pagi itu hujan turun lebih cepat dari perkiraan. Kami baru saja menaruh kotak sampel di beranda pos ketika suara genset tiba-tiba melemah...',
      analysisMethod: 'gemini-structured-heuristic',
      modelUsed: 'gemini-3.5-flash-lite',
    },
  });

  await prisma.humanizationRecord.upsert({
    where: { id: 'seed-humanization-01' },
    update: {},
    create: {
      id: 'seed-humanization-01',
      sourceDetectionId: aiDetection.id,
      inputType: 'TEXT',
      fileName: null,
      language: 'en',
      tone: 'semi-formal',
      intensity: 'medium',
      changesJson: JSON.stringify([
        'Removed stock transition phrases ("In conclusion", "It is important to note").',
        'Varied sentence openings and mixed short punchy statements with longer explanations.',
      ]),
      warningsJson: JSON.stringify([]),
      beforeStatsJson: JSON.stringify({
        wordCount: 185,
        sentenceCount: 10,
        avgWordsPerSentence: 18.5,
        sentenceLengthVariation: 2.4,
      }),
      afterStatsJson: JSON.stringify({
        wordCount: 174,
        sentenceCount: 11,
        avgWordsPerSentence: 15.8,
        sentenceLengthVariation: 6.2,
      }),
      inputPreview:
        'Artificial intelligence continues to transform modern workflows across numerous industries. Furthermore, organizations must carefully evaluate both efficiency gains and ethical responsibilities...',
      outputPreview:
        'AI is reshaping day-to-day workflows in almost every sector. Still, teams cannot just chase speed—they also have to weigh practical accountability and real-world risk...',
      modelUsed: 'gemini-3.8-flash',
    },
  });

  console.log('Seeded 2 DetectionRecord rows and 1 HumanizationRecord row.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

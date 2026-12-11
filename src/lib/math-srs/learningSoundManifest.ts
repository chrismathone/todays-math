/** Reviewed CC0 samples. Keep bytes and hashes in sync when replacing a file. */
export const LEARNING_SOUND_GAIN = 0.2;
export const LEARNING_SOUND_FILES = {
  correct: {
    url: "/audio/math-learning/correct.wav",
    sha256: "118f13df116ac3ca83e19439ab8147edaceab497d6b16b8386580beb3038536d",
    bytes: 28446,
    durationSeconds: 0.3220181405895692,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.893280029296875,
    rms: 0.17331852007683615,
    sourceFile: "Audio/confirmation_003.ogg",
    sourceSha256:
      "3091bf0be0497f825769ee0733ca7bdc3bcd59bd6c6e8f2ba8f93d580ff38022",
  },
  soft: {
    url: "/audio/math-learning/neutral.wav",
    sha256: "1ae14438ec3d8a40da78f0ff795b91754d32068faba052e89e6e0ef583905660",
    bytes: 14302,
    durationSeconds: 0.16165532879818595,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.947998046875,
    rms: 0.08181265272710268,
    sourceFile: "Audio/pluck_002.ogg",
    sourceSha256:
      "c977fe249ff42d1c93a552b33abc13a8399df3879fa510475426e5c4bbac1da9",
  },
  complete: {
    url: "/audio/math-learning/complete.wav",
    sha256: "236f790b5d90aa13476638d635e910866b8b10b5ced0e87afbad289f58dd6021",
    bytes: 47584,
    durationSeconds: 0.5390022675736962,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.895751953125,
    rms: 0.1802232279982954,
    sourceFile: "Audio/confirmation_002.ogg",
    sourceSha256:
      "33b17a9a9a2397c62b285c52c33a907fdffb476909c99e42dde603f6a7a8b12c",
  },
} as const;

/** 오락실을 여는 공급자에서만 받는 추가 효과음. */
export const ARCADE_SOUND_FILES = {
  "arcade-ready": {
    url: "/audio/math-learning/arcade-ready.wav",
    sha256: "c6593cf9bda4cae2936cba1d0df3919b183d4165554f3ef580e62007c31fd5b9",
    bytes: 8610,
    durationSeconds: 0.09712018140589569,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.85565185546875,
    rms: 0.047878736183744254,
    sourceFile: "Audio/click_001.ogg",
    sourceSha256:
      "ccfb7fa0cccdd9faec0eb16033c732b1e308d139d80f799161495d58f7adcdb9",
  },
  "arcade-start": {
    url: "/audio/math-learning/arcade-start.wav",
    sha256: "dd20d3e4f135284c82cf49335c5e823cbbb168d5c4c646d66f9fa00fa74c5559",
    bytes: 25608,
    durationSeconds: 0.28984126984126984,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.8984375,
    rms: 0.27185483747007705,
    sourceFile: "Audio/confirmation_001.ogg",
    sourceSha256:
      "063564703b6094d70718a3e787a55cc9141611e4ecd6b6637f8828f79b4a8c3a",
  },
  "arcade-streak": {
    url: "/audio/math-learning/arcade-streak.wav",
    sha256: "e631cc246bc7127388ae408e10ef87f58c4684de4a20d75c554ee108dc5a2a6d",
    bytes: 18730,
    durationSeconds: 0.211859410430839,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.896759033203125,
    rms: 0.09706240183186061,
    sourceFile: "Audio/maximize_003.ogg",
    sourceSha256:
      "df16f25d45189f5d44d6a482ab20d5067350ca8525a9affa1f8ce599e31a20a5",
  },
  "arcade-flip": {
    url: "/audio/math-learning/arcade-flip.wav",
    sha256: "28056972024272039efe806a4610d9a58a117efee121928d5c148e72096f8004",
    bytes: 9644,
    durationSeconds: 0.10884353741496598,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.90252685546875,
    rms: 0.09617614413223127,
    sourceFile: "Audio/drop_001.ogg",
    sourceSha256:
      "692ee3a6f1821402ca649ff735bee9591dc4846c8098fc7d6a90fd15fa57c1af",
  },
  "arcade-splash": {
    url: "/audio/math-learning/arcade-splash.wav",
    sha256: "8080eeea0f9d68fad1f9ff7a4dbfea0a0eeede2e54f4563d1f8bc656810d1f6c",
    bytes: 25074,
    durationSeconds: 0.2837868480725624,
    sampleRate: 44100,
    channels: 1,
    bitsPerSample: 16,
    peak: 0.90533447265625,
    rms: 0.09276037728143421,
    sourceFile: "Audio/drop_004.ogg",
    sourceSha256:
      "10738707f9300f9b963ceba46d5da2ed4a221faf7d39484a643c2d3bc151c5f2",
  },
} as const;

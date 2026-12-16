// 发音跟读：本地音频分析（不依赖语音识别）
// 分析用户录音的音量、时长、音节节奏、音高起伏、停顿，给出分数与练习建议。

const IPA_VOWELS = /[aeiouæɑʌəɛɜɪɔʊy]/;
export function syllablesFromPh(ph) {
  let s = String(ph || '').trim().replace(/^\/+|\/+$/g, '');
  if (!s) return 0;
  s = s.replace(/[ˈˌː.]/g, '').replace(/[()]/g, '');
  let count = 0;
  let inVowel = false;
  for (const ch of s) {
    const isV = IPA_VOWELS.test(ch.toLowerCase());
    if (isV && !inVowel) count += 1;
    inVowel = isV;
  }
  return count;
}

// 从音标里找重读音节的位置（0 开始）；没有重音标记返回 -1
export function stressIndexFromPh(ph) {
  const s = String(ph || '').trim().replace(/^\/+|\/+$/g, '');
  if (!s) return -1;
  let syl = 0, inVowel = false, pending = null, pendingSec = false;
  let primary = -1, secondary = -1;
  for (const raw of s) {
    if (raw === 'ˈ') { pending = syl; pendingSec = false; continue; }
    if (raw === 'ˌ') { pending = syl; pendingSec = true; continue; }
    const ch = raw.toLowerCase();
    if (ch === 'ː' || ch === '.' || ch === '(' || ch === ')') continue;
    const isV = IPA_VOWELS.test(ch);
    if (isV) {
      if (!inVowel) {
        if (pending !== null) {
          if (pendingSec) { if (secondary < 0) secondary = syl; }
          else if (primary < 0) primary = syl;
          pending = null; pendingSec = false;
        }
        syl += 1;
      }
      inVowel = true;
    } else inVowel = false;
  }
  return primary >= 0 ? primary : secondary;
}

// 把录音样本编码成 16-bit 单声道 WAV，供页面回放
export function encodeWav(samples, sampleRate) {
  const sr = sampleRate || 44100;
  const n = samples ? samples.length : 0;
  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + n * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); // PCM
  dv.setUint16(22, 1, true); // mono
  dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    dv.setInt16(44 + i * 2, v < 0 ? Math.round(v * 32768) : Math.round(v * 32767), true);
  }
  return buf;
}

export function estimateSyllables(word, ph) {
  const phCount = syllablesFromPh(ph);
  const letters = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
  let letterCount = 0;
  let inV = false;
  for (const ch of letters) {
    const v = /[aeiouy]/.test(ch);
    if (v && !inV) letterCount += 1;
    inV = v;
  }
  if (/e$/.test(letters) && !/[^aeiou]le$/.test(letters) && letterCount > 1) letterCount -= 1;
  const best = Math.max(phCount, letterCount, 1);
  return Math.max(1, Math.min(6, best));
}

function db(rms) {
  if (rms <= 1e-6) return -90;
  return Math.round(20 * Math.log10(rms) * 10) / 10;
}

function median(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(s.length - 1, Math.round((s.length - 1) * p)));
  return s[idx];
}

function estimatePitch(clip, sampleRate, fMin = 80, fMax = 500) {
  const n = clip.length;
  if (n < 64) return null;
  const lagMin = Math.max(2, Math.floor(sampleRate / fMax));
  const lagMax = Math.min(n - 2, Math.floor(sampleRate / fMin));
  if (lagMax <= lagMin) return null;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += clip[i];
  mean /= n;
  let energy = 0;
  for (let i = 0; i < n; i++) { const x = clip[i] - mean; energy += x * x; }
  if (energy < 1e-8) return null;
  let bestLag = 0, bestCorr = 0;
  for (let lag = lagMin; lag <= lagMax; lag++) {
    let corr = 0, e1 = 0, e2 = 0;
    for (let i = 0; i + lag < n; i++) {
      const a = clip[i] - mean, b = clip[i + lag] - mean;
      corr += a * b; e1 += a * a; e2 += b * b;
    }
    const norm = corr / (Math.sqrt(e1 * e2) || 1);
    if (norm > bestCorr) { bestCorr = norm; bestLag = lag; }
  }
  if (bestCorr < 0.35 || !bestLag) return null;
  const f = sampleRate / bestLag;
  if (f < fMin || f > fMax) return null;
  return f;
}

export function analyzeSpeech(samples, sampleRate, opts = {}) {
  const word = opts.word || '';
  const ph = opts.ph || '';
  const expectedSyllables = estimateSyllables(word, ph);
  const sr = sampleRate || 44100;
  const n = samples ? samples.length : 0;
  const totalDuration = n / sr;
  const base = {
    score: 0, level: 'none', tips: [], segments: [], envelope: [],
    metrics: {
      duration: Math.round(totalDuration * 100) / 100,
      speakingDuration: 0,
      voicedRatio: 0,
      syllables: 0,
      expectedSyllables,
      volumeDb: -90,
      peak: 0,
      clipRatio: 0,
      pitchMean: 0,
      pitchVariation: 0,
      pauses: 0,
    },
  };
  if (!n || totalDuration < 0.05) {
    base.tips = ['没有录到声音，靠近麦克风再试一次'];
    return base;
  }

  const frameLen = Math.max(128, Math.floor(sr * 0.025));
  const hop = Math.max(64, Math.floor(sr * 0.01));
  const rmsList = [];
  let peak = 0, clipped = 0;
  for (let start = 0; start + frameLen <= n; start += hop) {
    let sum = 0;
    for (let i = start; i < start + frameLen; i++) {
      const v = samples[i];
      sum += v * v;
      const av = Math.abs(v);
      if (av > peak) peak = av;
      if (av >= 0.985) clipped += 1;
    }
    rmsList.push(Math.sqrt(sum / frameLen));
  }
  if (!rmsList.length) {
    base.tips = ['录音时间太短，读出整个单词再结束'];
    return base;
  }
  const maxRms = Math.max(...rmsList);
  if (maxRms < 0.004) {
    return { ...base, score: 0, envelope: rmsList.map(() => 0), tips: ['没有检测到清晰的说话声，靠近麦克风再试一次'] };
  }
  const sorted = rmsList.slice().sort((a, b) => a - b);
  const noise = sorted[Math.floor(sorted.length * 0.05)] || 0;
  const threshold = Math.min(maxRms * 0.5, Math.max(noise * 3, maxRms * 0.15, 0.006));
  const voiced = rmsList.map(v => v >= threshold);

  const rawSegs = [];
  let segStart = -1;
  voiced.forEach((v, i) => {
    if (v && segStart < 0) segStart = i;
    if (!v && segStart >= 0) { rawSegs.push([segStart, i - 1]); segStart = -1; }
  });
  if (segStart >= 0) rawSegs.push([segStart, voiced.length - 1]);
  const merged = [];
  for (const seg of rawSegs) {
    const last = merged[merged.length - 1];
    if (last && (seg[0] - last[1]) * hop < sr * 0.05) last[1] = seg[1];
    else merged.push([seg[0], seg[1]]);
  }
  const segObjs = merged
    .filter(([a, b]) => (b - a + 1) * hop >= sr * 0.04)
    .map(([a, b]) => {
      let sum = 0, cnt = 0;
      for (let i = a; i <= b; i++) { if (voiced[i]) { sum += rmsList[i] * rmsList[i]; cnt += 1; } }
      return { start: a * hop / sr, end: (b * hop + frameLen) / sr, rms: cnt ? Math.sqrt(sum / cnt) : 0 };
    });
  const segments = segObjs;

  const voicedFrames = rmsList.filter((_, i) => voiced[i]);
  const avgRms = voicedFrames.length ? voicedFrames.reduce((a, b) => a + b, 0) / voicedFrames.length : 0;
  const volumeDb = db(avgRms);
  const snrDb = noise > 0.0004
    ? Math.max(0, Math.min(60, Math.round(20 * Math.log10(Math.max(avgRms, 1e-6) / noise))))
    : 60;
  const peakRound = Math.round(peak * 1000) / 1000;
  const clipRatio = clipped / Math.max(1, n) * 100;
  const speakingDuration = segments.length
    ? Math.max(segments[segments.length - 1].end - segments[0].start, 0)
    : 0;
  const voicedTime = segments.reduce((a, s) => a + (s.end - s.start), 0);
  const voicedRatio = totalDuration ? Math.round((voicedTime / totalDuration) * 100) / 100 : 0;
  let pauses = 0;
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].start - segments[i - 1].end > 0.16) pauses += 1;
  }

  // 音高估计（降采样到约 12k，逐段做自相关）
  const decim = Math.max(1, Math.round(sr / 12000));
  const dsRate = sr / decim;
  const ds = [];
  for (let i = 0; i + decim <= n; i += decim) {
    let s = 0;
    for (let j = 0; j < decim; j++) s += samples[i + j];
    ds.push(s / decim);
  }
  const pitches = [];
  const segPitchLists = segments.map(() => []);
  const pFrame = Math.round(dsRate * 0.04);
  segments.forEach((seg, si) => {
    const a = Math.floor(seg.start * dsRate);
    const b = Math.floor(seg.end * dsRate);
    for (let start = a; start + pFrame <= b; start += Math.max(1, Math.round(pFrame / 2))) {
      const clip = ds.slice(start, start + pFrame);
      const f0 = estimatePitch(clip, dsRate);
      if (f0) { pitches.push(f0); segPitchLists[si].push(f0); }
    }
  });
  const pitchMean = pitches.length ? Math.round(median(pitches)) : 0;
  let pitchVariation = 0;
  if (pitches.length >= 4) {
    const lo = percentile(pitches, 0.1), hi = percentile(pitches, 0.9);
    pitchVariation = lo > 0 ? Math.round(12 * Math.log2(hi / lo) * 10) / 10 : 0;
  }

  const segStats = segments.map((seg, i) => {
    const ps = segPitchLists[i];
    return {
      duration: Math.round((seg.end - seg.start) * 100) / 100,
      volumeDb: db(seg.rms),
      pitch: ps.length ? Math.round(median(ps)) : 0,
    };
  });
  const expectedStress = stressIndexFromPh(ph);
  let detectedStress = -1, stressOk = false;
  if (segments.length >= 2 && expectedStress >= 0 && expectedStress < segments.length) {
    let best = -1, bestScore = -1;
    segStats.forEach((st, i) => {
      const loud = Math.max(0, st.volumeDb + 60);
      const pRatio = st.pitch && pitchMean ? st.pitch / pitchMean : 1;
      const sc = loud * (1 + (pRatio - 1) * 0.3);
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    detectedStress = best;
    stressOk = best === expectedStress;
  }
  base.metrics = {
    duration: Math.round(totalDuration * 100) / 100,
    speakingDuration: Math.round(speakingDuration * 100) / 100,
    voicedRatio,
    syllables: segments.length,
    expectedSyllables,
    volumeDb,
    snrDb,
    peak: peakRound,
    clipRatio: Math.round(clipRatio * 100) / 100,
    pitchMean,
    pitchVariation,
    pauses,
    expectedStress,
    detectedStress,
    stressOk,
    syllableStats: segStats,
  };
  const envelope = rmsList.map(v => (maxRms > 0 ? Math.min(1, v / maxRms) : 0));
  if (!segments.length) {
    return { ...base, score: 0, envelope, tips: ['没有检测到清晰的说话声，靠近麦克风再试一次'] };
  }
  let score = 100;
  const tips = [];
  if (volumeDb < -32) { score -= 18; tips.push('声音有点小，离麦克风近一点、大声一点'); }
  else if (volumeDb > -4 || clipRatio > 1.5) { score -= 8; tips.push('声音有点大或爆音，离麦克风稍微远一点'); }
  else tips.push('音量合适，声音清晰');

  if (speakingDuration < 0.22) { score -= 22; tips.push('读得太短了，把整个单词完整读出来'); }
  else {
    const per = speakingDuration / expectedSyllables;
    if (per < 0.16) { score -= 10; tips.push('读得有点急，放慢一点、把每个音读清楚'); }
    else if (per > 1.0) { score -= 8; tips.push('拖得有点长，节奏可以更紧凑'); }
    else tips.push('时长和语速合适');
  }

  const diff = Math.abs(segments.length - expectedSyllables);
  if (diff >= 1) {
    score -= Math.min(24, 10 * diff);
    tips.push(`目标约 ${expectedSyllables} 个音节，检测到 ${segments.length} 段发声；${segments.length < expectedSyllables ? '可能有音节连在一起或漏读' : '可能多读了音或中间停顿被分开'}`);
  } else {
    tips.push(`节奏不错：检测到 ${segments.length} 段发声，和目标音节数一致`);
  }

  if (snrDb < 10) { score -= 6; tips.push(`环境有点吵（信噪比 ${snrDb} dB），换个安静的地方录会更准`); }
  if (expectedStress >= 0 && segments.length >= 2 && segments.length === expectedSyllables) {
    if (stressOk) tips.push(`重音位置正确（第 ${expectedStress + 1} 个音节）`);
    else { score -= 10; tips.push(`重音位置不太对：标准重音在第 ${expectedStress + 1} 个音节，你读得最重的是第 ${detectedStress + 1} 个`); }
  }
  if (segStats.length >= 2) {
    const avgDur = segStats.reduce((a, x) => a + x.duration, 0) / segStats.length;
    const minDur = Math.min(...segStats.map(x => x.duration));
    if (minDur < 0.06 || minDur < avgDur * 0.35) { score -= 6; tips.push('有音节读得太短，可能吞音了，每个音节都交代清楚'); }
  }
  if (pitches.length >= 4) {
    if (pitchVariation < 1.2) { score -= 8; tips.push('语调有点平，注意重读音节，让声音有起伏'); }
    else if (pitchVariation > 9) { score -= 4; tips.push('音调起伏有点大，读得自然一些'); }
    else tips.push('音调起伏自然');
  }
  if (pauses > 1) { score -= 6; tips.push('中间停顿有点多，尽量一口气连贯读完'); }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = score >= 90 ? 'great' : score >= 70 ? 'good' : 'try';
  return {
    score, level, tips,
    segments: segments.map(s => ({ start: Math.round(s.start * 100) / 100, end: Math.round(s.end * 100) / 100 })),
    envelope,
    metrics: base.metrics,
  };
}
